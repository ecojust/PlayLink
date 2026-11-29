import assert from 'node:assert/strict';
import { gameLibrary } from './fixtures.mjs';

const play = '[data-play-game="horizon-drive"]';
const dialog = 'dialog.game-player[open]';
const toggle = '[data-toggle-game-fullscreen]';
const local = 'http://127.0.0.1:48731/games/horizon-drive/tv.html';
const online = 'https://apps.b14f.com/game-library/web/horizon-drive/tv.html';

// Simulate a slow, initially white WebGL document. Controller readiness and
// the first rendered frame are independent signals from the real game.
const game = `<!doctype html><html style="background:white"><body><script>
  window.states = [];
  window.keys = [];
  window.activity = [];
  window.addEventListener('message', event => {
    if (event.source === parent && event.data.type === 'puretv:controller-state') states.push(event.data.state);
    if (event.source === parent && event.data.type === 'puretv:game-activity') activity.push(event.data.active);
  });
  window.addEventListener('keydown', event => keys.push(event.key));
</script></body></html>`;

function catalogVersion(versionCode) {
  return {...gameLibrary, games:gameLibrary.games.map(game => game.id === 'horizon-drive' ? {...game, versionCode} : game)};
}

async function prepare(page, source) {
  page.setDefaultTimeout(10000);
  await page.route(source + '*', route => route.fulfill({contentType:'text/html', body:game}));
  await page.locator('[data-page="games"]').click();
  return page.locator(play);
}

async function loadedFrame(page, source) {
  const handle = await page.waitForSelector(dialog + ' iframe[src]');
  const frame = await handle.contentFrame();
  await frame.waitForURL(source + '*');
  await frame.waitForFunction(() => Array.isArray(window.states));
  return frame;
}

function send(frame, type, gameId = 'horizon-drive') {
  return frame.evaluate(data => parent.postMessage(data, '*'), {type, gameId});
}

async function centerPixel(page, bounds) {
  const x = Math.floor(bounds.x + bounds.width / 2), y = Math.floor(bounds.y + bounds.height / 2);
  const png = await page.screenshot({clip:{x, y, width:1, height:1}});
  return page.evaluate(async bytes => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], {type:'image/png'}));
    const ctx = new OffscreenCanvas(1, 1).getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    return Array.from(ctx.getImageData(0, 0, 1, 1).data);
  }, [...png]);
}

async function assertMasked(page) {
  await page.locator(dialog + '[data-awaiting-game-frame]').waitFor();
  const bounds = await page.locator(dialog + ' iframe').boundingBox();
  assert.deepEqual(await centerPixel(page, bounds), [5, 7, 10, 255]);
  return bounds;
}

async function assertShown(page) {
  await page.locator(dialog + '[data-game-ready]:not([data-awaiting-game-frame])').waitFor();
  const bounds = await page.locator(dialog + ' iframe').boundingBox();
  assert.deepEqual(await centerPixel(page, bounds), [255, 255, 255, 255]);
  return bounds;
}

async function reveal(page) {
  const handle = page.locator(dialog + ' [data-reveal-game-controls]');
  if (await handle.isVisible()) await handle.focus();
}

export async function checkHorizonPlayer(check, withoutAdb) {
  await check('Horizon reopens with fresh wireless sessions, a stable first frame and the existing window mode', async page => {
    const card = await prepare(page, local);
    for (let round = 1; round <= 3; round++) {
      const fullscreen = round === 3;
      await page.evaluate(full => {
        window.__windowFullscreen = full;
        window.__holdNextOperation('local_game_base');
      }, fullscreen);
      await card.press('Enter');
      await page.waitForFunction(() => window.__pendingOperations.some(op => op.action === 'local_game_base'));
      const playing = page.locator(dialog);
      const initial = await assertMasked(page);
      await page.evaluate(() => window.__releaseOperation('local_game_base'));
      const frame = await loadedFrame(page, local);
      assert.equal(new URL(frame.url()).searchParams.get('hostSplash'), '1');
      await send(frame, 'puretv:game-ready');
      await frame.waitForFunction(() => states.some(state => state.revision === 0));
      const session = String(round);
      // The old phone or Wi-Fi session may still deliver a late event.
      await page.evaluate(session => {
        const emit = (id, revision, buttons) => window.__emitMcp('game-controller-state', {
          session:id, revision, connections:1, players:[{id:1, connected:true, controllerId:'wifi-pad', buttons}]
        });
        emit(String(Number(session) - 1), 99, {B:true});
        emit(session, 1, {UP:true});
      }, session);
      await frame.waitForFunction(() => states.some(state => state.revision === 1));
      assert.deepEqual(await frame.evaluate(() => states.map(s => s.revision)), [0, 1]);
      assert.equal(await frame.evaluate(() => states.at(-1).players[0].buttons.UP), true);
      await send(frame, 'puretv:game-first-frame', 'another-game');
      // Wait for the posted message to be processed before inspecting the cover.
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.deepEqual(await assertMasked(page), initial);
      await send(frame, 'puretv:game-first-frame');
      assert.deepEqual(await assertShown(page), initial);
      const frameHasFocus = () => document.activeElement === document.querySelector('dialog[open] iframe');
      await page.waitForFunction(frameHasFocus);
      await page.keyboard.press('ArrowUp');
      await frame.waitForFunction(() => keys.includes('ArrowUp'));
      await frame.waitForFunction(() => activity.at(-1) === true);
      if (round === 2) {
        for (const focused of [false, true]) {
          await page.evaluate(value => {
            window.__windowFocused = value;
            window.__emitMcp(value ? 'tauri://focus' : 'tauri://blur');
          }, focused);
          await frame.waitForFunction(value => activity.at(-1) === value, focused);
        }
      }
      const bar = playing.locator('.game-player-toolbar');
      if (fullscreen) {
        await page.mouse.move(initial.width / 2, initial.height / 2);
        await page.waitForFunction(() => document.querySelector('.game-player-toolbar').getBoundingClientRect().bottom <= 1);
        assert.deepEqual(initial, {x:0, y:0, ...page.viewportSize()});
      } else {
        assert.equal((await bar.boundingBox()).y, 0);
        assert.ok(initial.y > 0);
      }
      assert.equal(await page.evaluate(() => window.__windowFullscreen), fullscreen);
      if (round === 1) {
        // AppKit's last resize can arrive before the native fullscreen flag changes.
        await page.evaluate(() => {
          window.dispatchEvent(new Event('resize'));
          setTimeout(() => { window.__windowFullscreen = true; }, 1200);
        });
        await playing.locator('[data-reveal-game-controls]').waitFor({state:'visible'});
        assert.equal((await playing.locator('iframe').boundingBox()).y, 0);
        await page.evaluate(() => {
          window.__windowFullscreen = false;
          window.dispatchEvent(new Event('resize'));
        });
        await playing.locator('[data-reveal-game-controls]').waitFor({state:'hidden'});
      }
      if (round === 2) {
        await playing.locator(toggle).click();
        await page.waitForFunction(() => window.__windowFullscreen);
        await page.waitForFunction(frameHasFocus);
        await reveal(page);
        await playing.locator(toggle).press('Enter');
        await page.waitForFunction(() => !window.__windowFullscreen);
        await page.waitForFunction(frameHasFocus);
        assert.deepEqual(await playing.locator('iframe').boundingBox(), initial);
      }
      await reveal(page);
      await playing.locator('[data-close-game]').click();
      await page.waitForFunction(id => window.__gameCommands.some(c => c.command === 'stop_game_controllers' && c.session === id), session);
      assert.equal(frame.isDetached(), true);
      assert.equal(await card.evaluate(el => document.activeElement === el), true);
      assert.equal(await page.evaluate(() => window.__windowFullscreen), fullscreen);
    }
    assert.deepEqual(await page.evaluate(() => window.__fullscreenRequests), [true, false]);
  }, withoutAdb(), {gameCatalog:catalogVersion(4)});

  await check('Horizon browser preview toggles fullscreen on demand and reveals game startup errors', async page => {
    const card = await prepare(page, online);
    await card.click();
    const frame = await loadedFrame(page, online);
    await assertMasked(page);
    assert.equal(await page.evaluate(() => !!document.fullscreenElement), false);
    await send(frame, 'puretv:game-start-error');
    const child = page.locator(dialog + ' iframe');
    await page.locator(dialog + ':not([data-awaiting-game-frame])').waitFor();
    await page.locator(dialog + ' ' + toggle).click();
    await page.waitForFunction(() => !!document.fullscreenElement);
    await reveal(page);
    await page.locator(dialog + ' ' + toggle).press('Enter');
    await page.waitForFunction(() => !document.fullscreenElement);
    assert.ok(await child.isVisible());
    await send(frame, 'puretv:game-exit');
    await page.locator(dialog).waitFor({state:'detached'});
    assert.equal(await card.evaluate(el => document.activeElement === el), true);
  }, null, {gameCatalog:catalogVersion(4)});

  await check('Horizon cached packages without a first-frame signal still open and accept controllers', async page => {
    const card = await prepare(page, local);
    await card.click();
    const frame = await loadedFrame(page, local);
    assert.equal(new URL(frame.url()).searchParams.has('hostSplash'), false);
    await send(frame, 'puretv:game-ready');
    await frame.waitForFunction(() => states.some(state => state.revision === 0));
    await assertShown(page);
    assert.equal(await page.evaluate(() => window.__windowFullscreen), false);
  }, withoutAdb(), {gameCatalog:catalogVersion(3)});
}
