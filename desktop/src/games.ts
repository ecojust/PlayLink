import {sensitivityURL} from '../../android/app/src/main/assets/gamepad-settings.js';
import './game-player.css';
import {Channel, invoke} from '@tauri-apps/api/core';
import {listen, type UnlistenFn} from '@tauri-apps/api/event';
import {getCurrentWindow} from '@tauri-apps/api/window';
import {desktop} from './bridge';
import {locale, message, t} from './i18n';
import type {MarketProgress} from './types';
import type {TestedGamepad} from './gamepad-test';
import {createPhysicalGamepadReader} from './physical-gamepads';
import {gameDownloadMeter, updateGameDownloadMeter} from './game-download-progress';
import {WebGamePackaging, type GameKind, type GameDeployment} from './web-game-packaging';
import retiredWebGames from './retired-web-games.json';
import gameCredits from '../../tools/pc-games/game-credits.json';

const localOrigins = new Set([48731, 48732, 48733, 48734].map(port => 'http://127.0.0.1:' + port));
const firstFrameVersions = new Map([['horizon-drive', 4], ['lujiazui-drive', 1]]);
const pagesWeb = 'https://ecojust.github.io/PlayLink/games/';
const libraryWeb = 'https://apps.b14f.com/game-library/web/';

type Group = {id:string; zh:string; en:string};
type Asset = {path:string; bytes:number; sha256:string};
type Game = Group & {author?:string; category:string; kind:Exclude<GameKind, 'local'>; files:Asset[]; versionCode?:number; builtAt?:string; downloaded?:boolean; previewPages?:boolean; releaseBase?:string; releaseShared?:Asset[]; controls?:{zh:string; en:string}};
type Catalog = {version:number; gameLanguage?:string; groups:Group[]; shared:Asset[]; games:Game[]};

declare const __PLAYLINK_BROWSER_GAMES__: Pick<Catalog, 'games' | 'groups'> & {localizedIds:string[]};

function hasWebPackage(game:Game):boolean {
  return game.files.some(file => file.path === `web/${game.id}/tv.html` && file.bytes > 0);
}

function packageRevision(catalog:Catalog, game:Game):string {
  return JSON.stringify([game.releaseShared ?? catalog.shared, game.files]);
}

function validCatalog(catalog:Catalog):boolean {
  const named = (entry:Group) => entry && typeof entry.id === 'string' && /^[a-z0-9-]+$/.test(entry.id) &&
    typeof entry.zh === 'string' && typeof entry.en === 'string';
  return catalog?.version === 1 && Array.isArray(catalog.groups) && catalog.groups.every(named) &&
    Array.isArray(catalog.shared) && Array.isArray(catalog.games) && catalog.games.every(game => named(game) &&
      (game.author == null || typeof game.author === 'string') &&
      Array.isArray(game.files) && game.files.every(file => file && typeof file.path === 'string' && Number.isSafeInteger(file.bytes)) &&
      catalog.groups.some(group => group.id === game.category) &&
      ['project', 'online', 'hosted'].includes(game.kind) && (!game.controls ||
        typeof game.controls.zh === 'string' && typeof game.controls.en === 'string'));
}

async function browserCatalog():Promise<Catalog> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);
  try {
    // Vite proxies this catalog from apps.b14f for browser previews (cross-origin reads are disabled there).
    const response = await fetch('/game-library/web/catalog.json', {cache:'no-cache', signal:controller.signal});
    if (response.ok) {
      const mirror:Catalog = await response.json();
      if (!validCatalog(mirror)) return mirror;
      const published = __PLAYLINK_BROWSER_GAMES__;
      for (const game of mirror.games) {
        // Emberwake's mirror entry redirects to Pages even in the Chinese catalog.
        game.previewPages = game.id === 'emberwake' || mirror.gameLanguage !== 'zh-CN' && published.localizedIds.includes(game.id);
      }
      for (const game of published.games) {
        if (retiredWebGames.includes(game.id)) continue;
        if (mirror.games.some(item => item.id === game.id)) continue;
        mirror.games.push({...game, previewPages:true});
        if (!mirror.groups.some(group => group.id === game.category)) {
          mirror.groups.push(published.groups.find(group => group.id === game.category)!);
        }
      }
      return mirror;
    }
  } catch { /* Show the same retry message for network and parsing errors. */ }
  finally { window.clearTimeout(timer); }
  throw new Error(t('无法读取游戏列表，请检查网络后重试。'));
}

type LocalGame = {
  id:string; title:string; author?:string; builtAt?:string; directory:string; cover:string | null; coverUrl:string | null; metadataError:string | null;
};
type GameCard = {
  id:string; title:string; author?:string; cover:string | null; source:GameSource; playable:boolean; deployable:boolean;
  details?:string; downloaded?:boolean;
};
type GameSource = 'online' | 'local';
type GameLaunch = {url:string; builtAt?:string | null};
type ControllerSession = {webSocketUrl?:string; session:string; port:number; addresses:string[]; discovery:boolean};
type ControllerPlayer = {id:number; connected:boolean; controllerId:string; transport?:string;
  gamepad?:{id?:string; index?:number}; buttons:Record<string, boolean>};
type ControllerState = {session:string; revision:number; connections:number; players:ControllerPlayer[]};
type ControllerConnection = {
  controller?:ControllerSession;
  snapshot?:ControllerState;
  unlisten?:UnlistenFn;
  physical?:ReturnType<typeof createPhysicalGamepadReader>;
  physicalFrame?:number;
  physicalActive?:boolean;
  physicalError?:boolean;
  detectedPads?:{id:string; index:number}[];
};
type ActiveGame = ControllerConnection & {
  id:string;
  source:GameSource;
  frame:HTMLIFrameElement;
  origin:string;
  ready:boolean;
  hostSplash:boolean;
  enteredFullscreen?:boolean;
  localMount?:string;
  saveOperations?:Map<string, 'save' | 'load'>;
  saveError?:'save' | 'load';
  statusFrame?:number;
};
function gameLanguage() { return locale() === 'en' ? 'en' : 'zh'; }
function gameName(game:Game) { return gameLanguage() === 'en' ? game.en : game.zh; }
function gameUrl(base:string, id:string) { return base + encodeURIComponent(id) + '/tv.html?lang=zh'; }
const escape = (value:string) => value.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
function gameBuildTime(value:unknown):string {
  // Date.parse accepts timezone-less strings and normalizes invalid calendar dates.
  if (typeof value !== 'string' || !/^(?!0000)\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value)) return t('未提供');
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date.toISOString() !== value.replace('Z', '.000Z')) return t('未提供');
  const label = new Intl.DateTimeFormat(locale(), {dateStyle:'medium', timeStyle:'long'}).format(date);
  return `<time datetime="${escape(value)}" title="${escape(value)}">${escape(label)}</time>`;
}
function gameplayInstructions(text = ''):string {
  return (text.match(/[^。！？.!?\r\n]+[。！？.!?]*\s*/gu) ?? [])
    .filter(sentence => !/wi[\s-]?fi|\bTCP\b|无线手柄|同一局域网|搜索键|controller.*(?:search|same network)/i.test(sentence))
    .join('').trim();
}

type GameLibraryView = {tools:string; content:string};

export class Games {
  private group = '';
  source:GameSource = 'online';
  private localGames:LocalGame[] = [];
  private listing = 0;
  private localLoading = false;
  private localError = '';
  private registrationError = '';
  private choosing = false;
  private configOpen = false;
  private player = document.createElement('dialog');
  private active?:ActiveGame;
  private readyTimeout?:number;
  private resizeTimeout?:number;
  private saveStatusTimeout?:number;
  private catalog?:Catalog;
  private loading = false;
  private catalogError = '';
  private completedDuringRefresh = new Map<string,string>();
  // Finish late starts and stops in order when a player exits and opens another title.
  private socketWork = Promise.resolve();

  private windowWork = Promise.resolve();
  private focusRevision = 0;
  private windowFocused = true;
  private physicalConnection?:ControllerConnection;

  private readonly packaging:WebGamePackaging;

  constructor(deployment:GameDeployment, private readonly changed:() => void,
    private readonly icon:(name:string) => string) {
    this.packaging = new WebGamePackaging(deployment);
    // Artwork can be offline while the verified game is still playable.
    document.addEventListener('error', event => {
      const image = event.target;
      if (image instanceof HTMLImageElement && image.matches('.web-game-image img')) image.hidden = true;
    }, true);
    this.player.className = 'game-player';
    this.player.setAttribute('aria-labelledby', 'game-player-title');
    document.body.append(this.player);
    this.player.addEventListener('cancel', e => { e.preventDefault(); this.close(); });
    this.player.addEventListener('click', event => {
      const target = event.target as HTMLElement;
      if (target.closest('[data-close-game]')) this.close();
      else if (target.closest('[data-reveal-game-controls]')) {
        this.player.querySelector<HTMLButtonElement>('[data-close-game]')?.focus({preventScroll:true});
      }
    });
    document.addEventListener('fullscreenchange', () => this.syncBrowserFullscreen());
    document.addEventListener('webkitfullscreenchange', () => this.syncBrowserFullscreen());
    const syncActivity = () => this.syncActivity();
    document.addEventListener('visibilitychange', syncActivity);
    document.addEventListener('visibilitychange', () => this.syncPhysicalActivity());
    if (desktop) {
      const win = getCurrentWindow();
      const resyncWindow = () => this.scheduleWindowSync();
      void win.onFocusChanged(({payload}) => {
        this.windowFocused = payload;
        this.syncPhysicalActivity();
        ++this.focusRevision;
        this.sendActivity(payload);
        resyncWindow();
      }).catch(() => {});
      void win.onResized(resyncWindow).catch(() => {});
      window.addEventListener('resize', resyncWindow);
      document.addEventListener('visibilitychange', resyncWindow);
    } else {
      window.addEventListener('focus', syncActivity);
      window.addEventListener('blur', () => queueMicrotask(syncActivity));
    }
    window.addEventListener('pagehide', () => this.close());
    window.addEventListener('message', event => {
      const active = this.active;
      if (!active || event.origin !== active.origin || event.source !== active.frame.contentWindow) return;
      if (!desktop && event.data?.type === 'playlink:build-info' && event.data.gameId === active.id) {
        this.buildTime(event.data.builtAt);
      }
      if (event.data?.type === 'playlink:save-status') this.receiveSaveStatus(active, event.data);
      if (event.data?.type === 'puretv:game-exit') this.close();
      if (event.data?.type === 'puretv:game-ready') {
        active.ready = true;
        if (!active.hostSplash) this.revealGame();
        else if (this.player.hasAttribute('data-awaiting-game-frame')) {
          this.status('[data-frame-status]', t('正在渲染赛道…'));
        }
        this.forward(active);
        if (event.data.keepFocus !== true) active.frame.focus({preventScroll:true});
        this.syncActivity();
      }
      if (active.hostSplash && event.data?.gameId === active.id &&
          (event.data.type === 'puretv:game-first-frame' || event.data.type === 'puretv:game-start-error')) {
        this.revealGame(event.data.type === 'puretv:game-first-frame');
      }
    });
  }

  get playing():boolean { return !!this.active; }

  async setSource(source:GameSource):Promise<void> {
    this.source = source;
    const refresh = source === 'local' && desktop ? this.refreshLocal() : undefined;
    this.changed();
    await refresh;
  }

  async refreshLocal():Promise<void> {
    const request = ++this.listing;
    this.localLoading = true;
    this.localError = '';
    try {
      const games = await invoke<LocalGame[]>('list_local_games');
      if (request === this.listing) this.localGames = games;
    } catch (error) {
      if (request === this.listing) this.localError = String(error);
    } finally {
      if (request === this.listing) {
        this.localLoading = false;
        this.changed();
      }
    }
  }

  async chooseLocal():Promise<void> {
    if (this.choosing) return;
    this.choosing = true;
    this.registrationError = '';
    this.changed();
    let added:LocalGame | null = null;
    try {
      added = await invoke<LocalGame | null>('choose_local_game');
      if (added) await this.refreshLocal();
    } catch (error) {
      this.registrationError = error instanceof Error ? error.message : String(error);
    } finally {
      this.choosing = false;
      this.changed();
      const selector = added ? `[data-play-local="${CSS.escape(added.id)}"]` : '[data-choose-local]';
      document.querySelector<HTMLElement>(selector)?.focus({preventScroll:true});
    }
  }

  toggleConfig():void {
    this.configOpen = !this.configOpen;
    this.changed();
    document.querySelector<HTMLElement>('[data-game-config]')?.focus({preventScroll:true});
  }

  private renderLocal(mcpConfig:string):GameLibraryView {
    if (!desktop) return {tools:'', content:`<p>${t('请在桌面客户端中添加和游玩本地游戏。')}</p>`};
    const tools = `<button type="button" data-game-config aria-expanded="${this.configOpen}" aria-controls="game-mcp-config">${t('游戏 MCP')}</button>
      <button type="button" class="primary" data-choose-local${this.choosing ? ' disabled' : ''}>${t('添加游戏文件夹')}</button>`;
    const content = `<div class="local-games-scroll" data-scroll="local-games">
      <section class="panel" id="game-mcp-config" ${this.configOpen ? '' : 'hidden'}>
        <p>${t('用 Agent 注册并打开本地网页游戏，读取手柄协议、查看状态和测试按键。')}</p>
        ${mcpConfig}
      </section>
      ${this.registrationError ? `<p role="alert">${escape(message(this.registrationError))}</p>` : ''}
      ${this.localError ? `<p role="alert">${escape(message(this.localError))} <button data-refresh-local>${t('重试')}</button></p>` : ''}
      ${this.localGames.length ? `<div class="web-game-grid">${this.localGames.map(game => {
        const error = game.metadataError || (!game.coverUrl ? t('请补充 game.json 和封面，然后重新添加此文件夹。') : '');
        const details = error ? `${message(error)} · ${game.directory}` : '';
        return this.gameCard({id:game.id, title:game.title, author:game.author, source:'local', cover:game.coverUrl,
          playable:true, deployable:!error, details});
      }).join('')}</div>` :
        `<p class="hint">${this.localLoading ? t('正在读取游戏列表…') : t('选择包含 index.html、game.json 和封面图片的文件夹。')}</p>`}
      </div>`;
    return {tools, content};
  }

  async refresh():Promise<void> {
    if (this.loading) return;
    this.loading = true;
    this.catalogError = '';
    try {
      const catalog = desktop ? await invoke<Catalog>('game_library_catalog') : await browserCatalog();
      if (!validCatalog(catalog)) throw new Error(t('游戏列表格式无效。'));
      if (!desktop) {
        catalog.games = catalog.games.filter(game => !retiredWebGames.includes(game.id));
        // Some mirrors still serve titles from before original credits were recorded.
        const credits = new Map<string, {title:string; titleEn?:string; author:string}>(Object.entries(gameCredits));
        for (const game of catalog.games) {
          const credit = credits.get(game.id);
          if (!game.author?.trim() && credit) {
            game.zh = credit.title;
            game.en = credit.titleEn ?? credit.title;
            game.author = credit.author;
          }
        }
      }
      // A download may finish after the native command snapshots its cache status.
      for (const game of catalog.games) {
        const completed = this.completedDuringRefresh.get(game.id);
        if (completed && completed === packageRevision(catalog, game)) game.downloaded = true;
      }
      this.catalog = catalog;
      if (!this.catalog.groups.some(group => group.id === this.group)) this.group = '';
    } catch (error) {
      this.catalogError = error instanceof Error ? error.message : String(error);
    } finally {
      this.loading = false;
      this.completedDuringRefresh.clear();
      this.changed();
    }
  }

  private downloadedBadge(id:string):string {
    return `<span class="web-game-downloaded" id="downloaded-${escape(id)}" data-downloaded-game="${escape(id)}">${t('已下载')}</span>`;
  }

  private markDownloaded(game:Game, revision:string):void {
    if (this.loading) this.completedDuringRefresh.set(game.id, revision);
    const catalog = this.catalog;
    const current = catalog?.games.find(entry => entry.id === game.id);
    if (!catalog || !current || !hasWebPackage(current) || packageRevision(catalog, current) !== revision || current.downloaded) return;
    current.downloaded = true;
    if (this.source === 'online') this.changed();
  }

  render(mcpConfig:string):string {
    const tabs = (['online', 'local'] as const).map(source => {
      const selected = this.source === source;
      return `<button type="button" id="game-source-${source}" role="tab" data-game-source="${source}" aria-controls="game-source-panel" aria-selected="${selected}" tabindex="${selected ? 0 : -1}" class="${selected ? 'primary' : ''}">${source === 'online' ? t('线上游戏') : t('本地游戏')}</button>`;
    }).join('');
    const view = this.source === 'local' ? this.renderLocal(mcpConfig) : this.renderOnline();
    return `<div class="game-library-bar">
        <div class="application-tabs" role="tablist" aria-label="${t('游戏来源')}">${tabs}</div>
        ${view.tools ? `<div class="web-game-tools">${view.tools}</div>` : ''}
      </div>
      <section class="game-source-panel" id="game-source-panel" role="tabpanel" aria-labelledby="game-source-${this.source}">${view.content}</section>`;
  }

  private gameCard(game:GameCard):string {
    const id = escape(game.id), title = escape(game.title);
    const local = game.source === 'local';
    const suffix = local ? 'local' : 'game';
    const detailsId = `unavailable-${suffix}-${id}`;
    const description = game.details ? detailsId : game.downloaded ? 'downloaded-' + id : '';
    const badge = game.downloaded ? this.downloadedBadge(game.id) : '';
    const image = game.cover ? `<img loading="lazy" src="${escape(game.cover)}" alt="">` : '';
    const author = game.author?.trim();
    const byline = author ? `${t('原作者')} · ${escape(author)}` : t('未知作者');
    const deployLabel = t('部署到电视');
    return `<article class="web-game-card${desktop ? ' with-deploy' : ''}">
      <button type="button" class="web-game-cover" data-play-${suffix}="${id}" aria-label="${title}"${game.playable ? '' : ' disabled'}${description ? ` aria-describedby="${description}"` : ''}>
        <span class="web-game-image"><span class="web-game-placeholder" aria-hidden="true">${this.icon('gamepad')}${image ? '' : t('缺少封面')}</span>${image}${badge}</span>
        <strong>${title}</strong></button>
      <small class="web-game-author">${byline}</small>
      ${game.details ? `<small class="web-game-unavailable" id="${detailsId}">${escape(game.details)}</small>` : ''}
      ${desktop ? `<button type="button" class="web-game-deploy" data-deploy-${suffix}="${id}"
        aria-label="${title} · ${deployLabel}"${game.deployable ? '' : ` disabled aria-describedby="${detailsId}"`}>
        ${this.icon('monitor')}<span>${deployLabel}</span></button>` : ''}
      </article>`;
  }

  private renderOnline():GameLibraryView {
    if (!this.catalog && !this.loading && !this.catalogError) void this.refresh();
    const reload = `<button type="button" data-refresh-games${this.loading ? ' disabled' : ''}>${this.icon('refresh')}${this.loading ? t('正在读取游戏列表…') : this.catalogError ? t('重试') : t('刷新列表')}</button>`;
    const error = this.catalogError ? `<p role="alert">${escape(message(this.catalogError))}</p>` : '';
    if (!this.catalog) return {tools:reload, content:error};
    const {games, groups} = this.catalog;
    const options = groups.map(group => `<option value="${escape(group.id)}"${group.id === this.group ? ' selected' : ''}>${escape(locale() === 'en' ? group.en : t(group.zh))}</option>`).join('');
    const listed = games.filter(game => !this.group || game.category === this.group).map((game):GameCard => {
      const imagePath = encodeURIComponent(game.id) + (game.kind === 'hosted' ? '/thumb.webp' : '/thumb.png');
      const playable = hasWebPackage(game);
      const coverBase = desktop && game.releaseBase ? game.releaseBase + 'web/' : game.previewPages ? pagesWeb : libraryWeb;
      return {id:game.id, title:gameName(game), author:game.author, cover:coverBase + imagePath, source:'online',
        playable, deployable:true, downloaded:desktop && playable && game.downloaded,
        details:playable ? '' : t('暂无可下载的游戏包')};
    }).sort((a, b) => Number(!!b.downloaded) - Number(!!a.downloaded));
    const tools = `<label>${t('游戏分类')} <select name="gameGroup"><option value="">${t('全部游戏')}</option>${options}</select></label>
      <span class="game-library-count">${t('游戏数量')} · ${listed.length}</span>${reload}`;
    const content = `${error}<div class="web-game-grid" data-scroll="games-${this.group || 'all'}">${listed.map(game => this.gameCard(game)).join('')}</div>`;
    return {tools, content};
  }

  setGroup(group:string):void { this.group = group; }

  deploy(id:string, opener:HTMLButtonElement):void {
    if (!desktop || this.active) return;
    if (this.source === 'local') {
      const game = this.localGames.find(entry => entry.id === id);
      if (game?.coverUrl && !game.metadataError) this.packaging.open(id, game.title, 'local', opener);
      return;
    }
    const catalog = this.catalog;
    const game = catalog?.games.find(entry => entry.id === id);
    if (!catalog || !game) return;
    const revision = packageRevision(catalog, game);
    this.packaging.open(id, gameName(game), game.kind, opener, () => this.markDownloaded(game, revision));
  }

  private sendActivity(focused:boolean):void {
    const active = this.active;
    if (active?.hostSplash && active.ready) active.frame.contentWindow?.postMessage(
      {type:'puretv:game-activity', active:focused && !document.hidden}, active.origin);
  }

  private syncActivity():void {
    if (!this.active?.hostSplash || !this.active.ready) return;
    const revision = ++this.focusRevision;
    if (desktop && !document.hidden) {
      // The native window can stay active even when WebKit blurs the iframe during a Space transition.
      void getCurrentWindow().isFocused().catch(() => document.hasFocus()).then(focused => {
        if (revision === this.focusRevision) this.sendActivity(focused);
      });
    } else this.sendActivity(document.hasFocus());
  }

  private revealGame(ready = true):void {
    this.player.removeAttribute('data-awaiting-game-frame');
    this.player.toggleAttribute('data-game-ready', ready);
    window.clearTimeout(this.readyTimeout);
    this.status('[data-frame-status]', '');
  }

  private receiveSaveStatus(active:ActiveGame, data:Record<string, unknown>):void {
    const {gameId, operation, operationId, status} = data;
    if (gameId !== active.id || (operation !== 'save' && operation !== 'load') ||
        typeof operationId !== 'string' || !operationId || operationId.length > 128 || typeof status !== 'string') return;
    const busy = status === 'saving' && operation === 'save' || status === 'loading' && operation === 'load';
    if (!busy && !['saved', 'loaded', 'empty', 'error', 'cancelled', 'skipped'].includes(status)) return;
    if (status === 'saved' && operation !== 'save' || ['loaded', 'empty'].includes(status) && operation !== 'load') return;
    const operations = active.saveOperations ??= new Map();
    if (busy) {
      if (operations.size >= 32 && !operations.has(operationId)) return;
      if (!operations.size) active.saveError = undefined;
      operations.set(operationId, operation);
    } else {
      if (operations.get(operationId) !== operation) return;
      operations.delete(operationId);
      if (status === 'error') active.saveError = operation;
    }
    window.clearTimeout(this.saveStatusTimeout);
    const indicator = this.player.querySelector<HTMLElement>('[data-game-save-status]')!;
    const pending = operations.values().next().value;
    indicator.hidden = !pending && !active.saveError && !['saved', 'loaded'].includes(status);
    indicator.dataset.busy = String(!!pending);
    indicator.setAttribute('aria-busy', String(!!pending));
    indicator.dataset.state = active.saveError ? 'error' : status;
    indicator.textContent = pending ? pending === 'save' ? t('正在保存进度…') : t('正在读取存档…') :
      active.saveError ? active.saveError === 'save' ? t('保存进度失败') : t('读取存档失败') :
      status === 'saved' ? t('进度已保存') : status === 'loaded' ? t('存档已读取') : '';
    if (!indicator.hidden && !pending && !active.saveError) {
      this.saveStatusTimeout = window.setTimeout(() => {
        if (this.active === active) indicator.hidden = true;
      }, 2200);
    }
  }

  private scheduleWindowSync():void {
    window.clearTimeout(this.resizeTimeout);
    const active = this.active;
    if (!active) return;
    const readWindow = () => {
      void getCurrentWindow().isFullscreen().then(full => {
        if (this.active === active) {
          this.setFullscreenState('native', full);
          this.syncActivity();
        }
      }).catch(() => {});
    };
    this.resizeTimeout = window.setTimeout(() => {
      readWindow();
      // AppKit can deliver its final resize before the Space transition commits.
      this.resizeTimeout = window.setTimeout(readWindow, 1800);
    }, 150);
  }

  private setFullscreenState(kind:'native' | 'browser', full:boolean):void {
    this.player.toggleAttribute('data-' + kind + '-fullscreen', full);
  }

  private syncBrowserFullscreen():void {
    const doc = document as Document & {webkitFullscreenElement?:Element};
    this.setFullscreenState('browser', !!(doc.fullscreenElement || doc.webkitFullscreenElement));
    this.syncActivity();
  }

  private createPlayer(id:string, title:string, loading:string, hint:string, versionCode = 0, builtAt?:string):ActiveGame {
    const firstFrameVersion = this.source === 'online' ? firstFrameVersions.get(id) : undefined;
    const keepWindow = firstFrameVersion !== undefined;
    const hostSplash = keepWindow && versionCode >= firstFrameVersion;
    const content = document.createElement('div');
    content.className = 'game-player-content';
    content.innerHTML = `<div class="game-player-controls"><div class="game-player-toolbar">
      <button type="button" data-close-game>← ${t('返回游戏列表')}</button>
      <h2 id="game-player-title">${escape(title)}</h2>
      <div class="game-status" role="status" aria-label="${t('游戏状态')}" tabindex="0">
        <p><span data-frame-status></span> <span data-socket-status></span></p>
      </div>
      <p class="game-build-time" data-game-build-time>${t('构建时间：')}${gameBuildTime(desktop ? undefined : builtAt)}</p>
      <p class="game-player-instructions" data-game-instructions hidden></p>
    </div>
    <button type="button" class="game-player-handle" data-reveal-game-controls aria-label="${t('显示游戏工具栏')}"></button></div>
    <div class="game-save-status" data-game-save-status role="status" aria-live="polite" aria-atomic="true" hidden></div>
    <div class="game-download-progress" data-game-download-progress hidden>${gameDownloadMeter()}</div>`;
    const frame = document.createElement('iframe');
    frame.title = title;
    frame.allow = 'gamepad; fullscreen; autoplay';
    frame.sandbox.add('allow-scripts', 'allow-same-origin', 'allow-pointer-lock');
    const active:ActiveGame = {id, source:this.source, frame, ready:false, origin:'', hostSplash};
    this.active = active;
    this.player.toggleAttribute('data-awaiting-game-frame', hostSplash);
    const stage = document.createElement('div');
    stage.className = 'game-player-stage';
    // Anchor save feedback to the playfield, below the toolbar in a normal window.
    stage.append(frame, content.querySelector('[data-game-save-status]')!);
    content.append(stage);
    this.player.append(content);
    this.status('[data-frame-status]', loading);
    this.status('[data-socket-status]', hint);
    this.player.showModal();
    frame.focus({preventScroll:true});
    this.syncBrowserFullscreen();
    if (desktop) {
      this.windowWork = this.windowWork.then(async () => {
        const appWindow = getCurrentWindow();
        const alreadyFullscreen = await appWindow.isFullscreen();
        if (this.active !== active) return;
        if (!keepWindow && !alreadyFullscreen) {
          await appWindow.setFullscreen(true);
          active.enteredFullscreen = true;
        }
        if (this.active === active) this.setFullscreenState('native', alreadyFullscreen || !keepWindow);
      }).catch(() => {}); // The player still fills the window if fullscreen is unavailable.
    } else if (!keepWindow && !this.player.hasAttribute('data-browser-fullscreen')) {
      void content.requestFullscreen?.().catch(() => {});
    }
    return active;
  }

  async openLocal(id:string, title = this.localGames.find(entry => entry.id === id)?.title):Promise<void> {
    if (!desktop || !title || this.active || this.source !== 'local') return;
    const active = this.createPlayer(id, title, t('正在加载游戏…'), t('正在读取手柄状态…'), 0,
      this.localGames.find(entry => entry.id === id)?.builtAt);
    this.socketWork = this.socketWork.then(async () => {
      if (this.active !== active) return;
      const launch = await invoke<GameLaunch>('play_local_game', {id});
      const mount = launch.url;
      if (this.active !== active) {
        await invoke('release_local_game', {url:mount});
        return;
      }
      active.localMount = mount;
      const url = new URL(mount);
      if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !['48735','48736','48737','48738'].includes(url.port) ||
          !/^\/games\/[a-f0-9]{32}\/index\.html$/.test(url.pathname)) throw new Error(t('本地游戏资源暂不可用。'));
      active.origin = url.origin;
      this.buildTime(launch.builtAt);
      try {
        await this.startControllers(active, url.origin);
        if (active.controller?.webSocketUrl) url.searchParams.set('puretvSocket', active.controller.webSocketUrl);
      } catch {
        if (this.active !== active) return;
        this.status('[data-socket-status]', t('手柄状态不可用。'));
      }
      if (this.active !== active) return;
      active.frame.addEventListener('load', () => {
        if (this.active !== active) return;
        active.ready = true;
        this.player.setAttribute('data-game-ready', '');
        this.status('[data-frame-status]', '');
        this.forward(active);
        active.frame.focus();
      }, {once:true});
      active.frame.src = sensitivityURL(url.href);
    }).catch(error => {
      if (this.active === active) {
        this.status('[data-frame-status]', message(String(error)));
        this.status('[data-socket-status]', '');
      }
    });
    await this.socketWork;
  }

  open(id:string):void {
    const game = this.catalog?.games.find(entry => entry.id === id);
    if (!game || this.active || !hasWebPackage(game)) return;
    const loading = desktop && !game.downloaded ? t('正在准备本地游戏，首次使用需要下载…') : t('正在加载游戏…');
    const hint = desktop && game.kind !== 'hosted' ? t('正在读取手柄状态…') : t('手柄状态不可用。');
    const active = this.createPlayer(id, gameName(game), loading, hint, game.versionCode,
      game.previewPages ? undefined : game.builtAt);
    if (!desktop || game.kind === 'hosted') this.readBrowserControllerStatus(active);
    const instructions = this.player.querySelector<HTMLElement>('[data-game-instructions]')!;
    instructions.textContent = gameplayInstructions(game.controls?.[gameLanguage()]);
    instructions.hidden = !instructions.textContent;
    const navigate = (base:string) => {
      const url = new URL(gameUrl(base, id));
      if (active.hostSplash) url.searchParams.set('hostSplash', '1');
      if (!desktop || active.hostSplash) this.readyTimeout = window.setTimeout(() => {
        if (this.active !== active) return;
        if (active.hostSplash && active.ready) return;
        this.player.removeAttribute('data-awaiting-game-frame');
        this.status('[data-frame-status]', t('游戏加载较慢，请检查网络。'));
      }, 25000);
      active.frame.src = sensitivityURL(url.href);
    };
    if (desktop) {
      const revision = packageRevision(this.catalog!, game);
      const transfer = this.player.querySelector<HTMLElement>('[data-game-download-progress]')!;
      const onProgress = new Channel<MarketProgress>(event => {
        if (this.active !== active) return;
        updateGameDownloadMeter(transfer, event);
        this.status('[data-frame-status]', event.stage === 'verifying' ? t('正在校验游戏文件…') : t('正在下载游戏资源…'));
      });
      void invoke<GameLaunch>('local_game_base', {gameId:id, onProgress}).then(launch => {
        const base = launch.url;
        const url = new URL(base);
        if (!localOrigins.has(url.origin) || !url.pathname.startsWith('/games/') || !url.pathname.endsWith('/')) {
          throw new Error(t('本地游戏资源暂不可用。'));
        }
        this.markDownloaded(game, revision);
        if (this.active === active) {
          active.origin = url.origin;
          this.buildTime(launch.builtAt);
          this.status('[data-frame-status]', t('正在加载游戏…'));
          navigate(base);
        }
      }).catch(error => {
        if (this.active === active) {
          this.status('[data-frame-status]', message(error instanceof Error ? error.message : String(error)));
        }
      }).finally(() => {
        onProgress.onmessage = () => {};
        transfer.hidden = true;
      });
    } else {
      const base = game.previewPages ? pagesWeb : libraryWeb;
      active.origin = new URL(base).origin;
      navigate(base);
    }
    if (desktop && game.kind !== 'hosted') {
      this.socketWork = this.socketWork.then(() => this.startControllers(active)).catch(() => {
        if (this.active === active) this.status('[data-socket-status]', t('手柄状态不可用。'));
      });
    }
  }

  startTestControllers(onState:(pads:TestedGamepad[]) => void, onStatus:(text:string) => void):() => void {
    if (!desktop || this.active) return () => {};
    const connection:ControllerConnection = {};
    let open = true;
    onStatus(t('正在启动无线手柄服务…'));
    this.socketWork = this.socketWork.then(() => this.connectControllers(
      connection, {players:2}, () => open, () => {
        onStatus(this.controllerStatus(connection));
        const players = connection.snapshot?.players ?? [];
        onState(players.filter(player => player.connected && player.transport !== 'gamepad').map(player => ({
          key:`wifi-${player.id}`, name:`Wi-Fi · P${player.id} · ${player.controllerId}`,
          buttons:Object.entries(player.buttons).map(([label, pressed]) => ({label, pressed, value:Number(pressed)})),
          axes:[]
        })));
      }
    )).catch(() => {
      if (open) onStatus(t('无线手柄服务不可用。'));
    });
    return () => {
      open = false;
      this.stopControllers(connection);
    };
  }

  private startControllers(active:ActiveGame, gameOrigin?:string):Promise<void> {
    // Physical pads now share these seats too; leave both available for games with local co-op.
    const options = gameOrigin ? {players:2, gameOrigin, localGameId:active.id} : {players:2};
    return this.connectControllers(active, options, () => this.active === active, () => {
      this.forward(active);
      this.status('[data-socket-status]', this.controllerStatus(active));
    });
  }

  private async connectControllers(connection:ControllerConnection, options:{players:number; gameOrigin?:string; localGameId?:string},
    isCurrent:() => boolean, changed:() => void):Promise<void> {
    if (!isCurrent()) return;
    const update = (snapshot:ControllerState) => {
      if (!isCurrent() || !connection.controller || connection.controller.session !== snapshot.session ||
          (connection.snapshot && connection.snapshot.revision >= snapshot.revision)) return;
      connection.snapshot = snapshot;
      changed();
    };
    const unlisten = await listen<ControllerState>('game-controller-state', ({payload}) => update(payload));
    if (!isCurrent()) { unlisten(); return; }
    connection.unlisten = unlisten;
    const controller = await invoke<ControllerSession>('start_game_controllers', options);
    if (!isCurrent()) { await invoke('stop_game_controllers', {session:controller.session}); return; }
    connection.controller = controller;
    if (typeof navigator.getGamepads === 'function') {
      try {
        // Establish authority before publishing a snapshot so games do not also read the same pad.
        await invoke('update_system_gamepads', {session:controller.session, pads:[]});
        if (!isCurrent()) return;
        const reader = createPhysicalGamepadReader({
          getGamepads:() => {
            try {
              const devices = Array.from(navigator.getGamepads());
              const detected = devices.filter((pad):pad is Gamepad => !!pad?.connected)
                .map(pad => ({id:pad.id, index:pad.index}));
              if (JSON.stringify(detected) !== JSON.stringify(connection.detectedPads)) {
                connection.detectedPads = detected;
                changed();
              }
              return devices;
            } catch (error) {
              connection.detectedPads = undefined;
              throw error;
            }
          },
          send:async pads => {
            await invoke('update_system_gamepads', {session:controller.session, pads});
            if (pads.length && connection.physicalError) {
              connection.physicalError = false;
              if (isCurrent()) changed();
            }
          },
          onError:() => {
            connection.physicalError = true;
            if (isCurrent()) changed();
          }
        });
        connection.physical = reader;
        this.physicalConnection = connection;
        this.syncPhysicalActivity();
        // Native focus does not blur when focus moves into the game iframe.
        void getCurrentWindow().isFocused().then(focused => {
          if (this.physicalConnection === connection) {
            this.windowFocused = focused;
            this.syncPhysicalActivity();
          }
        }).catch(() => {});
        const poll = () => {
          if (!isCurrent() || connection.physical !== reader) return;
          // The reader owns reads and retries, including releasing inputs on a failed read.
          reader.sample();
          connection.physicalFrame = requestAnimationFrame(poll);
        };
        poll();
      } catch {
        connection.physicalError = true;
      }
    }
    if (!isCurrent()) return;
    changed();
    update(await invoke<ControllerState>('game_controller_state', {session:controller.session}));
  }

  private stopControllers(connection:ControllerConnection):void {
    if (connection.physicalFrame !== undefined) cancelAnimationFrame(connection.physicalFrame);
    const release = connection.physical?.close();
    connection.physical = undefined;
    if (this.physicalConnection === connection) this.physicalConnection = undefined;
    connection.unlisten?.();
    connection.unlisten = undefined;
    const session = connection.controller?.session;
    connection.controller = undefined;
    if (session) this.socketWork = this.socketWork.then(async () => {
      await release;
      await invoke<void>('stop_game_controllers', {session});
    }).catch(() => {});
  }

  private syncPhysicalActivity():void {
    const connection = this.physicalConnection;
    if (!connection?.physical) return;
    const active = this.windowFocused && !document.hidden;
    if (connection.physicalActive === active) return;
    connection.physicalActive = active;
    if (active) connection.physical.resume();
    else connection.physical.suspend();
  }

  private controllerStatus(connection:ControllerConnection):string {
    const snapshot = connection.snapshot;
    const connected = snapshot?.players.filter(player => player.connected) ?? [];
    const names = connected.map(player => `P${player.id} ${player.gamepad?.id || player.controllerId || t('手柄')}`);
    // Unmapped devices and devices waiting for a player seat are still physically connected.
    for (const pad of connection.detectedPads ?? []) {
      if (!connected.some(player => player.gamepad?.index !== undefined ? player.gamepad.index === pad.index : player.gamepad?.id === pad.id)) {
        names.push(pad.id || t('手柄'));
      }
    }
    if (!names.length && connection.physicalError) return t('实体手柄状态不可用。');
    if (!snapshot && !names.length) return t('正在读取手柄状态…');
    const status = names.length ? [t('已连接手柄'), ...names].join(' · ') : t('未连接手柄');
    return connection.physicalError ? `${status} · ${t('实体手柄状态不可用。')}` : status;
  }

  private readBrowserControllerStatus(active:ActiveGame):void {
    const poll = () => {
      if (this.active !== active) return;
      try {
        const names = Array.from(navigator.getGamepads()).filter(pad => pad?.connected)
          .map(pad => pad!.id || t('手柄'));
        this.status('[data-socket-status]', names.length ? [t('已连接手柄'), ...names].join(' · ') : t('未连接手柄'));
      } catch {
        this.status('[data-socket-status]', t('手柄状态不可用。'));
      }
      active.statusFrame = requestAnimationFrame(poll);
    };
    poll();
  }

  private forward(active:ActiveGame):void {
    if (active.ready && active.snapshot) {
      const {session:_, ...state} = active.snapshot;
      active.frame.contentWindow?.postMessage({type:'puretv:controller-state', state}, active.origin);
    }
  }

  private buildTime(value:unknown):void {
    const target = this.player.querySelector('[data-game-build-time]');
    if (target) target.innerHTML = t('构建时间：') + gameBuildTime(value);
  }

  private status(selector:string, text:string):void {
    const element = this.player.querySelector(selector);
    if (element && element.textContent !== text) element.textContent = text;
  }

  close():void {
    const active = this.active;
    if (!active) return;
    this.active = undefined;
    ++this.focusRevision;
    window.clearTimeout(this.readyTimeout);
    window.clearTimeout(this.saveStatusTimeout);
    if (active.statusFrame !== undefined) cancelAnimationFrame(active.statusFrame);
    this.stopControllers(active);
    if (active.localMount) void invoke('release_local_game', {url:active.localMount}).catch(() => {});
    if (desktop) {
      this.windowWork = this.windowWork.then(async () => {
        if (active.enteredFullscreen) await getCurrentWindow().setFullscreen(false);
      }).catch(() => {});
    }
    window.clearTimeout(this.resizeTimeout);
    this.player.removeAttribute('data-awaiting-game-frame');
    this.player.removeAttribute('data-native-fullscreen');
    this.player.removeAttribute('data-game-ready');
    this.player.close();
    this.player.replaceChildren();
    document.querySelector<HTMLElement>(`[data-play-${active.source === 'local' ? 'local' : 'game'}="${CSS.escape(active.id)}"]`)?.focus({preventScroll:true});
  }
}
