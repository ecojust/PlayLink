import {chromium} from '../../desktop/node_modules/playwright/index.mjs';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {resolve, sep} from 'node:path';
import {installNativeFixture, gameOrigin} from './native-fixture.mjs';
const assets = new URL('../app/src/main/assets/', import.meta.url);
const bundledCatalog = JSON.parse(await readFile(new URL('catalog.json', assets), 'utf8'));
const expectedGames = bundledCatalog.games.length;
const receiptPath = process.env.PLAYLINK_OFFLINE_RECEIPT;
if (!receiptPath) throw new Error('Set PLAYLINK_OFFLINE_RECEIPT to the native downloader receipt mapping game IDs to prepared directories.');
const prepared = JSON.parse(await readFile(receiptPath, 'utf8'));
for (const id of ['tetris', 'neon-rush']) assert.equal(typeof prepared[id], 'string', `Missing native download directory for ${id}`);
const output = process.env.MOBILE_QA_OUTPUT || '/workspace/scratch/mobile-qa';
await mkdir(output, {recursive:true});
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
const context = await browser.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true});
const page = await context.newPage();
const errors=[],checks=[],remoteRequests=[],missingFiles=[],blockedLibraryCovers=[];
page.on('pageerror',e=>errors.push(e.message));
const check=(name)=>checks.push(name);
try {
  await installNativeFixture(page, bundledCatalog, ['tetris', 'neon-rush']);
  // No remote service may supply game code/assets during this run. The files
  // below are the output of the actual native downloader, prepared beforehand.
  await page.route('**/*', async route => {
    const request = route.request();
    if (request.frame() === page.mainFrame() && request.resourceType() === 'image' && /^https:\/\/ecojust\.github\.io\/PlayLink\/games\/[^/]+\/thumb\.png$/.test(request.url())) blockedLibraryCovers.push(request.url());
    else remoteRequests.push(request.url());
    await route.abort('internetdisconnected');
  });
  await page.route(`${gameOrigin}/**`, async route => {
    const url = new URL(route.request().url());
    const [, id, ...parts] = decodeURIComponent(url.pathname).split('/');
    const root = prepared[id] && resolve(prepared[id]);
    const file = root && resolve(root, ...parts);
    if (!root || !file.startsWith(root + sep)) {
      missingFiles.push(url.pathname);
      await route.fulfill({status:404, body:''});
      return;
    }
    const mime = file.endsWith('.js') || file.endsWith('.mjs') ? 'application/javascript'
      : file.endsWith('.html') ? 'text/html' : file.endsWith('.css') ? 'text/css'
      : file.endsWith('.json') ? 'application/json' : file.endsWith('.png') ? 'image/png'
      : file.endsWith('.svg') ? 'image/svg+xml' : file.endsWith('.wasm') ? 'application/wasm'
      : file.endsWith('.jpg') || file.endsWith('.jpeg') ? 'image/jpeg'
      : file.endsWith('.webp') ? 'image/webp' : file.endsWith('.mp3') ? 'audio/mpeg'
      : file.endsWith('.ogg') ? 'audio/ogg' : 'application/octet-stream';
    try {
      await route.fulfill({status:200, contentType:mime, body:await readFile(file)});
    } catch {
      missingFiles.push(url.pathname);
      await route.fulfill({status:404, body:''});
    }
  });
  // Mirror the Android shell origin and response policy. This remains a Chromium
  // test, not an Android WebView or physical-device acceptance test.
  await page.route('https://localhost/**', async route => {
    const name = new URL(route.request().url()).pathname.slice(1);
    if (!['index.html', 'app.js', 'controls.js', 'styles.css', 'catalog.json', 'gamepad-settings.js', 'gamepad-settings.css'].includes(name)) {
      await route.fulfill({status:404, body:''});
      return;
    }
    await route.fulfill({status:200, headers:{
      'Content-Type':name.endsWith('.js') ? 'application/javascript' : name.endsWith('.css') ? 'text/css' : name.endsWith('.json') ? 'application/json' : 'text/html',
      'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https://games.playlink.local data:; frame-src https://games.playlink.local; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      'Permissions-Policy':'fullscreen=(), camera=(), microphone=(), geolocation=()',
      'X-Content-Type-Options':'nosniff'
    }, body:await readFile(new URL(name, assets))});
  });
  await page.goto('https://localhost/index.html');
  await page.waitForFunction(count=>document.querySelectorAll('.game-card').length===count, expectedGames);
  check(`bundled ${expectedGames}-game catalog works without remote network access`);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.screenshot({path:output+'/library-phone.png',fullPage:false});
  await page.locator('#search').fill('no-such-game-123');
  assert.equal(await page.locator('#no-results').isVisible(),true);check('search empty state');
  await page.locator('#search').fill('Tetris');
  assert.equal(await page.locator('.game-card').count(),1);check('English-name search');
  await page.setViewportSize({width:915,height:412});
  await page.locator('.game-card').click();
  await page.waitForFunction(()=>document.querySelector('#loading').hidden && document.querySelector('#game-error').hidden,{},{timeout:45000});
  const frame=page.frames().find(f=>f.url().includes('/tetris/tv.html'));
  assert.ok(frame);
  await frame.waitForFunction(()=>window.PureGameHost && JSON.parse(PureGameHost.snapshot()).connections===1);
  check('native-downloaded Tetris starts offline and connects the phone controller');
  const button=page.locator('[data-key="A"]');
  const rect=await button.boundingBox();
  await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
  await page.mouse.down();
  await frame.waitForFunction(()=>JSON.parse(PureGameHost.snapshot()).players.some(p=>p.buttons.A));
  await page.mouse.up();
  await frame.waitForFunction(()=>JSON.parse(PureGameHost.snapshot()).players.every(p=>!p.buttons.A));
  check('A press/release reaches actual game bridge with iframe focus');
  await page.locator('[data-key="START"]').tap();
  await page.screenshot({path:output+'/tetris-phone.png'});
  await page.mouse.down();
  await page.evaluate(()=>PlayLinkMobile.pause());
  await page.mouse.up();
  await page.evaluate(()=>PlayLinkMobile.resume());
  await frame.waitForFunction(()=>JSON.parse(PureGameHost.snapshot()).players.every(p=>!Object.values(p.buttons).some(Boolean)));
  check('pause/resume clears held input');
  await page.locator('#toggle-controls').click();
  await frame.waitForFunction(()=>JSON.parse(PureGameHost.snapshot()).connections===0);
  check('hide touch controls frees physical-controller seat');
  await page.locator('#exit-game').click();
  assert.equal(await page.locator('iframe').count(),0);check('exit tears down game');
  await page.locator('#search').fill('霓虹飞车');
  await page.locator('.game-card').click();
  await page.waitForFunction(()=>document.querySelector('#loading').hidden && document.querySelector('#game-error').hidden,{},{timeout:45000});
  const racing=page.frames().find(f=>f.url().includes('/neon-rush/tv.html'));
  await racing.waitForFunction(()=>window.PureGameHost && JSON.parse(PureGameHost.snapshot()).connections===1);
  await page.locator('[data-key="START"]').tap();
  await racing.locator('#overlay').waitFor({state:'hidden'});
  await page.screenshot({path:output+'/neon-rush-phone.png'});
  check('native-downloaded Neon Rush starts a race offline through the touch controller');
  assert.equal(await page.evaluate(()=>PlayLinkMobile.back()),true);
  assert.equal(await page.evaluate(()=>PlayLinkMobile.back()),false);
  check('Android back callback consumes game exit only');
  assert.deepEqual(errors,[]);
  assert.deepEqual(missingFiles,[]);
  assert.deepEqual(remoteRequests,[]);
  check('all game resources are served from verified native downloads without fetching remote game resources');
  await writeFile(output+'/browser-report.json',JSON.stringify({checks,errors,missingFiles,remoteRequests,blockedLibraryCovers,nativeDownloadReceipt:receiptPath,physicalPhoneTested:false},null,2)+'\n');
  console.log(JSON.stringify({checks,errors},null,2));
} finally {await browser.close();}
