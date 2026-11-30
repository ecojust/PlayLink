// fx.burst() presets (§5.2). A preset is a list of particle emitters, plus a shockwave ring on the
// ground and a swelling dome for the big ones. Meters, seconds and linear colour; hdr above 1 feeds
// the bloom and shines through the night darkness. [a, b] is a random range.
//
// Emitter fields: count, shape (particles.js SHAPE), colors, hdr (1), alpha (1), additive (false),
// pattern (how particles leave the origin: burst, up, ring, rise, column, swirl or implode; see fx.js),
// speed (m/s), spread (0.1; radius of the spawn volume), gravity (m/s², negative rises),
// drag (1/s), life (s), size (m), grow (end size / start size, 1), spin (rad/s, random sign) and
// flutter (m of sideways drift).
// ring: { from, to, life, color, hdr, width } (radii in m); dome: { from, to, life, color, hdr }.

const WOOD = [0x8a5a34, 0x6b4428, 0xc49a6c];
const STONE = [0x7d8288, 0x55595e, 0x9a9ea3];
const FIRE = [0xffcf7a, 0xff9a3c, 0xff6a2a];
const SPARK = [0xffd27a, 0xffa040];
const SOOT = [0x3a332c, 0x55493d, 0x2a2420];
const GOLD = [0xfff0b0, 0xffd76a];
const SHADOW = [0x8f5bff, 0xb07cff];
const BLOOD = [0xff3a2a, 0xff6a3a, 0xc81e18];
const ICE = [0xd8f4ff, 0xa8dcff, 0xffffff];
const WIND = [0xd6f7e6, 0x9fe8c8, 0x6fd0b0];

const sparks = (count, speed) => ({
  count, shape: 'spark', colors: SPARK, hdr: 4, additive: true, pattern: 'burst',
  speed, gravity: 9, drag: 1.5, life: [0.3, 0.6], size: [0.08, 0.12], grow: 0.5,
});

export const PRESETS = {
  woodChips: {
    emitters: [
      { count: 10, shape: 'chip', colors: WOOD, pattern: 'up', speed: [2.5, 5], spread: 0.2, gravity: 14, drag: 0.6, life: [0.6, 1], size: [0.1, 0.18], spin: 10 },
      { count: 3, shape: 'smoke', colors: [0xa89a80], alpha: 0.35, pattern: 'burst', speed: [0.3, 0.8], gravity: -0.3, drag: 1.5, life: [0.6, 1], size: [0.3, 0.5], grow: 2, spin: 1 },
    ],
  },
  leaves: {
    emitters: [
      { count: 14, shape: 'leaf', colors: [0x6b7a35, 0x8a9a45, 0xb5652b, 0xc9a13b], pattern: 'burst', speed: [0.8, 2], spread: 0.6, gravity: 1.6, drag: 2.2, life: [1.4, 2.4], size: [0.14, 0.22], spin: 4, flutter: 0.6 },
    ],
  },
  stoneChips: {
    emitters: [
      { count: 10, shape: 'chip', colors: STONE, pattern: 'up', speed: [3, 6], spread: 0.2, gravity: 16, drag: 0.5, life: [0.5, 0.9], size: [0.08, 0.15], spin: 12 },
      { ...sparks(3, [4, 7]), colors: [0xffe0a0], hdr: 3, life: [0.15, 0.3], size: [0.06, 0.09] },
      { count: 2, shape: 'smoke', colors: [0x9a9a94], alpha: 0.3, pattern: 'burst', speed: [0.3, 0.6], gravity: -0.2, drag: 1.5, life: [0.5, 0.8], size: [0.25, 0.4], grow: 2, spin: 1 },
    ],
  },
  goldSparkle: {
    emitters: [
      { count: 10, shape: 'star', colors: GOLD, hdr: 3, additive: true, pattern: 'rise', speed: [0.6, 1.6], spread: 0.5, gravity: -0.5, drag: 1, life: [0.6, 1.1], size: [0.18, 0.3], grow: 0.4, spin: 2 },
      { count: 8, shape: 'dot', colors: [0xffcf4a], hdr: 2.5, additive: true, pattern: 'burst', speed: [1, 2.5], gravity: 2, drag: 2, life: [0.4, 0.7], size: [0.06, 0.1] },
    ],
  },
  dust: {
    emitters: [
      { count: 7, shape: 'smoke', colors: [0xb3a58a, 0x9c8f76], alpha: 0.45, pattern: 'ring', speed: [1, 2.2], spread: 0.4, gravity: -0.2, drag: 2.5, life: [0.8, 1.4], size: [0.5, 0.8], grow: 2.5, spin: 1 },
    ],
  },
  sparks: {
    emitters: [{ ...sparks(12, [4, 8]), life: [0.25, 0.5] }],
  },
  inkSplat: {
    emitters: [
      { count: 9, shape: 'ink', colors: [0x1a1410, 0x2a2233], pattern: 'burst', speed: [1.5, 3.5], gravity: 8, drag: 1.2, life: [0.5, 0.9], size: [0.12, 0.28], grow: 1.3, spin: 3 },
    ],
  },
  shadowDeath: {
    emitters: [
      { count: 14, shape: 'smoke', colors: [0x0d0b10, 0x2a2233, 0x3a2e48], alpha: 0.85, pattern: 'burst', speed: [0.6, 1.6], spread: 0.3, gravity: -1.2, drag: 2, life: [0.8, 1.4], size: [0.4, 0.7], grow: 2, spin: 1.5 },
      { count: 10, shape: 'dot', colors: SHADOW, hdr: 2.5, additive: true, pattern: 'burst', speed: [1.5, 3.5], gravity: -1, drag: 2, life: [0.5, 0.9], size: [0.08, 0.14] },
    ],
    ring: { from: 0.3, to: 2.2, life: 0.6, color: 0x8f5bff, hdr: 1.6, width: 0.25 },
  },
  fireHit: {
    emitters: [
      { count: 10, shape: 'dot', colors: FIRE, hdr: 3, additive: true, pattern: 'burst', speed: [1, 3], gravity: -2, drag: 3, life: [0.3, 0.6], size: [0.2, 0.35], grow: 0.3 },
      { ...sparks(6, [3, 6]), gravity: 6, drag: 2, life: [0.2, 0.4], size: [0.06, 0.1] },
    ],
  },
  explosion: {
    emitters: [
      { count: 24, shape: 'dot', colors: FIRE, hdr: 4, additive: true, pattern: 'burst', speed: [3, 7], spread: 0.3, gravity: -1, drag: 4, life: [0.35, 0.7], size: [0.5, 0.9], grow: 0.4 },
      { count: 12, shape: 'smoke', colors: SOOT, alpha: 0.7, pattern: 'burst', speed: [1.5, 3.5], spread: 0.3, gravity: -1.5, drag: 2.5, life: [1, 1.8], size: [0.6, 1], grow: 2.2, spin: 1 },
      sparks(18, [6, 12]),
    ],
    ring: { from: 0.5, to: 5, life: 0.5, color: 0xffa040, hdr: 2, width: 0.5 },
    dome: { from: 0.5, to: 3.2, life: 0.35, color: 0xffb060, hdr: 2.5 },
  },
  heal: {
    emitters: [
      { count: 10, shape: 'cross', colors: [0x8fe07a, 0xc8ffb0], hdr: 2.5, additive: true, pattern: 'rise', speed: [0.8, 1.6], spread: 0.6, gravity: -0.4, drag: 1, life: [0.8, 1.3], size: [0.18, 0.28] },
    ],
    ring: { from: 0.4, to: 1.6, life: 0.7, color: 0x8fe07a, hdr: 1.4, width: 0.2 },
  },
  holyNova: {
    emitters: [
      { count: 24, shape: 'star', colors: GOLD, hdr: 3, additive: true, pattern: 'ring', speed: [4, 7], spread: 0.3, drag: 3, life: [0.4, 0.7], size: [0.2, 0.32], grow: 0.5, spin: 3 },
    ],
    ring: { from: 0.5, to: 7, life: 0.55, color: 0xffe08a, hdr: 2, width: 0.6 },
    dome: { from: 0.5, to: 4, life: 0.45, color: 0xfff0c0, hdr: 1.8 },
  },
  meteorImpact: {
    emitters: [
      { count: 30, shape: 'dot', colors: FIRE, hdr: 4.5, additive: true, pattern: 'burst', speed: [3, 8], spread: 0.4, gravity: -1, drag: 4, life: [0.4, 0.8], size: [0.6, 1.1], grow: 0.4 },
      { count: 16, shape: 'smoke', colors: SOOT, alpha: 0.75, pattern: 'burst', speed: [2, 4.5], spread: 0.4, gravity: -1.2, drag: 2.5, life: [1.2, 2], size: [0.7, 1.2], grow: 2.2, spin: 1 },
      { count: 12, shape: 'chip', colors: [0x3a332c, 0x55595e, 0x2a2420], pattern: 'up', speed: [5, 9], spread: 0.3, gravity: 16, drag: 0.5, life: [0.6, 1], size: [0.12, 0.2], spin: 12 },
      sparks(22, [7, 14]),
    ],
    ring: { from: 1, to: 7, life: 0.6, color: 0xff8a3c, hdr: 2.2, width: 0.8 },
    dome: { from: 0.8, to: 4.5, life: 0.4, color: 0xffa050, hdr: 2.5 },
  },
  levelUp: {
    emitters: [
      { count: 30, shape: 'star', colors: [0xffe9a0, 0xfff6d0, 0xffc84a], hdr: 3, additive: true, pattern: 'column', speed: [1.8, 3.2], spread: 0.8, gravity: -0.6, drag: 1, life: [0.9, 1.5], size: [0.18, 0.3], grow: 0.4, spin: 2 },
      { count: 16, shape: 'dot', colors: [0xffd76a], hdr: 2.5, additive: true, pattern: 'column', speed: [2.5, 4], spread: 0.5, gravity: -0.5, drag: 1, life: [0.6, 1], size: [0.08, 0.14] },
    ],
    ring: { from: 0.4, to: 2.5, life: 0.8, color: 0xffd76a, hdr: 1.6, width: 0.3 },
  },
  buildPuff: {
    emitters: [
      { count: 12, shape: 'smoke', colors: [0xc2b49a, 0xa89a80], alpha: 0.5, pattern: 'ring', speed: [1.5, 3], spread: 0.8, gravity: -0.3, drag: 3, life: [0.8, 1.3], size: [0.5, 0.9], grow: 2, spin: 1 },
      { count: 6, shape: 'chip', colors: WOOD, pattern: 'up', speed: [2, 4], spread: 0.4, gravity: 14, drag: 0.6, life: [0.5, 0.8], size: [0.1, 0.16], spin: 10 },
    ],
  },
  pickupSparkle: {
    emitters: [
      { count: 8, shape: 'star', colors: [0xfff0b0, 0xffe08a], hdr: 3, additive: true, pattern: 'rise', speed: [0.8, 1.6], spread: 0.3, gravity: -0.5, drag: 1.5, life: [0.4, 0.7], size: [0.16, 0.26], grow: 0.4, spin: 3 },
    ],
  },
  blink: {
    emitters: [
      { count: 18, shape: 'dot', colors: [0xb07cff, 0x8fb8ff], hdr: 3, additive: true, pattern: 'implode', spread: 1.3, drag: 3, life: [0.3, 0.45], size: [0.1, 0.16], grow: 0.4 },
    ],
    ring: { from: 1.2, to: 0.2, life: 0.35, color: 0xb07cff, hdr: 1.8, width: 0.25 },
  },
  frost: {
    emitters: [
      { count: 16, shape: 'star', colors: [0xbfe8ff, 0xffffff], hdr: 2, additive: true, pattern: 'burst', speed: [1.5, 3.5], gravity: 1, drag: 2.5, life: [0.5, 0.9], size: [0.14, 0.24], spin: 3 },
      { count: 6, shape: 'smoke', colors: [0xd8eef8, 0xbcd8e8], alpha: 0.35, pattern: 'ring', speed: [1, 2], spread: 0.5, gravity: -0.2, drag: 2.5, life: [0.8, 1.2], size: [0.5, 0.8], grow: 2, spin: 1 },
    ],
    ring: { from: 0.4, to: 2.2, life: 0.5, color: 0xbfe8ff, hdr: 1.5, width: 0.3 },
  },
  burnTick: {
    emitters: [
      { count: 4, shape: 'dot', colors: [0xff9a3c, 0xffcf7a], hdr: 3, additive: true, pattern: 'rise', speed: [0.6, 1.2], spread: 0.3, gravity: -1, drag: 1.5, life: [0.35, 0.6], size: [0.12, 0.2], grow: 0.3 },
      { count: 1, shape: 'smoke', colors: [0x3a332c], alpha: 0.4, pattern: 'rise', speed: [0.4, 0.8], spread: 0.2, gravity: -0.8, drag: 1.5, life: [0.6, 0.9], size: [0.25, 0.4], grow: 2 },
    ],
  },
  // ---- The player's faction skills. Area skills are drawn for a 3 m reach at scale 1 (the router
  // scales them by radius / 3), so their shockwave ends where the damage does.
  groundSlam: {
    emitters: [
      { count: 10, shape: 'smoke', colors: [0xb3a58a, 0x8c7f68], alpha: 0.5, pattern: 'ring', speed: [2, 3.5], spread: 0.5, gravity: -0.2, drag: 2.5, life: [0.8, 1.3], size: [0.5, 0.9], grow: 2.5, spin: 1 },
      { count: 12, shape: 'chip', colors: [...STONE, 0x5a4636], pattern: 'up', speed: [4, 7], spread: 0.6, gravity: 16, drag: 0.5, life: [0.5, 0.9], size: [0.1, 0.18], spin: 12 },
      { ...sparks(12, [4, 8]), colors: [0xff8a3c, 0xff5a2a] },
    ],
    ring: { from: 0.4, to: 3, life: 0.45, color: 0xff6a2a, hdr: 2, width: 0.5 },
    dome: { from: 0.3, to: 1.6, life: 0.25, color: 0xffa060, hdr: 1.6 },
  },
  whirlwind: {
    emitters: [
      { count: 30, shape: 'spark', colors: [0xfff2e0, 0xffc890], hdr: 3, additive: true, pattern: 'swirl', speed: [7, 10], spread: 2.6, drag: 3, life: [0.2, 0.35], size: [0.12, 0.18] },
      { count: 14, shape: 'spark', colors: BLOOD, hdr: 3, additive: true, pattern: 'swirl', speed: [5, 8], spread: 1.7, drag: 3, life: [0.25, 0.4], size: [0.1, 0.16] },
      { count: 6, shape: 'smoke', colors: [0xb3a58a], alpha: 0.35, pattern: 'ring', speed: [1.5, 2.5], spread: 0.8, gravity: -0.2, drag: 2.5, life: [0.6, 1], size: [0.4, 0.7], grow: 2, spin: 1 },
    ],
    ring: { from: 1, to: 3.2, life: 0.35, color: 0xffd0a0, hdr: 1.8, width: 0.35 },
  },
  bloodRage: {
    emitters: [
      { count: 24, shape: 'dot', colors: BLOOD, hdr: 3, additive: true, pattern: 'column', speed: [1.5, 3], spread: 0.7, gravity: -0.4, drag: 1.2, life: [0.6, 1], size: [0.12, 0.22], grow: 0.4 },
      { count: 6, shape: 'smoke', colors: [0x4a1410, 0x2a0c0a], alpha: 0.6, pattern: 'rise', speed: [0.6, 1.2], spread: 0.5, gravity: -0.6, drag: 1.5, life: [0.8, 1.2], size: [0.4, 0.6], grow: 2, spin: 1 },
    ],
    ring: { from: 1.8, to: 0.3, life: 0.4, color: 0xff3a2a, hdr: 2, width: 0.3 },
    dome: { from: 0.4, to: 1.2, life: 0.3, color: 0xff4a2a, hdr: 1.4 },
  },
  trapSet: {
    emitters: [
      { count: 6, shape: 'chip', colors: [0x6b5a44, 0x8a8f96], pattern: 'up', speed: [1.5, 3], spread: 0.2, gravity: 14, drag: 0.6, life: [0.4, 0.7], size: [0.08, 0.14], spin: 10 },
      { ...sparks(8, [2, 4]), colors: [0xffc060, 0xffe0a0] },
      { count: 12, shape: 'leaf', colors: [0x6b7a35, 0x8a9a45], pattern: 'ring', speed: [2, 3.5], spread: 0.3, gravity: 1.6, drag: 2.5, life: [0.6, 1], size: [0.12, 0.2], spin: 4, flutter: 0.3 },
    ],
    ring: { from: 3, to: 0.4, life: 0.6, color: 0xffc060, hdr: 1.6, width: 0.25 },
  },
  trapBlast: {
    emitters: [
      { count: 20, shape: 'dot', colors: FIRE, hdr: 4, additive: true, pattern: 'burst', speed: [3, 6], spread: 0.3, gravity: -1, drag: 4, life: [0.3, 0.6], size: [0.45, 0.8], grow: 0.4 },
      { count: 10, shape: 'smoke', colors: SOOT, alpha: 0.7, pattern: 'burst', speed: [1.5, 3], spread: 0.3, gravity: -1.5, drag: 2.5, life: [0.9, 1.5], size: [0.5, 0.9], grow: 2.2, spin: 1 },
      sparks(16, [6, 11]),
    ],
    ring: { from: 0.4, to: 3, life: 0.45, color: 0xffa040, hdr: 2, width: 0.45 },
    dome: { from: 0.4, to: 2, life: 0.3, color: 0xffb060, hdr: 2.5 },
  },
  windRush: {
    emitters: [
      { count: 22, shape: 'spark', colors: WIND, hdr: 2.5, additive: true, pattern: 'column', speed: [2.5, 4], spread: 0.8, gravity: -0.3, drag: 1.5, life: [0.4, 0.7], size: [0.08, 0.13] },
      { count: 8, shape: 'leaf', colors: [0x6b7a35, 0x8a9a45, 0xb5c060], pattern: 'column', speed: [1.5, 2.5], spread: 0.9, gravity: 0.6, drag: 1.5, life: [0.9, 1.4], size: [0.12, 0.18], spin: 5, flutter: 0.5 },
    ],
    ring: { from: 0.4, to: 2, life: 0.45, color: 0x9fe8c8, hdr: 1.6, width: 0.2 },
  },
  frostNova: {
    emitters: [
      { count: 16, shape: 'chip', colors: ICE, pattern: 'ring', speed: [5, 8], spread: 0.3, gravity: 6, drag: 2, life: [0.4, 0.7], size: [0.1, 0.18], spin: 8 },
      { count: 20, shape: 'star', colors: ICE, hdr: 2.5, additive: true, pattern: 'ring', speed: [4, 7], spread: 0.3, drag: 3, life: [0.4, 0.7], size: [0.16, 0.26], spin: 3 },
      { count: 8, shape: 'smoke', colors: [0xd8eef8, 0xbcd8e8], alpha: 0.25, pattern: 'ring', speed: [2, 3.5], spread: 0.6, gravity: -0.2, drag: 2.5, life: [0.7, 1.1], size: [0.4, 0.7], grow: 2, spin: 1 },
    ],
    ring: { from: 0.5, to: 3, life: 0.45, color: 0xbfe8ff, hdr: 2, width: 0.6 },
  },
  iceBarrier: {
    emitters: [
      { count: 22, shape: 'star', colors: ICE, hdr: 2.5, additive: true, pattern: 'implode', spread: 1.4, drag: 3, life: [0.35, 0.5], size: [0.14, 0.22], spin: 3 },
      { count: 10, shape: 'chip', colors: ICE, pattern: 'column', speed: [1.2, 2], spread: 0.6, gravity: 2, drag: 1.5, life: [0.6, 0.9], size: [0.08, 0.14], spin: 6 },
    ],
    ring: { from: 1.4, to: 0.6, life: 0.4, color: 0xbfe8ff, hdr: 1.8, width: 0.25 },
    dome: { from: 1.1, to: 0.9, life: 0.5, color: 0xa8dcff, hdr: 1.2 },
  },
  portalOpen: {
    emitters: [
      { count: 36, shape: 'dot', colors: [0x8f5bff, 0xb07cff, 0x5a3cff], hdr: 3, additive: true, pattern: 'column', speed: [1.5, 3], spread: 1.6, gravity: -0.5, drag: 1, life: [0.8, 1.4], size: [0.12, 0.2], grow: 0.5 },
    ],
    ring: { from: 3, to: 0.5, life: 0.8, color: 0x8f5bff, hdr: 1.8, width: 0.4 },
    dome: { from: 0.5, to: 2, life: 0.6, color: 0xb07cff, hdr: 1.8 },
  },
};
