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
  await check('stick sensitivity shares the tester and saves with gamepad without interrupting live input', async page => {
    await page.locator('[data-page="games"]').click();
    await page.evaluate(() => {
      window.settingsPad = {id:'Settings test pad', index:0, mapping:'standard', connected:true,
        axes:[0,0,0,0], buttons:Array.from({length:17}, () => ({pressed:false, value:0}))};
      Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [window.settingsPad]});
    });
    async function press(index) {
      await page.evaluate(index => { window.settingsPad.buttons[index] = {pressed:true, value:1}; }, index);
      await page.waitForTimeout(70);
      await page.evaluate(index => { window.settingsPad.buttons[index] = {pressed:false, value:0}; }, index);
      await page.waitForTimeout(70);
    }
    await page.waitForTimeout(80);
    await press(9);
    const dialog = tester(page), panel = dialog.locator('[data-gamepad-settings]');
    await dialog.waitFor();
    assert.equal(await page.locator('dialog[open]').count(), 1, 'START opens the same single controller dialog');
    assert.equal(await page.locator('[data-stick-settings], #stick-settings').count(), 0, 'No separate desktop settings entry or modal');
    assert.equal(await panel.locator('[data-stick=move]').evaluate(el => el === document.activeElement), true);
    await press(13);
    await press(14);
    assert.equal(await panel.locator('[data-stick=aim]').inputValue(), '0.95');
    // The tester remains live while the sensitivity form owns focus.
    await page.evaluate(() => { window.settingsPad.axes[2] = .4; });
    await page.waitForFunction(() => document.querySelector('[data-control="R3"]').style.getPropertyValue('--stick-x') === '8%');
    await page.evaluate(() => { window.settingsPad.axes[2] = 0; });
    await press(13); // restore defaults
    await press(13); // save
    await press(0);
    assert.equal(await dialog.isVisible(), true, 'Saving leaves live input visible');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('playlink.stick-sensitivity.v1')).aim), .95);
    await panel.getByRole('status').filter({hasText:/已保存/}).waitFor();
    await press(1); // close without changing the saved value
    await dialog.waitFor({state:'detached'});
    await trigger(page).click();
    assert.equal(await panel.locator('[data-stick=aim]').inputValue(), '0.95');
    assert.equal(await dialog.locator('[data-close-gamepad]').evaluate(el => el === document.activeElement), true);
    await press(1); // B in live testing must not close the dialog
    assert.equal(await dialog.isVisible(), true);
    await panel.locator('[data-stick=aim]').focus();
    await page.keyboard.press('ArrowLeft');
    assert.equal(await panel.locator('[data-stick=aim]').inputValue(), '0.9');
    await press(1);
    await dialog.waitFor({state:'detached'});
    await trigger(page).click();
    assert.equal(await panel.locator('[data-stick=aim]').inputValue(), '0.95', 'B discards only the unsaved draft');
    await panel.getByRole('button', {name:'恢复默认', exact:true}).click();
    assert.equal(await panel.locator('[data-stick=aim]').inputValue(), '1');
    await page.keyboard.press('Escape');
    await trigger(page).click();
    assert.equal(await panel.locator('[data-stick=aim]').inputValue(), '0.95', 'Escape also discards unsaved reset');
    await panel.getByRole('button', {name:'恢复默认', exact:true}).click();
    await panel.getByRole('button', {name:'保存', exact:true}).click();
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('playlink.stick-sensitivity.v1'))), {move:1, aim:1});
    await dialog.locator('[data-close-gamepad]').click();
    await trigger(page).click();
    assert.equal(await panel.locator('[data-stick=aim]').inputValue(), '1');
  }, withoutAdb());

  await check('gamepad tester and sensitivity fit compact windows with reachable actions', async page => {
    for (const viewport of [{width:1280,height:720}, {width:960,height:540}, {width:600,height:720}]) {
      await page.setViewportSize(viewport);
      await openTester(page);
      const dialog = tester(page);
      const geometry = await dialog.evaluate(el => {
        const rect = el.getBoundingClientRect();
        const body = el.querySelector('.gamepad-test-body');
        return {left:rect.left, right:rect.right, top:rect.top, bottom:rect.bottom,
          overflowX:body.scrollWidth - body.clientWidth};
      });
      assert.ok(geometry.left >= 0 && geometry.right <= viewport.width, 'Dialog fits viewport width');
      assert.ok(geometry.top >= 0 && geometry.bottom <= viewport.height, 'Dialog fits viewport height');
      assert.ok(geometry.overflowX <= 1, 'Panel has no horizontal overflow');
      await dialog.locator('[data-gamepad-settings]').getByRole('button', {name:'保存',exact:true}).click();
      await dialog.locator('[data-close-gamepad]').click();
    }
  }, withoutAdb());

  await check('gamepad tester recovers from read failures without reopening and cancels retries on close', async page => {
    await page.evaluate(() => {
      window.padReadFails = false;
      window.polls = 0;
      window.pads = [{index:0, id:'Wireless Controller Extended Gamepad', connected:true, mapping:'standard',
        buttons:Array.from({length:17}, () => ({pressed:false, value:0})), axes:[0, 0, 0, 0]}];
      Object.defineProperty(navigator, 'getGamepads', {value:() => {
        window.polls++;
        if (window.padReadFails) throw new Error('Temporary controller read failure');
        return window.pads;
      }});
    });
    await openTester(page);
    const dialog = tester(page);
    await dialog.locator('[data-gamepad-hint]').filter({hasText:'已连接 · #1'}).waitFor();
    await page.evaluate(() => { window.pads[0].buttons[0] = {pressed:true, value:1}; });
    await expectPressed(dialog, 'A', true);
    await page.evaluate(() => { window.padReadFails = true; });
    await dialog.getByText('当前环境无法读取 USB 或蓝牙手柄。').waitFor();
    await expectPressed(dialog, 'A', false);
    await page.evaluate(() => { window.padReadFails = false; });
    await expectPressed(dialog, 'A', true);
    // A recovered read with no devices restores the ordinary connection hint.
    await page.evaluate(() => { window.pads = []; });
    await dialog.getByText('连接 USB 或蓝牙手柄，再按任意键开始测试。').waitFor();
    await page.evaluate(() => { window.padReadFails = true; });
    await dialog.getByText('当前环境无法读取 USB 或蓝牙手柄。').waitFor();
    await dialog.locator('[data-close-gamepad]').click();
    await page.locator('[data-page=connect]').click(); // Library Start shortcut has its own polling.
    const polls = await page.evaluate(() => window.polls);
    await page.waitForTimeout(650);
    assert.equal(await page.evaluate(() => window.polls), polls, 'Closing cancels the pending retry');
  }, null);

  await check('gamepad tester calibrates an unknown controller and saves only a complete released sequence', async page => {
    await page.evaluate(() => {
      window.pads = [{index:0, id:'Hello Kitty Wireless Controller', connected:true, mapping:'',
        buttons:Array.from({length:12}, () => ({pressed:false, value:0})), axes:[0, 0]}];
      Object.defineProperty(navigator, 'getGamepads', {value:() => window.pads});
    });
    await openTester(page);
    const dialog = tester(page);
    const status = dialog.locator('[data-mapping-status]');
    await status.filter({hasText:'这个手柄需要先设置按键'}).waitFor();
    assert.equal(await dialog.locator('[data-mapping-device]').isVisible(), false, 'One device needs no selector');
    const savedProfiles = () => page.evaluate(() => Object.entries(localStorage).filter(([,value]) => {
      try { return !!JSON.parse(value).bindings; } catch { return false; }
    }));
    await dialog.locator('[data-mapping-setup]').click();
    await page.evaluate(() => { window.pads[0].buttons[0] = {pressed:true, value:1}; });
    await dialog.locator('[data-mapping-begin]').click();
    // A held action cannot be accepted as the neutral starting point.
    assert.equal(await dialog.locator('[data-mapping-begin]').isVisible(), true);
    await page.evaluate(() => { window.pads[0].buttons[0] = {pressed:false, value:0}; });
    await dialog.locator('[data-mapping-begin]').click();
    const keys = ['UP', 'DOWN', 'LEFT', 'RIGHT', 'START', 'A', 'B', 'X', 'Y'];
    for (let index = 0; index < keys.length; index++) {
      await status.filter({hasText:`${keys[index]} · ${index + 1}/9`}).waitFor();
      await page.evaluate(index => { window.pads[0].buttons[index] = {pressed:true, value:1}; }, index);
      await status.filter({hasText:'松开按键，并让摇杆回到原位。'}).waitFor();
      assert.equal((await savedProfiles()).length, 0, 'Do not save an incomplete or still-held mapping');
      await page.evaluate(index => { window.pads[0].buttons[index] = {pressed:false, value:0}; }, index);
    }
    await status.filter({hasText:'按键已保存，进入游戏即可使用。'}).waitFor();
    assert.equal((await savedProfiles()).length, 1);
    const latestPhysical = () => window.__gameCommands.filter(call => call.command === 'update_system_gamepads').at(-1);
    await page.waitForFunction(() => window.__gameCommands.some(call => call.command === 'update_system_gamepads' &&
      call.pads[0]?.id === 'Hello Kitty Wireless Controller' && call.pads[0].buttons[0] === 0));
    // Raw button 5 was learned as A; the client forwards the standard A slot through its host bridge.
    await page.evaluate(() => { window.pads[0].buttons[5] = {pressed:true, value:1}; });
    await page.waitForFunction(() => window.__gameCommands.filter(call => call.command === 'update_system_gamepads').at(-1)?.pads[0]?.buttons[0] === 1);
    await page.evaluate(() => window.__emitMcp('tauri://blur', null));
    await page.waitForFunction(() => window.__gameCommands.filter(call => call.command === 'update_system_gamepads').at(-1)?.pads.length === 0);
    await page.evaluate(() => window.__emitMcp('tauri://focus', null));
    await page.waitForFunction(() => window.__gameCommands.filter(call => call.command === 'update_system_gamepads').at(-1)?.pads[0]?.buttons[0] === 0);
    await page.evaluate(() => { window.pads[0].buttons[5] = {pressed:false, value:0}; });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.evaluate(() => { window.pads[0].buttons[5] = {pressed:true, value:1}; });
    await page.waitForFunction(() => window.__gameCommands.filter(call => call.command === 'update_system_gamepads').at(-1)?.pads[0]?.buttons[0] === 1);
    await dialog.locator('[data-close-gamepad]').click();
    await page.waitForFunction(() => window.__gameCommands.some(call => call.command === 'stop_game_controllers' && call.session === '1'));
    assert.deepEqual((await page.evaluate(latestPhysical)).pads, [], 'Closing the tester releases a held button');
    await page.evaluate(() => { window.pads[0].buttons[5] = {pressed:false, value:0}; });
    // Reopening preserves the completed mapping.
    await trigger(page).click();
    await status.filter({hasText:'按键已保存，进入游戏即可使用。'}).waitFor();
    await dialog.locator('[data-mapping-reset]').click();
    await status.filter({hasText:'这个手柄需要先设置按键'}).waitFor();
    assert.equal((await savedProfiles()).length, 0);
  }, withoutAdb());

  await check('gamepad tester cancels partial calibration when a selected controller disconnects', async page => {
    await page.evaluate(() => {
      const pad = (index,id) => ({index,id,connected:true,mapping:'',
        buttons:Array.from({length:10}, () => ({pressed:false,value:0})),axes:[0,0]});
      window.pads = [pad(0,'First controller'), pad(1,'Second controller')];
      Object.defineProperty(navigator, 'getGamepads', {value:() => window.pads});
    });
    await openTester(page);
    const dialog = tester(page), select = dialog.locator('[data-mapping-device]');
    await select.waitFor();
    await select.selectOption({label:'#2 · Second controller'});
    await dialog.locator('[data-mapping-setup]').click();
    await dialog.locator('[data-mapping-begin]').click();
    assert.equal(await select.isDisabled(), true);
    await page.evaluate(() => { window.pads[0].buttons[0] = {pressed:true,value:1}; });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await dialog.locator('[data-mapping-status]').filter({hasText:'UP · 1/9'}).waitFor();
    await page.evaluate(() => { window.pads[1] = null; });
    await dialog.locator('[data-mapping-status]').filter({hasText:'手柄已断开，未保存本次设置。'}).waitFor();
    assert.equal(await dialog.locator('[data-mapping-cancel]').isVisible(), false);
    // The remaining controller can start over; cancel never creates a partial profile.
    await page.evaluate(() => { window.pads[0].buttons[0] = {pressed:false,value:0}; });
    await dialog.locator('[data-mapping-setup]').click();
    await dialog.locator('[data-mapping-begin]').click();
    await dialog.locator('[data-mapping-cancel]').click();
    await dialog.locator('[data-mapping-status]').filter({hasText:'这个手柄需要先设置按键'}).waitFor();
    assert.equal(await page.evaluate(() => Object.values(localStorage).some(value => {
      try { return !!JSON.parse(value).bindings; } catch { return false; }
    })), false);
  }, null);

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
    await dialog.locator('.gamepad-live-panel > .gamepad-scene').waitFor();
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
    assert.equal(await dialog.locator('[data-close-gamepad]').count(), 1);
    assert.equal(await dialog.locator('[data-gamepad-settings] input[type=range]').count(), 2);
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
    assert.equal(await dialog.locator('.gamepad-live-panel > .gamepad-scene').count(), 1);

    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    await page.waitForFunction(() => document.activeElement?.matches('[data-test-gamepad]'));
    await page.locator('[data-page=connect]').click();
    const stoppedAt = await page.evaluate(() => window.polls);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await page.evaluate(() => window.polls), stoppedAt);

    await page.evaluate(() => {
      window.pads[1] = {index:1, id:'Arcade stick', connected:true, mapping:'',
        buttons:[{value:1, pressed:true, touched:true}], axes:[]};
    });
    await page.locator('[data-page=games]').click();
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
