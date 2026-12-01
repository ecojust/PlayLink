import {t} from './i18n';
import {createGamepadModel, standardButtons} from './gamepad-model';
import './gamepad-test.css';

type Reading = {label:string; value:number};
export type TestedGamepad = {
  key:string;
  name:string;
  buttons:(Reading & {pressed:boolean})[];
  axes:Reading[];
};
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

function addReadings(section:HTMLElement, title:string, controls:Reading[], className:string) {
  if (!controls.length) return [];
  const heading = document.createElement('h4');
  heading.textContent = title;
  const list = document.createElement('dl');
  section.append(heading, list);
  return controls.map(control => {
    const tile = document.createElement('div');
    tile.className = className;
    const label = document.createElement('dt');
    const value = document.createElement('dd');
    label.textContent = control.label;
    tile.append(label, value);
    list.append(tile);
    return {tile, value};
  });
}

// Keep the device and control elements stable while their readings change.
function gamepadList(container:HTMLElement) {
  const views = new Map<string, ReturnType<typeof createView>>();
  function createView(pad:TestedGamepad, layout:string) {
    const section = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = pad.name;
    const model = createGamepadModel(pad.buttons.map(button => button.label));
    section.append(heading, model.scene);
    container.append(section);
    return {
      section, layout, model,
      buttons:addReadings(section, t('按键'), pad.buttons, 'gamepad-button'),
      axes:addReadings(section, t('摇杆轴'), pad.axes, 'gamepad-axis')
    };
  }
  return (pads:TestedGamepad[]) => {
    for (const [key, view] of views) {
      if (!pads.some(pad => pad.key === key)) {
        view.section.remove();
        views.delete(key);
      }
    }
    for (const pad of pads) {
      const layout = JSON.stringify([pad.name, pad.buttons.map(b => b.label), pad.axes.map(a => a.label)]);
      let view = views.get(pad.key);
      if (!view || layout !== view.layout) {
        view?.section.remove();
        view = createView(pad, layout);
        views.set(pad.key, view);
      }
      pad.buttons.forEach((button, index) => {
        const {tile, value} = view.buttons[index];
        const pressed = String(button.pressed);
        view.model.press(index, pressed);
        if (tile.dataset.pressed !== pressed) tile.dataset.pressed = pressed;
        const text = Math.round(button.value * 100) + '%';
        if (value.textContent !== text) value.textContent = text;
      });
      pad.axes.forEach((axis, index) => {
        const {value} = view.axes[index];
        view.model.move(axis.label, axis.value);
        const text = axis.value.toFixed(2);
        if (value.textContent !== text) value.textContent = text;
      });
    }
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
      <div class="gamepad-test-body"><p data-gamepad-hint role="status"></p><div data-system-pads></div>
      <p data-wifi-status role="status" hidden></p><div data-wifi-pads></div></div>`;
    document.body.append(dialog);
    dialog.showModal();

    const hint = dialog.querySelector<HTMLElement>('[data-gamepad-hint]')!;
    hint.after(createGamepadModel().scene);
    const wifiStatus = dialog.querySelector<HTMLElement>('[data-wifi-status]')!;
    const showSystem = gamepadList(dialog.querySelector('[data-system-pads]')!);
    const showWifi = gamepadList(dialog.querySelector('[data-wifi-pads]')!);
    const stopControllers = startControllers(showWifi, text => {
      if (wifiStatus.textContent !== text) {
        wifiStatus.textContent = text;
        wifiStatus.hidden = !text;
      }
    });
    hint.textContent = t('连接 USB 或蓝牙手柄，再按任意键开始测试。');
    let frame = 0;
    function poll() {
      let pads:TestedGamepad[];
      try {
        pads = Array.from(navigator.getGamepads()).filter((pad):pad is Gamepad => !!pad?.connected).map(readGamepad);
      } catch {
        showSystem([]);
        hint.textContent = t('当前环境无法读取 USB 或蓝牙手柄。');
        hint.hidden = false;
        return;
      }
      if (hint.hidden !== (pads.length > 0)) hint.hidden = pads.length > 0;
      showSystem(pads);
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
