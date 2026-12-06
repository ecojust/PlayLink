import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

const builtAt = '2026-12-06T12:34:56Z';
const previousBuild = '2025-01-02T03:04:05Z';
const frameHtml = '<!doctype html><title>Game</title><script>parent.postMessage({type:"puretv:game-ready"}, "*")</script>';
const panel = p => p.locator('dialog.game-player[open]');
async function close(p) {
  // Metadata can render before the frame takes focus and the fullscreen toolbar settles.
  await p.locator('dialog.game-player[open][data-game-ready]').waitFor();
  const dialog = panel(p), handle = dialog.locator('[data-reveal-game-controls]');
  const snapshot = () => p.evaluate(() => {
    const q = selector => {const e=document.querySelector(selector);return {html:e?.outerHTML,rect:e?.getBoundingClientRect().toJSON(),display:e?getComputedStyle(e).display:null}};
    return {active:document.activeElement?.outerHTML,focused:document.hasFocus(),fullscreen:document.fullscreenElement?.className,dialog:q('dialog.game-player'),handle:q('[data-reveal-game-controls]'),toolbar:q('.game-player-toolbar')};
  });
  console.log('BEFORE_HANDLE', JSON.stringify(await snapshot()));
  if (await handle.isVisible()) await handle.focus();
  console.log('AFTER_HANDLE', JSON.stringify(await snapshot()));
  try {await dialog.locator('[data-close-game]').click();}
  catch(error) {console.log('FAILED_CLICK', JSON.stringify(await snapshot()));throw error;}
}
async function assertTime(p, value, language = 'zh-CN') {
  const line = panel(p).locator('[data-game-build-time]');
  await line.locator('time').waitFor();
  assert.equal(await line.locator('time').getAttribute('datetime'), value);
  assert.equal(await line.locator('time').getAttribute('title'), value);
  const expected = await p.evaluate(({value, language}) => new Intl.DateTimeFormat(language, {
    dateStyle:'medium', timeStyle:'long', timeZone:'Asia/Shanghai'
  }).format(new Date(value)), {value, language});
  assert.equal(await line.innerText(), ({'zh-CN':'构建时间：', 'zh-TW':'建置時間：', en:'Build time: '})[language] + expected);
  assert.match(expected, /GMT\+8/);
}

export async function checkGameBuildTime(check, withoutAdb, library) {
  const game = library.games.find(game => game.id === 'tetris');
  const catalog = {...library, games:[{...game, builtAt:previousBuild}]};
  for (const language of ['zh-CN', 'en', 'zh-TW']) {
    await check('game build time uses the launched package and local timezone in ' + language, async p => {
      await p.route('http://127.0.0.1:48731/games/tetris/tv.html*', route => route.fulfill({contentType:'text/html', body:frameHtml}));
      if (language !== 'zh-CN') await p.locator('[name="locale"]').selectOption(language);
      await p.locator('[data-page="games"]').click();
      await p.evaluate(() => window.__holdNextOperation('local_game_base'));
      await p.locator('[data-play-game="tetris"]').click();
      await p.waitForFunction(() => window.__pendingOperations.some(operation => operation.action === 'local_game_base'));
      assert.equal(await panel(p).locator('[data-game-build-time] time').count(), 0, 'Catalog dates are not used for a package still being prepared');
      await p.evaluate(() => window.__releaseOperation('local_game_base', {}));
      await assertTime(p, builtAt, language);
      await p.locator('dialog.game-player[data-game-ready]').waitFor();
      await p.frameLocator('dialog.game-player iframe').locator('body').evaluate(() => parent.postMessage({type:'playlink:build-info', gameId:'tetris', builtAt:null}, '*'));
      await assertTime(p, builtAt, language);
      await panel(p).locator('[data-reveal-game-controls]').focus();
      await p.waitForFunction(() => document.querySelector('.game-player-toolbar').getBoundingClientRect().left >= -1);
      for (const [width, height] of [[960, 540], [1280, 720]]) {
        await p.setViewportSize({width, height});
        const line = panel(p).locator('[data-game-build-time]');
        const bounds = await line.boundingBox(), toolbar = await panel(p).locator('.game-player-toolbar').boundingBox();
        assert.ok(bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= width && bounds.y + bounds.height <= height);
        assert.ok(bounds.y >= toolbar.y && bounds.y + bounds.height <= toolbar.y + toolbar.height);
        assert.equal(await line.evaluate(el => el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight), false);
        assert.deepEqual(await panel(p).locator('iframe').boundingBox(), {x:0, y:0, width, height});
        if (process.env.PLAYLINK_CAPTURE_DIR && language === 'zh-CN') {
          await mkdir(process.env.PLAYLINK_CAPTURE_DIR, {recursive:true});
          await p.screenshot({path:`${process.env.PLAYLINK_CAPTURE_DIR}/build-time-${width}x${height}-fullscreen.png`});
        }
      }
      await p.evaluate(() => {window.__windowFullscreen = false; window.dispatchEvent(new Event('resize'));});
      await panel(p).locator('[data-reveal-game-controls]').waitFor({state:'hidden'});
      await assertTime(p, builtAt, language);
      assert.ok((await panel(p).locator('iframe').boundingBox()).y >= (await panel(p).locator('.game-player-toolbar').boundingBox()).height);
      if (process.env.PLAYLINK_CAPTURE_DIR && language === 'zh-CN') await p.screenshot({path:`${process.env.PLAYLINK_CAPTURE_DIR}/build-time-1280x720-windowed.png`});
    }, withoutAdb(), {gameCatalog:catalog, localGameBuiltAt:builtAt, timezoneId:'Asia/Shanghai'});
  }
  await check('game build time clears previous values and rejects missing or invalid launch metadata', async p => {
    await p.route('http://127.0.0.1:48731/games/tetris/tv.html*', route => route.fulfill({contentType:'text/html', body:frameHtml}));
    await p.locator('[data-page="games"]').click();
    await p.locator('[data-play-game="tetris"]').click();
    await assertTime(p, builtAt);
    await close(p);
    for (const value of [null, 'not-a-date', '2026-02-30T12:34:56Z', '2026-12-06T12:34:56',
      '2026-12-06T12:34:56.000Z', '2026-12-06T20:34:56+08:00', '0000-01-01T00:00:00Z', '<img src=x onerror=alert(1)>', 123]) {
      await p.evaluate(value => {window.__gameLaunchBuiltAt = value;}, value);
      await p.locator('[data-play-game="tetris"]').click();
      await p.locator('dialog.game-player[data-game-ready]').waitFor();
      assert.equal(await panel(p).locator('[data-game-build-time]').innerText(), '构建时间：未提供');
      assert.equal(await panel(p).locator('[data-game-build-time] time, [data-game-build-time] img').count(), 0);
      await close(p);
    }
  }, withoutAdb(), {gameCatalog:catalog, localGameBuiltAt:builtAt, timezoneId:'Asia/Shanghai'});
  await check('local game build time comes from the opened folder and does not retain a previous build', async p => {
    await p.route('http://127.0.0.1:48735/games/**', route => route.fulfill({contentType:'text/html', body:'<title>Local game</title>'}));
    await p.locator('[data-page="games"]').click();
    await p.getByRole('tab', {name:'本地游戏'}).click();
    await p.locator('[data-play-local="local-build"]').click();
    await assertTime(p, builtAt);
    await close(p);
    await p.evaluate(() => {window.__gameLaunchBuiltAt = null;});
    await p.locator('[data-play-local="local-build"]').click();
    await p.locator('dialog.game-player[data-game-ready]').waitFor();
    assert.equal(await panel(p).locator('[data-game-build-time]').innerText(), '构建时间：未提供');
  }, withoutAdb(), {localGames:[{id:'local-build', title:'Local Build', directory:'/games/build', builtAt:previousBuild}], localGameBuiltAt:builtAt, timezoneId:'Asia/Shanghai'});
  await check('browser game build time preserves older mirror metadata and leaves absent metadata unknown', async p => {
    await p.route('https://apps.b14f.com/game-library/web/tetris/tv.html*', route => route.fulfill({contentType:'text/html', body:frameHtml}));
    await p.locator('[data-page="games"]').click();
    await p.locator('[data-play-game="tetris"]').click();
    await assertTime(p, previousBuild);
    await close(p);
    await p.route('**/game-library/web/catalog.json', route => route.fulfill({json:{...catalog, games:[{...game, builtAt:undefined}]}}));
    await p.locator('[data-refresh-games]').click();
    await p.locator('[data-refresh-games]:enabled').waitFor();
    await p.locator('[data-play-game="tetris"]').click();
    assert.equal(await panel(p).locator('[data-game-build-time]').innerText(), '构建时间：未提供');
  }, null, {gameCatalog:catalog, timezoneId:'Asia/Shanghai'});
  await check('browser game build time trusts only its active Pages frame and clears unavailable build info', async p => {
    await p.route('https://ecojust.github.io/PlayLink/games/tetris/tv.html*', route => route.fulfill({contentType:'text/html', body:frameHtml}));
    await p.locator('[data-page="games"]').click();
    await p.locator('[data-play-game="tetris"]').click();
    await p.locator('dialog.game-player[data-game-ready]').waitFor();
    const line = panel(p).locator('[data-game-build-time]');
    assert.equal(await line.innerText(), '构建时间：未提供', 'Pages assets can differ from the catalog bundle');
    const emit = value => p.frameLocator('dialog.game-player iframe').locator('body').evaluate((_, value) => parent.postMessage({type:'playlink:build-info', gameId:'tetris', builtAt:value}, '*'), value);
    await emit(builtAt);
    await assertTime(p, builtAt);
    await p.frameLocator('dialog.game-player iframe').locator('body').evaluate(() => parent.postMessage({type:'playlink:build-info', gameId:'another-game', builtAt:null}, '*'));
    await p.evaluate(() => {
      const source = document.querySelector('dialog.game-player iframe').contentWindow;
      const data = {type:'playlink:build-info', gameId:'tetris', builtAt:null};
      window.dispatchEvent(new MessageEvent('message', {source, origin:'https://example.com', data}));
      window.dispatchEvent(new MessageEvent('message', {source:window, origin:'https://ecojust.github.io', data}));
      window.__oldBuildFrame = source;
    });
    await assertTime(p, builtAt);
    await emit(null);
    await p.waitForFunction(() => document.querySelector('[data-game-build-time]').textContent === '构建时间：未提供');
    await close(p);
    await p.locator('[data-play-game="tetris"]').click();
    await p.locator('dialog.game-player[data-game-ready]').waitFor();
    await p.evaluate(builtAt => window.dispatchEvent(new MessageEvent('message', {
      source:window.__oldBuildFrame, origin:'https://ecojust.github.io',
      data:{type:'playlink:build-info', gameId:'tetris', builtAt}
    })), builtAt);
    assert.equal(await panel(p).locator('[data-game-build-time]').innerText(), '构建时间：未提供');
  }, null, {gameCatalog:{...catalog, gameLanguage:undefined}, timezoneId:'Asia/Shanghai'});
  await check('browser game build time follows Emberwake to Pages even with a Chinese mirror', async p => {
    const entry = 'https://ecojust.github.io/PlayLink/games/emberwake/tv.html';
    await p.route(entry + '*', route => route.fulfill({contentType:'text/html', body:frameHtml}));
    await p.locator('[data-page="games"]').click();
    await p.locator('[data-play-game="emberwake"]').click();
    await p.locator('dialog.game-player[data-game-ready]').waitFor();
    assert.equal(await panel(p).locator('iframe').getAttribute('src'), entry + '?lang=zh');
    assert.equal(await panel(p).locator('[data-game-build-time]').innerText(), '构建时间：未提供');
    await p.frameLocator('dialog.game-player iframe').locator('body').evaluate((_, builtAt) => parent.postMessage({type:'playlink:build-info', gameId:'emberwake', builtAt}, '*'), builtAt);
    await assertTime(p, builtAt);
  }, null, {gameCatalog:{...library, gameLanguage:'zh-CN', games:[{...library.games.find(game => game.id === 'emberwake'), builtAt:previousBuild}]}, timezoneId:'Asia/Shanghai'});
}
