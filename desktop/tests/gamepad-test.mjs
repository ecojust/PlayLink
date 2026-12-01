import assert from 'node:assert/strict';

const trigger = page => page.locator('.page-header [data-test-gamepad]');
const tester = page => page.getByRole('dialog', {name:'手柄测试'});

async function openTester(page) {
  await page.locator('[data-page="games"]').click();
  await trigger(page).click();
  await tester(page).waitFor();
  assert.ok(await tester(page).evaluate(element => element.matches(':modal')));
}

async function expectPressed(dialog, label, pressed) {
  const model = dialog.locator('.gamepad-model');
  await model.getByText(label, {exact:true}).and(model.locator(`[data-pressed="${pressed}"]`)).waitFor();
}

export async function checkGamepadTest(check, withoutAdb) {
  await check('gamepad tester follows live buttons, axes and disconnection on the games page', async page => {
    await page.evaluate(() => {
      window.pads = [null, null];
      window.polls = 0;
      Object.defineProperty(navigator, 'getGamepads', {value:() => { window.polls++; return window.pads; }});
    });
    await openTester(page);
    assert.equal(await trigger(page).locator('svg').count(), 1);
    const dialog = tester(page);
    const hint = dialog.getByText('连接 USB 或蓝牙手柄，再按任意键开始测试。');
    await hint.waitFor();
    await dialog.locator('.gamepad-test-body > .gamepad-scene').waitFor();
    await page.evaluate(() => {
      window.pads[1] = {
        index:1, id:'USB Dual Stick', connected:true, mapping:'standard',
        buttons:Array.from({length:17}, () => ({pressed:false, touched:false, value:0})),
        axes:[0, 0, 0, 0],
      };
    });
    await dialog.getByRole('status').filter({hasText:'已连接 · #2 · USB Dual Stick'}).waitFor();
    await expectPressed(dialog, 'A', false);
    await page.evaluate(() => {
      const pad = window.pads[1];
      pad.buttons[0] = {pressed:true, touched:true, value:1};
      pad.buttons[1] = {pressed:true, touched:true, value:1};
      pad.buttons[6] = {pressed:true, touched:true, value:0.75};
      pad.axes[0] = -0.5;
    });
    await expectPressed(dialog, 'A', true);
    await expectPressed(dialog, 'B', true);
    await expectPressed(dialog, 'LT', true);
    assert.equal(await dialog.locator('[data-control="L3"]').evaluate(el => el.style.getPropertyValue('--stick-x')), '-10%');
    assert.equal(await dialog.locator('.gamepad-scene:visible').count(), 1);
    assert.equal(await dialog.locator('dl, .gamepad-button, .gamepad-axis').count(), 0);
    assert.equal(await dialog.getByRole('button').count(), 1);
    await page.evaluate(() => { window.pads[1].buttons[0] = {pressed:false, touched:false, value:0}; });
    await expectPressed(dialog, 'A', false);
    await expectPressed(dialog, 'B', true);
    // A second device updates the same model while the first holds B.
    await page.evaluate(() => {
      window.pads[0] = {index:0, id:'Bluetooth', connected:true, mapping:'standard',
        buttons:[{pressed:true, value:1}], axes:[]};
    });
    await expectPressed(dialog, 'A', true);
    await expectPressed(dialog, 'B', true);
    await dialog.getByRole('status').filter({hasText:/Bluetooth.*USB Dual Stick/}).waitFor();
    assert.equal(await dialog.locator('.gamepad-scene').count(), 1);
    await page.evaluate(() => { window.pads = [null, null]; });
    await dialog.getByRole('status').filter({hasText:'已连接 · #2 · USB Dual Stick'}).waitFor({state:'detached'});
    assert.equal(await dialog.locator('.gamepad-button').count(), 0);
    await hint.waitFor();
    await expectPressed(dialog, 'A', false);
    await expectPressed(dialog, 'B', false);
    assert.equal(await dialog.locator('[data-control="L3"]').evaluate(el => el.style.getPropertyValue('--stick-x')), '0%');
    assert.equal(await dialog.locator('.gamepad-test-body > .gamepad-scene').count(), 1);

    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    await page.waitForFunction(() => document.activeElement?.matches('[data-test-gamepad]'));
    const stoppedAt = await page.evaluate(() => window.polls);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await page.evaluate(() => window.polls), stoppedAt);

    await page.evaluate(() => {
      window.pads[1] = {index:1, id:'Arcade stick', connected:true, mapping:'',
        buttons:[{value:1, pressed:true, touched:true}], axes:[]};
    });
    await trigger(page).press('Enter');
    await dialog.waitFor();
    await page.waitForFunction(previous => window.polls > previous, stoppedAt);
    await dialog.getByRole('status').filter({hasText:'已连接 · #2 · Arcade stick'}).waitFor();
    await expectPressed(dialog, 'B0', true);
    assert.equal(await dialog.locator('.gamepad-button').count(), 0);
    await dialog.locator('[data-close-gamepad]').click();
    await dialog.waitFor({state:'hidden'});
    assert.ok(await trigger(page).evaluate(element => element === document.activeElement));
  }, null);

  await check('gamepad tester shows Wi-Fi input without the browser Gamepad API and releases its session', async page => {
    await page.evaluate(() => { Object.defineProperty(navigator, 'getGamepads', {value:undefined}); });
    await openTester(page);
    const dialog = tester(page);
    await dialog.getByText('当前环境无法读取 USB 或蓝牙手柄。').waitFor();
    await page.waitForFunction(() => window.__gameCommands.some(call => call.command === 'game_controller_state'));
    const emit = (session, revision, pressed) => page.evaluate(({session,revision,pressed}) => {
      window.__emitMcp('game-controller-state', {session, revision, connections:1, players:[
        {id:1, controllerId:'living-room', connected:true, buttons:{A:pressed, B:false, UP:pressed, START:pressed}},
      ]});
    }, {session,revision,pressed});
    await emit('1', 1, true);
    await dialog.getByRole('status').filter({hasText:'已连接 · Wi-Fi · P1 · living-room'}).waitFor();
    await expectPressed(dialog, 'A', true);
    await dialog.locator('[data-control="↑"][data-pressed="true"]').waitFor();
    await dialog.locator('[data-control="Start"][data-pressed="true"]').waitFor();
    await emit('1', 2, false);
    await expectPressed(dialog, 'A', false);
    await dialog.locator('[data-close-gamepad]').click();
    await page.waitForFunction(() => window.__gameCommands.some(call => call.command === 'stop_game_controllers' && call.session === '1'));
    await trigger(page).click();
    await page.waitForFunction(() => window.__gameCommands.some(call => call.command === 'game_controller_state' && call.session === '2'));
    await emit('1', 3, true);
    await expectPressed(dialog, 'A', false);
    await emit('2', 1, true);
    await expectPressed(dialog, 'A', true);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__gameCommands.some(call => call.command === 'stop_game_controllers' && call.session === '2'));
  }, withoutAdb());
}
