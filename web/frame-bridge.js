// Runs inside the game document. Homepage input stays suspended while this bridge owns exit input.
(() => {
  'use strict';
  const config = document.currentScript?.dataset;
  const session = config?.session;
  const parentOrigin = config?.parentOrigin;
  if (window.parent === window || typeof session !== 'string' || !session || session.length > 200) return;
  try {
    if (new URL(parentOrigin).origin !== parentOrigin || parentOrigin !== location.origin) return;
  } catch { return; }

  const instanceKey = Symbol.for('playlink.frame.bridge');
  window[instanceKey]?.stop();
  let initialized = false;
  let stopped = false;
  let paused = false;
  let frame = 0;
  const priorButtons = new Map();
  const readPads = navigator.getGamepads?.bind(navigator);
  const down = (pad, index) => Boolean(pad.buttons?.[index]?.pressed || pad.buttons?.[index]?.value > .5);
  const send = message => window.parent.postMessage({ ...message, session }, parentOrigin);

  function reset() { priorButtons.clear(); }

  function applicationHasFocus() {
    // The child still owns exit input when a floating parent control has focus.
    // The same-origin parent reports focus for its own controls and descendants.
    try { return window.parent.document.hasFocus(); }
    catch { return document.hasFocus(); }
  }

  function focusChanged() {
    // Moving between the game and parent controls is not an application blur.
    if (!applicationHasFocus()) reset();
  }

  function requestExit(reason = 'game') {
    if (!initialized || stopped) return false;
    send({ type: 'puretv:game-exit', reason: typeof reason === 'string' ? reason.slice(0, 40) : 'game' });
    stop();
    return true;
  }

  function poll() {
    if (stopped || !initialized || paused) return;
    if (document.hidden || !applicationHasFocus()) reset();
    else {
      let pads = [];
      try { pads = Array.from(readPads?.() || []); } catch { reset(); }
      const seen = new Set();
      for (const pad of pads) {
        if (!pad?.connected || pad.mapping !== 'standard') continue;
        const key = `${pad.index}:${pad.id}`;
        seen.add(key);
        const held = down(pad, 16) || (down(pad, 8) && down(pad, 9));
        // New/reconnected devices and resumed documents baseline their current input.
        if (priorButtons.has(key) && held && !priorButtons.get(key)) {
          requestExit('home'); return;
        }
        priorButtons.set(key, held);
      }
      for (const key of priorButtons.keys()) if (!seen.has(key)) priorButtons.delete(key);
    }
    frame = window.requestAnimationFrame(poll);
  }

  function receive(event) {
    if (event.source !== window.parent || event.origin !== parentOrigin || event.data?.session !== session) return;
    if (event.data.type === 'playlink:frame-stop') stop();
    else if (event.data.type === 'playlink:frame-init' && !initialized) {
      initialized = true;
      reset();
      frame = window.requestAnimationFrame(poll);
    }
  }

  function keydown(event) {
    if (!initialized || event.isComposing || event.ctrlKey || event.altKey || event.metaKey ||
        !event.shiftKey || event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    requestExit('keyboard');
  }

  function pagehide(event) {
    if (!event.persisted) { stop(); return; }
    paused = true;
    window.cancelAnimationFrame(frame);
    reset();
  }

  function pageshow(event) {
    if (!event.persisted || !paused || stopped) return;
    paused = false;
    reset();
    if (initialized) frame = window.requestAnimationFrame(poll);
  }

  const api = Object.freeze({ requestExit });
  function stop() {
    if (stopped) return;
    stopped = true;
    window.cancelAnimationFrame(frame);
    window.removeEventListener('message', receive);
    window.removeEventListener('keydown', keydown, true);
    window.removeEventListener('focus', focusChanged);
    window.removeEventListener('blur', focusChanged);
    document.removeEventListener('visibilitychange', reset);
    window.removeEventListener('pagehide', pagehide);
    window.removeEventListener('pageshow', pageshow);
    if (window.PlayLinkFrame === api) delete window.PlayLinkFrame;
    if (window[instanceKey]?.stop === stop) delete window[instanceKey];
  }

  window[instanceKey] = { stop };
  window.PlayLinkFrame = api;
  window.addEventListener('message', receive);
  window.addEventListener('keydown', keydown, true);
  window.addEventListener('focus', focusChanged);
  window.addEventListener('blur', focusChanged);
  document.addEventListener('visibilitychange', reset);
  window.addEventListener('pagehide', pagehide);
  window.addEventListener('pageshow', pageshow);
  send({ type: 'playlink:frame-ready' });
})();
