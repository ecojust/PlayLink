/* PlayLink phone controls, using the shared nine-button controller protocol. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MobileControls = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const keys = Object.freeze(['UP', 'DOWN', 'LEFT', 'RIGHT', 'START', 'A', 'B', 'X', 'Y']);
  const neutral = () => Object.fromEntries(keys.map(key => [key, false]));
  function directions(x, y) {
    return [x < -.28 && 'LEFT', x > .28 && 'RIGHT', y < -.28 && 'UP', y > .28 && 'DOWN'].filter(Boolean);
  }
  function create(session) {
    const sources = new Map();
    let buttons = neutral(), revision = 0, cancelSeq = 0, active = true, connected = true;
    const counters = Object.fromEntries(keys.map(key => [key, 0]));
    function update() {
      const next = neutral();
      if (active && connected) for (const held of sources.values()) for (const key of held) next[key] = true;
      for (const key of keys) if (next[key] && !buttons[key]) counters[key]++;
      buttons = next;
      revision++;
    }
    function release() { sources.clear(); cancelSeq++; update(); }
    return {
      set(source, held) {
        sources.set(source, held.filter(key => keys.includes(key)));
        update();
      },
      remove(source) { sources.delete(source); update(); },
      cancel: release,
      setActive(value) { active = !!value; release(); },
      setConnected(value) { connected = !!value; release(); },
      snapshot() {
        return {session, revision, inputEnabled: active, connections: connected ? 1 : 0,
          players: [{id: 1, controllerId: '手机触屏', transport: 'wifi', session,
            connected, inputActive: active, cancelSeq, buttons: {...buttons}, buttonCounters: {...counters}}]};
      }
    };
  }
  return {keys, directions, create};
});
