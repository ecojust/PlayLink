import { createController } from './standard-gamepad.js';

const byId = id => document.getElementById(id);
// The TV HUD stays at native resolution. Limit the WebGL surfaces at startup
// so a 4K panel does not allocate full-size color, depth and bloom targets.
const tv = document.documentElement.hasAttribute('data-tv-game');
export const pixelBudget = mobile => tv ? 1280 * 720 : mobile ? 1700000 : 3300000;
export function initialQuality(value) {
  if (value === 'low') return .4;
  const quality = parseFloat(value);
  return Number.isFinite(quality) ? quality : tv ? .65 : 1;
}

const pauseScreen = byId('ride-pause');
const resume = byId('ride-resume');
let state = 'title';
let activePad = [];
const playing = () => ['ride', 'realm', 'dive'].includes(state);

function pause() {
  if (!playing() || !pauseScreen.hidden) return;
  pauseScreen.hidden = false;
  resume.focus();
}

function unpause() {
  pauseScreen.hidden = true;
  resume.blur();
}

const controller = createController({ onCancel: pause, onSuspend: pause });
resume.addEventListener('click', unpause);
addEventListener('keydown', event => {
  if (event.code === 'KeyP' && !event.repeat && playing()) {
    event.preventDefault();
    if (pauseScreen.hidden) pause();
    else unpause();
  } else if (!pauseScreen.hidden) {
    if ((event.code === 'Enter' || event.code === 'Space') && !event.repeat) unpause();
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}, true);

function menu() {
  if (!pauseScreen.hidden) return [resume];
  if (!byId('board').classList.contains('hidden')) {
    return ['board-back', 'board-again'].map(byId).filter(button => button.offsetWidth);
  }
  if (state === 'title') return ['enter', 'open-board'].map(byId);
  if (byId('finish').classList.contains('on')) return ['finish-yes', 'finish-no'].map(byId);
  const portal = byId('portal').classList;
  if (portal.contains('card')) return ['p-play', 'p-back'].map(byId);
  if (portal.contains('result')) return ['p-again', 'p-done'].map(byId);
  return [];
}

// Feed the original game's pad reader. Keep camera, analog steering and the
// shoulder controls of a local USB/Bluetooth pad alongside the nine-key room.
function ridingPad(frame) {
  let physical;
  if (frame.transport === 'gamepad') {
    physical = Array.from(navigator.getGamepads()).find(pad => pad?.connected && pad.mapping === 'standard');
  }
  const b = frame.buttons;
  const values = physical ? Array.from(physical.buttons, button => button.value) : Array(16).fill(0);
  for (const [index, key] of ['A', 'B', 'X', 'Y'].entries()) values[index] = Number(b[key]);
  values[9] = 0; // START is handled by the menus and pause dialog.
  values[6] = Math.max(values[6] || 0, Number(b.DOWN));
  values[7] = Math.max(values[7] || 0, Number(b.UP));
  values[14] = Number(b.LEFT && !(physical?.axes[0] < -.4)) || Number(physical?.buttons[14]?.pressed || false);
  values[15] = Number(b.RIGHT && !(physical?.axes[0] > .4)) || Number(physical?.buttons[15]?.pressed || false);
  return { index: 0, connected: true, axes: physical?.axes || [0, 0, 0, 0],
    buttons: values.map(value => ({ value, pressed: value > .35 })) };
}

export function rideGamepads() {
  return activePad;
}

export function sampleInput(nextState, enterRide) {
  state = nextState;
  const frame = controller.poll();
  const p = frame.pressed;
  const choices = menu();
  activePad = [];
  if (choices.length) {
    const current = choices.indexOf(document.activeElement);
    if (p.UP || p.LEFT || p.DOWN || p.RIGHT) {
      const delta = p.UP || p.LEFT ? -1 : 1;
      choices[((Math.max(0, current) + delta + choices.length) % choices.length)].focus();
    } else if (p.A || p.START) {
      const choice = choices[Math.max(0, current)];
      if (choice.id === 'enter') enterRide();
      else choice.click();
    } else if (p.B && choices.includes(byId('board-back'))) {
      byId('board-back').click();
    }
  } else if (p.START) {
    pause();
  } else {
    activePad = [ridingPad(frame)];
  }
  controller.setPlaying(playing() && pauseScreen.hidden);
  return !pauseScreen.hidden;
}
