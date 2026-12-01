// Saltline polls the standard Gamepad API. Present the PlayLink controller at that boundary.
(() => {
  'use strict';
  let lastSource = null;
  let previous = [];
  let previousMenu = '';
  let blocked = new Set();
  let reset = false;
  let reconnecting = false;
  let axesBlocked = false;
  let suspended = false;

  function pause() {
    window.__G?.game?.pause?.();
  }
  const host = window.createSaltlineHost({
    onSuspend() {
      reset = true;
      if (lastSource) pause();
    }
  });
  window.addEventListener('blur', () => { suspended = true; });
  window.addEventListener('focus', () => { suspended = false; });

  const nativeGamepads = navigator.getGamepads?.bind(navigator);
  function standardPad() {
    let pads;
    try { pads = nativeGamepads?.(); } catch { return null; }
    return Array.from(pads || []).find(pad => pad?.connected && pad.mapping === 'standard');
  }

  function read(frame) {
    const keys = frame.buttons;
    if (frame.connected || Object.values(keys).some(Boolean)) {
      const x = Number(keys.RIGHT) - Number(keys.LEFT);
      const y = Number(keys.DOWN) - Number(keys.UP);
      // Use the four directions both as a movement stick and as a look stick with B.
      return {
        source: frame.source || 'remote',
        axes: keys.B ? [0, 0, x * 0.8, y * 0.8] : [x, y, 0, 0],
        buttons: [keys.X && !keys.B, keys.B && keys.X, keys.B && keys.Y, !keys.B && keys.Y,
          false, false, keys.B, keys.A, false, keys.START],
        menu: [keys.A, keys.B, keys.START, keys.UP, keys.DOWN, keys.LEFT, keys.RIGHT]
      };
    }
    const pad = standardPad();
    if (!pad) return null;
    const buttons = Array.from(pad.buttons, b => b.pressed || b.value > 0.4);
    // The game binds both buttons to one melee action and reads them in order.
    buttons[5] = buttons[11] = !!(buttons[5] || buttons[11]);
    const [x, y] = pad.axes;
    return {
      source: 'gamepad:' + pad.index + ':' + pad.id,
      axes: pad.axes,
      buttons,
      menu: [buttons[0], buttons[1], buttons[9], buttons[12] || y < -0.55,
        buttons[13] || y > 0.55, buttons[14] || x < -0.55, buttons[15] || x > 0.55]
    };
  }

  function navigate(root, rising) {
    const items = Array.from(root.querySelectorAll('button:not(:disabled), input:not(:disabled)'))
      .filter(item => item.offsetWidth && item.offsetHeight);
    if (!items.length) return;
    const index = items.indexOf(document.activeElement);
    const active = items[Math.max(0, index)];
    const [confirm, back, start, up, down, left, right] = rising;
    if (back || start && root.classList.contains('panel')) {
      root.querySelector('[data-act="close-panel"], [data-act="resume"]')?.click();
    } else if (start) {
      (root.querySelector('.btn.primary') || active).click();
    } else if (confirm) {
      active.click();
    } else if ((left || right) && active.type === 'range') {
      if (left) active.stepDown(); else active.stepUp();
      active.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (up || down || left || right) {
      const target = index < 0 ? 0 : (index + (down || right ? 1 : -1) + items.length) % items.length;
      items[target].focus();
    }
  }

  function sample() {
    const frame = host.poll();
    const game = window.__G?.game;
    host.setPlaying(game?.state === 'playing' || game?.state === 'intro');
    const pad = read(frame);
    const source = pad?.source || '';
    const lost = lastSource && source !== lastSource && lastSource !== 'remote';
    if (lost) {
      pause();
      reconnecting = true;
    }
    const quarantine = reset || reconnecting || document.hidden || suspended || frame.cancelled;
    const released = lastSource && !pad;
    lastSource = source;
    reset = false;
    if (!pad) {
      previous = [];
      blocked.clear();
      previousMenu = '';
      // Release the game's pad actions even for momentary TV remote buttons.
      return released ? { axes: [0, 0, 0, 0], buttons: [] } : null;
    }

    reconnecting = false;
    if (!pad.axes.some(axis => Math.abs(axis) > 0.16)) axesBlocked = false;
    else if (quarantine) axesBlocked = true;
    const menu = document.querySelector('.menu');
    const screen = menu?.dataset.screen;
    const inMenu = screen && screen !== 'none';
    const panel = inMenu && menu.querySelector('.panel:not([hidden])');
    const menuId = panel ? 'panel' : inMenu ? screen : '';
    // A held UI action must be released before it becomes a game action.
    if (quarantine || previousMenu && !menuId) {
      pad.buttons.forEach((held, i) => { if (held) blocked.add(i); });
    }
    previousMenu = menuId;
    const rising = pad.menu.map((held, i) => held && !previous[i] && !quarantine);
    previous = pad.menu;
    if (inMenu && rising.some(Boolean)) {
      navigate(panel || menu.querySelector('[data-s="' + screen + '"]'), rising);
    }
    const buttons = pad.buttons.map((held, i) => {
      if (!held) blocked.delete(i);
      return held && !blocked.has(i) && !inMenu && !quarantine;
    });
    return { axes: inMenu || quarantine || axesBlocked ? [0, 0, 0, 0] : pad.axes, buttons };
  }

  Object.defineProperty(navigator, 'getGamepads', {
    configurable: true,
    value() {
      const pad = sample();
      if (!pad) return [];
      return [{
        connected: true,
        mapping: 'standard',
        axes: pad.axes,
        buttons: pad.buttons.map(pressed => ({ pressed, value: Number(pressed) }))
      }];
    }
  });
})();
