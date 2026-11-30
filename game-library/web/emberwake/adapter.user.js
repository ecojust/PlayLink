// ==UserScript==
// @name         Emberwake · pureTV controller
// @namespace    https://github.com/ecojust/pureTV
// @version      1.0.0
// @description  Operate Emberwake's original buttons, keyboard and mouse with a controller.
// @match        https://dylanslife.com/games/emberwake/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';

  const directions = { UP: 'ArrowUp', DOWN: 'ArrowDown', LEFT: 'ArrowLeft', RIGHT: 'ArrowRight' };
  const padButtons = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'SELECT', 'START', 'LS', 'RS',
    'UP', 'DOWN', 'LEFT', 'RIGHT'];
  const shortcuts = { B: 'KeyB', X: 'KeyC', LB: 'KeyQ', RB: 'KeyE', LT: 'KeyV', RT: 'KeyR',
    LS: 'KeyG', RS: 'KeyX', SELECT: 'KeyN' };
  let last = new Set(), blocked = new Set(), source = '', seenSource = false;
  let mode = null, selection = null, pointerMode = false, cursor = null, pointerTarget = null;
  let x = innerWidth / 2, y = innerHeight / 2, yPressedAt = null, repeatAt = 0, lastTime = 0;
  let requireNeutral = false, blurred = false;
  const held = new Set();
  const physicalKeys = new Set();

  function sample() {
    const room = window.PureTVGameRoom?.poll();
    const down = new Set(Object.keys(room?.buttons || {}).filter(name => room.buttons[name]));
    if (room?.connected || room?.cancelled) {
      return { down, source: room.source || (room.connected ? 'room' : ''), cancelled: room.cancelled };
    }
    let pad;
    try {
      pad = Array.from(navigator.getGamepads?.() || []).find(p => p?.connected && p.mapping === 'standard');
    } catch {
      // Some embedded browsers only allow controllers through the native room.
    }
    if (pad) {
      padButtons.forEach((name, i) => { if (pad.buttons[i]?.pressed) down.add(name); });
      if (pad.axes[0] < -0.4) down.add('LEFT');
      if (pad.axes[0] > 0.4) down.add('RIGHT');
      if (pad.axes[1] < -0.4) down.add('UP');
      if (pad.axes[1] > 0.4) down.add('DOWN');
    }
    return { down, source: pad ? 'pad:' + pad.index + ':' + pad.id : '' };
  }

  // Only synthesize input for changes owned by this adapter. Real keyboard,
  // mouse, and chat events continue through the original game's listeners.
  function key(code, pressed) {
    if (physicalKeys.has(code)) return;
    const key = code === 'Space' ? ' ' : code.startsWith('Key') ? code.slice(3).toLowerCase() : code;
    document.body.dispatchEvent(new KeyboardEvent(pressed ? 'keydown' : 'keyup',
      { key, code, bubbles: true, cancelable: true }));
  }

  function tap(code) { key(code, true); key(code, false); }

  function setHeld(wanted) {
    for (const code of held) {
      if (!wanted.has(code)) { key(code, false); held.delete(code); }
    }
    for (const code of wanted) {
      if (!held.has(code)) { key(code, true); held.add(code); }
    }
  }

  function showCursor(left, top) {
    if (!cursor) {
      cursor = document.createElement('div');
      cursor.setAttribute('aria-hidden', 'true');
      cursor.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;width:12px;height:12px;' +
        'border:2px solid white;box-shadow:0 0 0 2px #242424;border-radius:50%;transform:translate(-50%,-50%)';
      document.body.appendChild(cursor);
    }
    x = Math.max(1, Math.min(innerWidth - 1, left));
    y = Math.max(1, Math.min(innerHeight - 1, top));
    cursor.style.left = x + 'px';
    cursor.style.top = y + 'px';
    cursor.hidden = false;
  }

  function pointer(type, target, button, buttons) {
    target.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'mouse', isPrimary: true,
      clientX: x, clientY: y, button, buttons, bubbles: true, cancelable: true }));
  }

  function releasePointer() {
    if (pointerTarget) pointer('pointerup', pointerTarget.isConnected ? pointerTarget : document.body, 0, 0);
    pointerTarget = null;
  }

  function clear() {
    setHeld(new Set());
    releasePointer();
    if (cursor) cursor.hidden = true;
    pointerMode = false;
    selection = mode = null;
    yPressedAt = null;
  }

  function cancel() {
    clear();
    requireNeutral = true;
  }

  function menuButtons(scope) {
    const buttons = Array.from(scope.querySelectorAll('button:enabled,input:enabled,textarea:enabled'));
    if (scope.matches('.ew-flyout')) {
      const group = scope.matches('.ew-panel--build') ? 'build' : 'craft';
      buttons.push(...document.querySelectorAll('.ew-rail__group--' + group + ' .ew-rail__tab'));
    }
    return buttons.filter(el => el.getClientRects().length);
  }

  function select(el) {
    selection = el;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const rect = el.getBoundingClientRect();
    showCursor(rect.x + rect.width / 2, rect.y + rect.height / 2);
  }

  function menu(scope, down, pressed, now) {
    const dir = Object.keys(directions).find(name => down.has(name));
    if (![...down].some(pressed) && !(dir && now >= repeatAt)) return;
    const buttons = menuButtons(scope);
    const title = scope.matches('.ew-screen--title');
    const heroes = scope.querySelector('.ew-title__heroes:not([hidden])');
    const primary = heroes?.querySelector('.ew-btn--primary') || scope.querySelector('.ew-btn--primary');
    if (!buttons.includes(selection)) {
      select(buttons.includes(primary) ? primary : buttons.find(el => el.matches('.ew-row')) || buttons[0]);
    }
    if (dir && (pressed(dir) || now >= repeatAt)) {
      const step = dir === 'LEFT' || dir === 'UP' ? -1 : 1;
      if (selection?.type === 'range' && (dir === 'LEFT' || dir === 'RIGHT')) {
        selection.stepUp(step * 5);
        selection.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (buttons.length) {
        select(buttons[(buttons.indexOf(selection) + step + buttons.length) % buttons.length]);
      }
      repeatAt = now + (pressed(dir) ? 350 : 135);
    }
    if (pressed('B') || (pressed('START') && !title)) {
      if (!title) tap('Escape');
      else if (scope.querySelector('.ew-title__side:not(.ew-title__heroes):not([hidden])')) scope.querySelector('.ew-title__help').click();
      else select(scope.querySelector('.ew-title__menu .ew-btn--primary'));
    } else if (pressed('X') && selection?.matches('[data-right-click]')) {
      selection.dispatchEvent(new MouseEvent('contextmenu', { button: 2, bubbles: true, cancelable: true }));
    } else if (pressed('A') || pressed('START')) {
      const target = pressed('START') && primary ? primary : selection;
      const choseBuilding = target?.matches('.ew-panel--build .ew-row');
      target?.click();
      if (choseBuilding) {
        // The original only shows its build strip once the pointer reaches the
        // ground. A mouse last used over the HUD would otherwise hide it.
        showCursor(innerWidth / 2, innerHeight / 2);
        pointer('pointermove', document.querySelector('#game canvas'), -1, 0);
      }
      if (title && !heroes) {
        const start = scope.querySelector('.ew-title__heroes:not([hidden]) .ew-btn--primary');
        if (start) select(start);
      }
    }
  }

  function point(down, pressed, dt) {
    const dx = Number(down.has('RIGHT')) - Number(down.has('LEFT'));
    const dy = Number(down.has('DOWN')) - Number(down.has('UP'));
    const stride = dt * Math.min(innerWidth, innerHeight) * 0.65 / (Math.hypot(dx, dy) || 1);
    showCursor(x + dx * stride, y + dy * stride);
    const hit = document.elementFromPoint(x, y);
    if (!hit) return;
    pointer('pointermove', hit, -1, pointerTarget ? 1 : 0);
    if (pressed('A')) {
      const control = hit.closest('button,input,textarea');
      if (control) control.click();
      else {
        pointerTarget = hit;
        pointer('pointerdown', hit, 0, 1);
      }
    }
    if (!down.has('A')) releasePointer();
    if (pressed('X')) {
      pointer('pointerdown', hit, 2, 2);
      hit.dispatchEvent(new MouseEvent('contextmenu', { button: 2, clientX: x, clientY: y, bubbles: true, cancelable: true }));
      pointer('pointerup', hit, 2, 0);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const room = window.PureTVGameRoom;
    const ui = document.getElementById('ui');
    const screen = ui?.dataset.screen;
    room?.setPlaying?.(screen === 'none');
    const sampleFrame = sample();
    const down = sampleFrame.down;
    if (requireNeutral || sampleFrame.cancelled || (seenSource && sampleFrame.source !== source)) {
      clear();
      blocked = new Set(down);
      requireNeutral = false;
    }
    source = sampleFrame.source;
    if (source) seenSource = true;
    for (const name of blocked) {
      if (!down.has(name)) blocked.delete(name);
      down.delete(name);
    }
    if (blurred || document.hidden || !screen) {
      blocked = new Set([...blocked, ...down]);
      return;
    }
    if (!down.size && !last.size) return;
    const dt = Math.min((now - lastTime) / 1000, 0.08);
    lastTime = now;
    const previous = last;
    last = down;
    const pressed = name => down.has(name) && !previous.has(name);

    const panel = ui.querySelector('.ew-panel:not([hidden])');
    const scope = screen === 'none' ? panel : ui.querySelector('.ew-screen:not([hidden])');
    const placing = !scope && ui.querySelector('.ew-buildbar:not([hidden])');
    const nextMode = scope || (placing ? 'build' : 'play');
    if (mode !== nextMode) {
      setHeld(new Set());
      releasePointer();
      selection = null;
      pointerMode = false;
      yPressedAt = null;
      if (cursor) cursor.hidden = true;
      if (mode !== null) {
        for (const name of down) if (previous.has(name)) { blocked.add(name); down.delete(name); }
      }
      mode = nextMode;
      if (placing) { x = innerWidth / 2; y = innerHeight / 2; }
    }
    if (scope) {
      menu(scope, down, pressed, now);
      return;
    }
    if (pressed('Y')) yPressedAt = now;
    if (down.has('Y') && yPressedAt !== null && now - yPressedAt >= 420) {
      pointerMode = !pointerMode;
      x = innerWidth / 2; y = innerHeight / 2;
      yPressedAt = null;
      if (cursor) cursor.hidden = !pointerMode;
    }
    if (!down.has('Y') && yPressedAt !== null) {
      yPressedAt = null;
      tap('KeyI');
    }
    if (pressed('START')) { tap('Escape'); return; }
    if (placing || pointerMode) {
      setHeld(new Set());
      if (pressed('B')) {
        if (placing) tap('Escape');
        pointerMode = false;
        if (cursor) cursor.hidden = true;
        releasePointer();
      } else point(down, pressed, dt);
      return;
    }
    const wanted = new Set(Object.entries(directions).filter(([name]) => down.has(name)).map(([, code]) => code));
    if (down.has('A')) wanted.add('Space');
    setHeld(wanted);
    for (const [name, code] of Object.entries(shortcuts)) if (pressed(name)) tap(code);
  }

  addEventListener('keydown', e => {
    if (!e.isTrusted) return;
    physicalKeys.add(e.code);
    if (mode !== null) cancel();
  }, true);
  addEventListener('keyup', e => {
    if (!e.isTrusted) return;
    physicalKeys.delete(e.code);
    // Upstream stores one held flag per key. When a physical key is let go
    // first, restore the controller's hold after upstream handles the keyup.
    if (held.has(e.code)) setTimeout(() => { if (held.has(e.code)) key(e.code, true); }, 0);
  }, true);
  for (const type of ['pointerdown', 'pointermove']) {
    addEventListener(type, e => { if (e.isTrusted && mode !== null) cancel(); }, true);
  }
  addEventListener('blur', () => { blurred = true; physicalKeys.clear(); cancel(); });
  addEventListener('focus', () => { blurred = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
  addEventListener('pagehide', cancel);
  requestAnimationFrame(frame);
})();
