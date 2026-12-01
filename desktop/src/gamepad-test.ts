import {t} from './i18n';
import {createGamepadModel, standardButtons, type TestedGamepad} from './gamepad-model';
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

  open(icon:(name:string) => string, startControllers:StartControllers):void {
    if (this.dismiss) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'modal gamepad-test';
    dialog.setAttribute('aria-labelledby', 'gamepad-test-title');
    dialog.innerHTML = `<header class="modal-heading"><h2 id="gamepad-test-title">${t('手柄测试')}</h2>
      <button type="button" class="icon-button" data-close-gamepad aria-label="${t('关闭')}">${icon('close')}</button></header>
      <div class="gamepad-test-body"><p data-gamepad-hint role="status"></p>
      <p data-wifi-status role="status" hidden></p></div>`;
    document.body.append(dialog);
    dialog.showModal();

    const hint = dialog.querySelector<HTMLElement>('[data-gamepad-hint]')!;
    const model = createGamepadModel(t('手柄'));
    hint.before(model.scene);
    const wifiStatus = dialog.querySelector<HTMLElement>('[data-wifi-status]')!;
    let systemPads:TestedGamepad[] = [];
    let wifiPads:TestedGamepad[] = [];
    let idleHint = t('连接 USB 或蓝牙手柄，再按任意键开始测试。');
    function render() {
      const pads = [...systemPads, ...wifiPads];
      model.update(pads);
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
    function poll() {
      try {
        systemPads = Array.from(navigator.getGamepads()).filter((pad):pad is Gamepad => !!pad?.connected).map(readGamepad);
      } catch {
        systemPads = [];
        idleHint = t('当前环境无法读取 USB 或蓝牙手柄。');
        render();
        return;
      }
      render();
      frame = requestAnimationFrame(poll);
    }
    poll();

    const dismiss = () => {
      this.dismiss = undefined;
      cancelAnimationFrame(frame);
      stopControllers();
      dialog.close();
      dialog.remove();
      document.querySelector<HTMLButtonElement>('[data-test-gamepad]')?.focus({preventScroll:true});
    };
    dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
    dialog.querySelector('[data-close-gamepad]')!.addEventListener('click', dismiss);
    this.dismiss = dismiss;
  }

  close():void { this.dismiss?.(); }
}
