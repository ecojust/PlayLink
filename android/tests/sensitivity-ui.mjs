import assert from 'node:assert/strict';

// Actual shared dialog, standard Gamepad API samples, native keyboard and touch.
export async function checkSensitivity(page, trigger) {
  await page.evaluate(() => {
    window.settingsPad = {id:'Settings test pad', index:0, mapping:'standard', connected:true,
      axes:[0,0,0,0], buttons:Array.from({length:17}, () => ({pressed:false, value:0}))};
    Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [window.settingsPad]});
  });
  async function button(index) {
    await page.evaluate(index => { settingsPad.buttons[index] = {pressed:true, value:1}; }, index);
    await page.waitForTimeout(70);
    await page.evaluate(index => { settingsPad.buttons[index] = {pressed:false, value:0}; }, index);
    await page.waitForTimeout(70);
  }
  await page.waitForTimeout(80);
  await button(9);
  const dialog = page.locator('#stick-settings');
  await dialog.waitFor();
  assert.equal(await dialog.locator('[data-stick=move]').evaluate(el => el === document.activeElement), true);
  await button(13); // aim row
  await button(14); // decrease
  assert.equal(await dialog.locator('[data-stick=aim]').inputValue(), '0.95');
  await button(13); // reset
  await button(13); // save
  await button(0);
  await dialog.waitFor({state:'detached'});
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('playlink.stick-sensitivity.v1')).aim), .95);
  await page.locator(trigger).click();
  assert.equal(await dialog.locator('[data-stick=aim]').inputValue(), '0.95');
  await dialog.locator('[data-stick=aim]').focus();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await dialog.locator('[data-stick=aim]').inputValue(), '0.9');
  await button(1); // cancel edits
  await dialog.waitFor({state:'detached'});
  await page.locator(trigger).click();
  assert.equal(await dialog.locator('[data-stick=aim]').inputValue(), '0.95');
  await dialog.getByRole('button', {name:'恢复默认', exact:true}).click();
  assert.equal(await dialog.locator('[data-stick=aim]').inputValue(), '1');
  await dialog.getByRole('button', {name:'保存', exact:true}).click();
  await page.evaluate(() => { settingsPad.connected = false; });
}
