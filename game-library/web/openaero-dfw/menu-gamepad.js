// Physical gamepads keep OpenAero's original analog flight controls. Only the
// onboarding/results menus share the host's existing nine-key navigation here.
(() => {
  'use strict';
  const buttons = {A:0, B:1, X:2, Y:3, START:9, UP:12, DOWN:13, LEFT:14, RIGHT:15};
  let identity, previous = {}, focused = !document.hidden, menuFrame = false;
  function reset() { identity = undefined; previous = {}; }
  window.addEventListener('blur', () => { focused = false; reset(); });
  window.addEventListener('focus', () => { focused = true; reset(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });

  function merge(host, stage) {
    menuFrame = stage === 'menu' || stage === 'ended';
    let pad;
    try {
      pad = window.PlayLinkGamepad?.getGamepads().find(p => p?.connected && p.mapping === 'standard');
    } catch { /* An unavailable API leaves keyboard and socket input intact. */ }
    if (!pad || !focused || document.hidden) { reset(); return host; }
    const held = Object.fromEntries(Object.entries(buttons).map(([key,index]) => [key, !!pad.buttons[index]?.pressed]));
    held.LEFT ||= pad.axes[0] < -.5;
    held.RIGHT ||= pad.axes[0] > .5;
    held.UP ||= pad.axes[1] < -.5;
    held.DOWN ||= pad.axes[1] > .5;
    const nextIdentity = `${pad.index}:${pad.id}`;
    const baseline = nextIdentity !== identity;
    const pressed = Object.fromEntries(Object.keys(buttons).map(key =>
      [key, !!host.pressed?.[key] || (!baseline && held[key] && !previous[key])]));
    identity = nextIdentity;
    previous = held;
    return menuFrame && !host.cancelled ? {...host, pressed} : host;
  }
  window.PlayLinkFlightMenu = Object.freeze({merge, blocksFlightActions: () => menuFrame});
})();
