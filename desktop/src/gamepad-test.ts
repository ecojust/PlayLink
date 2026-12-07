import {mountSensitivity} from '../../android/app/src/main/assets/gamepad-settings.js';
import {t} from './i18n';
import {createGamepadModel, standardButtons, type TestedGamepad} from './gamepad-model';
import {GAMEPAD_KEYS, captureGamepad, deleteGamepadProfile, detectGamepadBinding, isGamepadNeutral,
  loadGamepadProfile, makeGamepadProfile, saveGamepadProfile, type GamepadBinding, type GamepadKey,
  type GamepadLike} from './physical-gamepads';
import './gamepad-test.css';

export type {TestedGamepad} from './gamepad-model';
type StartControllers = (onState:(pads:TestedGamepad[]) => void, onStatus:(text:string) => void) => () => void;

const standardAxes = ['LX', 'LY', 'RX', 'RY'];

function readGamepad(pad:Gamepad):TestedGamepad {
  const standard = pad.mapping === 'standard';
  return {
    key:String(pad.index),
    name:`#${pad.index + 1} · ${pad.id || t('手柄')}`,
    buttons:pad.buttons.map((button, index) => ({
      label:(standard && standardButtons[index]) || `B${index}`, value:button.value, pressed:button.pressed
    })),
    axes:pad.axes.map((value, index) => ({label:(standard && standardAxes[index]) || `${t('轴')} ${index}`, value}))
  };
}

export class GamepadTest {
  private dismiss?:() => void;

  open(icon:(name:string) => string, startControllers:StartControllers, focusSettings = false):void {
    if (this.dismiss) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'modal gamepad-test';
    dialog.setAttribute('aria-labelledby', 'gamepad-test-title');
    dialog.innerHTML = `<header class="modal-heading"><div class="gamepad-heading"><span class="gamepad-heading-icon" aria-hidden="true">${icon('gamepad')}</span>
      <div><h2 id="gamepad-test-title">${t('手柄测试')}</h2><p>${t('测试按键，调整手感。')}</p></div></div>
      <button type="button" class="icon-button" data-close-gamepad aria-label="${t('关闭')}">${icon('close')}</button></header>
      <div class="gamepad-test-body"><section class="gamepad-live-panel" aria-label="${t('实时输入')}">
      <div class="gamepad-panel-heading"><h3>${t('实时输入')}</h3><span class="gamepad-connection" data-gamepad-connection>${t('等待连接')}</span></div>
      <p data-gamepad-hint role="status"></p>
      <p data-wifi-status role="status" hidden></p>
      <section class="gamepad-mapping" data-gamepad-mapping hidden>
        <select data-mapping-device aria-label="${t('选择手柄')}" hidden></select>
        <p data-mapping-status role="status"></p>
        <div class="gamepad-mapping-actions">
          <button type="button" data-mapping-setup>${t('设置按键')}</button>
          <button type="button" data-mapping-begin hidden>${t('开始设置')}</button>
          <button type="button" data-mapping-cancel hidden>${t('取消')}</button>
          <button type="button" data-mapping-reset hidden>${t('清除按键设置')}</button>
        </div>
      </section></section><div data-gamepad-settings></div></div>`;
    document.body.append(dialog);
    dialog.showModal();

    const hint = dialog.querySelector<HTMLElement>('[data-gamepad-hint]')!;
    const model = createGamepadModel(t('手柄'));
    hint.before(model.scene);
    const connection = dialog.querySelector<HTMLElement>('[data-gamepad-connection]')!;
    const wifiStatus = dialog.querySelector<HTMLElement>('[data-wifi-status]')!;
    const mapping = dialog.querySelector<HTMLElement>('[data-gamepad-mapping]')!;
    const mappingStatus = dialog.querySelector<HTMLElement>('[data-mapping-status]')!;
    const selectDevice = dialog.querySelector<HTMLSelectElement>('[data-mapping-device]')!;
    const setup = dialog.querySelector<HTMLButtonElement>('[data-mapping-setup]')!;
    const begin = dialog.querySelector<HTMLButtonElement>('[data-mapping-begin]')!;
    const cancel = dialog.querySelector<HTMLButtonElement>('[data-mapping-cancel]')!;
    const reset = dialog.querySelector<HTMLButtonElement>('[data-mapping-reset]')!;
    let rawPads:Gamepad[] = [];
    let selected = '', devicesSignature = '', notice = '';
    let calibration:{device:string; neutral?:GamepadLike; bindings:Partial<Record<GamepadKey, GamepadBinding>>;
      step:number; release:boolean} | undefined;
    const identity = (pad:GamepadLike) => JSON.stringify([pad.index, pad.id, pad.buttons.length, pad.axes.length]);
    const selectedPad = () => rawPads.find(pad => identity(pad) === selected);
    const setMappingStatus = (text:string) => {
      if (mappingStatus.textContent !== text) mappingStatus.textContent = text;
    };
    function renderMapping() {
      const devices = rawPads.filter(pad => pad.mapping !== 'standard' || loadGamepadProfile(pad));
      if (calibration && !devices.some(pad => identity(pad) === calibration!.device)) {
        calibration = undefined;
        notice = t('手柄已断开，未保存本次设置。');
      }
      const signature = JSON.stringify(devices.map(identity));
      if (signature !== devicesSignature) {
        devicesSignature = signature;
        selectDevice.replaceChildren(...devices.map(pad => {
          const option = document.createElement('option');
          option.value = identity(pad);
          option.textContent = `#${pad.index + 1} · ${pad.id || t('手柄')}`;
          return option;
        }));
        if (!devices.some(pad => identity(pad) === selected)) selected = devices[0] ? identity(devices[0]) : '';
        selectDevice.value = selected;
      }
      mapping.hidden = !devices.length && !notice;
      selectDevice.hidden = devices.length < 2;
      selectDevice.disabled = !!calibration;
      const pad = selectedPad();
      const saved = pad && loadGamepadProfile(pad);
      setup.hidden = !!calibration || !pad;
      begin.hidden = !calibration || !!calibration.neutral;
      cancel.hidden = !calibration;
      reset.hidden = !!calibration || !saved;
      if (!calibration) {
        setMappingStatus(notice || (saved ? t('按键已保存，进入游戏即可使用。') : t('这个手柄需要先设置按键，才能控制游戏。')));
      } else if (!calibration.neutral) {
        setMappingStatus(t('松开所有按键，让摇杆回到原位，然后开始设置。'));
      } else if (calibration.release) {
        setMappingStatus(t('松开按键，并让摇杆回到原位。'));
      } else {
        setMappingStatus(`${t('请按下或拨动：')} ${GAMEPAD_KEYS[calibration.step]} · ${calibration.step + 1}/${GAMEPAD_KEYS.length}`);
      }
    }
    function sampleCalibration() {
      if (!calibration?.neutral) return;
      const pad = selectedPad();
      if (!pad || identity(pad) !== calibration.device) return;
      if (calibration.release) {
        if (!isGamepadNeutral(pad, calibration.neutral)) return;
        calibration.release = false;
        if (calibration.step === GAMEPAD_KEYS.length) {
          const profile = makeGamepadProfile(pad, calibration.bindings);
          notice = profile && saveGamepadProfile(pad, profile) ? t('按键已保存，进入游戏即可使用。') : t('无法保存按键设置，请重试。');
          calibration = undefined;
        }
        return;
      }
      const binding = detectGamepadBinding(calibration.neutral, pad);
      if (!binding) return;
      const duplicate = Object.values(calibration.bindings).some(previous => previous.kind === binding.kind &&
        previous.index === binding.index && (previous.kind === 'button' || binding.kind === 'button' ||
          (previous.kind === 'axis' && binding.kind === 'axis'
            ? Math.sign(previous.target - previous.neutral) === Math.sign(binding.target - binding.neutral)
            : Math.abs(previous.target - binding.target) < .2)));
      if (duplicate) {
        setMappingStatus(t('这个输入已用于其他按键，请换一个。'));
        return;
      }
      calibration.bindings[GAMEPAD_KEYS[calibration.step]] = binding;
      calibration.step++;
      calibration.release = true;
    }
    selectDevice.addEventListener('change', () => { selected = selectDevice.value; notice = ''; renderMapping(); });
    setup.addEventListener('click', () => {
      if (!selectedPad()) return;
      notice = '';
      calibration = {device:selected, bindings:{}, step:0, release:false};
      renderMapping();
      begin.focus();
    });
    begin.addEventListener('click', () => {
      const pad = selectedPad();
      if (!pad || !calibration) return;
      if (pad.buttons.some(button => button.pressed || button.value > .25)) {
        setMappingStatus(t('请先松开所有按键。'));
        return;
      }
      calibration.neutral = captureGamepad(pad);
      renderMapping();
      cancel.focus();
    });
    cancel.addEventListener('click', () => {
      calibration = undefined;
      notice = '';
      renderMapping();
      setup.focus();
    });
    reset.addEventListener('click', () => {
      const pad = selectedPad();
      if (pad) notice = deleteGamepadProfile(pad) ? '' : t('无法保存按键设置，请重试。');
      renderMapping();
      setup.focus();
    });
    let systemPads:TestedGamepad[] = [];
    let wifiPads:TestedGamepad[] = [];
    let idleHint = t('连接 USB 或蓝牙手柄，再按任意键开始测试。');
    function render() {
      const pads = [...systemPads, ...wifiPads];
      model.update(pads);
      connection.textContent = pads.length ? t('已连接') : t('等待连接');
      connection.dataset.connected = String(pads.length > 0);
      const status = pads.length ? `${t('已连接 ·')} ${pads.map(pad => pad.name).join(' · ')}` : idleHint;
      if (hint.textContent !== status) hint.textContent = status;
      const hideWifiStatus = pads.length > 0 || !wifiStatus.textContent;
      if (wifiStatus.hidden !== hideWifiStatus) wifiStatus.hidden = hideWifiStatus;
    }
    const stopControllers = startControllers(pads => {
      wifiPads = pads;
      render();
    }, text => {
      wifiStatus.textContent = text;
      render();
    });
    let frame = 0;
    let retry:number | undefined;
    function poll() {
      try {
        rawPads = Array.from(navigator.getGamepads()).filter((pad):pad is Gamepad => !!pad?.connected);
        systemPads = rawPads.map(readGamepad);
        idleHint = t('连接 USB 或蓝牙手柄，再按任意键开始测试。');
      } catch {
        rawPads = [];
        systemPads = [];
        idleHint = t('当前环境无法读取 USB 或蓝牙手柄。');
        renderMapping();
        render();
        // A transient WebView/device error must not permanently stop the tester.
        retry = window.setTimeout(poll, 500);
        return;
      }
      renderMapping();
      sampleCalibration();
      render();
      frame = requestAnimationFrame(poll);
    }
    poll();

    const dismiss = () => {
      this.dismiss = undefined;
      sensitivity.destroy();
      cancelAnimationFrame(frame);
      clearTimeout(retry);
      stopControllers();
      dialog.close();
      dialog.remove();
      document.querySelector<HTMLButtonElement>('[data-test-gamepad]')?.focus({preventScroll:true});
    };
    const sensitivity = mountSensitivity(dialog.querySelector<HTMLElement>('[data-gamepad-settings]')!, t, {
      onCancel:dismiss, isActive:() => !calibration && dialog.open && document.hasFocus() && !document.hidden
    });
    if (focusSettings) dialog.querySelector<HTMLInputElement>('[data-stick=move]')?.focus();
    dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
    dialog.querySelector('[data-close-gamepad]')!.addEventListener('click', dismiss);
    this.dismiss = dismiss;
  }

  close():void { this.dismiss?.(); }
}
