// Monster voices and attacks, the boss, and the portals they pour out of.
import { choirNote, gong, OO } from '../instruments.js';
import { bp, hp, lp } from '../voice.js';
import { boom, creak, crumble, STEADY, thump, whoosh } from './layers.js';

// A throat: saws on one pitch contour `f` (each part at its own multiple of it), driven and shaped by
// vowel formants, with breath noise through the same throat and an optional rumble beneath.
function roar(v, { f, parts, env, drive, am, formants, breath, rumble }) {
  const throat = { env, drive, am, formants };
  for (const [scale, g, detune = 0] of parts) {
    v.tone({ type: 'sawtooth', f: f.map(([t, hz]) => [t, hz * scale]), g, detune, ...throat });
  }
  v.noise({ color: 'pink', g: breath, ...throat });
  if (rumble) v.noise({ color: 'brown', filter: lp(rumble.f), g: rumble.g, env });
}

export const monsters = {
  // A body hitting the ground and the darkness leaving it.
  monster_die: {
    gain: 1.2, cap: 5,
    play(v) {
      thump(v, { f: [120, 45], g: 0.6, d: 0.25 });
      v.noise({ color: 'pink', filter: bp([[0, 900], [0.15, 400]], 2), drive: 2, g: 0.8, a: 0.002, d: 0.15 });
      v.noise({ at: 0.05, filter: [hp(2500), lp(7000)], g: 0.15, env: [[0, 0], [0.05, 1], [0.45, 0]] });
      v.tone({ type: 'sawtooth', f: [[0, 160], [0.4, 70]], g: 0.2, env: [[0, 0], [0.03, 1], [0.4, 0]], formants: [[500, 6, 1], [900, 8, 0.4]] });
      v.tone({ at: 0.35, f: [[0, 180], [0.12, 420]], g: 0.08, a: 0.01, d: 0.12 });
    },
  },
  crawler_leap: {
    gain: 1.3, cap: 3, interval: 0.1,
    play(v) {
      v.grains({ span: 0.1, n: 5, g: 0.5, f: [2000, 5000], q: 4, d: [0.002, 0.008] });
      v.noise({ filter: bp([[0, 3000], [0.25, 5000]], 3), g: 0.25, env: [[0, 0], [0.05, 1], [0.3, 0]] });
      whoosh(v, { at: 0.05, len: 0.3, f: [500, 1800, 700], g: 0.5 });
    },
  },
  brute_roar: {
    gain: 1.6, cap: 2, interval: 0.3, wet: 0.2,
    play(v) {
      roar(v, {
        f: [[0, 80], [0.2, 90], [0.9, 60]], parts: [[1, 0.5]],
        env: [[0, 0], [0.08, 1], [0.6, 0.8], [0.9, 0]], drive: 3, am: { rate: 18, depth: 0.4 },
        formants: [[450, 5, 1], [800, 6, 0.6], [2500, 8, 0.15]], breath: 0.3,
      });
    },
  },
  archer_shoot: {
    gain: 0.76, cap: 3, interval: 0.08,
    play(v) {
      creak(v, { len: 0.12, f: [[0, 110], [0.12, 150]], g: 0.2 });
      v.pluck({ at: 0.12, midi: 43, variant: 'mute', g: 0.5 });
      whoosh(v, { at: 0.13, len: 0.22, f: [1200, 2800, 1400], q: 2, g: 0.3 });
    },
  },
  bat_screech: {
    cap: 3, interval: 0.1,
    play(v) {
      v.fm({
        f: [[0, 3200], [0.1, 3800], [0.3, 2600]], ratio: 0.5, index: 2, indexEnd: 0.5, g: 0.12,
        env: [[0, 0], [0.02, 1], [0.2, 0.6], [0.32, 0]], filter: bp(3200, 1.5),
      });
      v.noise({ color: 'pink', filter: lp(700), g: 0.5, env: [[0, 0], [0.05, 1], [0.35, 0]], am: { rate: 14, depth: 0.9 } });
    },
  },
  spider_hiss: {
    gain: 1.5, cap: 3, interval: 0.1,
    play(v) {
      v.noise({ filter: [hp(3000), lp(9000)], g: 0.2, env: [[0, 0], [0.05, 1], [0.3, 0.7], [0.45, 0]], am: { rate: 35, depth: 0.5 } });
      v.grains({ at: 0.05, span: 0.35, n: 10, g: 0.4, f: [2500, 6000], q: 6, d: [0.002, 0.006] });
    },
  },
  explode: {
    gain: 0.77, cap: 3, interval: 0.08, wet: 0.2,
    play(v) {
      boom(v, { f0: 65, g: 1, d: 1 });
      v.noise({ color: 'pink', filter: lp([[0, 5000], [0.6, 400]]), g: 0.6, a: 0.002, d: 0.6 });
      crumble(v, { at: 0.05, span: 0.9, n: 18, g: 0.8 });
    },
  },
  // Three sung syllables whose vowels shift: "ya-oh-ay".
  shaman_chant: {
    gain: 2.7, cap: 2, interval: 0.4, wet: 0.3,
    play(v) {
      const syllables = [[0, 110, 500, 700, 0.34], [0.35, 98, 700, 400, 0.34], [0.7, 110, 400, 650, 0.6]];
      for (const [at, f, from, to, len] of syllables) {
        v.tone({
          at, type: 'sawtooth', f, g: 0.25,
          env: [[0, 0], [0.04, 1], [len - 0.08, 0.8], [len, 0]],
          formants: [[[[0, from], [len, to]], 6, 1], [[[0, 1100], [len, 900]], 8, 0.5], [2500, 10, 0.2]],
          vib: { rate: 6, depth: 20 },
        });
      }
    },
  },
  shadow_bolt: {
    gain: 0.86, cap: 3, interval: 0.1, wet: 0.25,
    play(v) {
      v.fm({ f: [[0, 400], [0.4, 150]], ratio: 1.41, index: 4, indexEnd: 1, g: 0.15, env: [[0, 0], [0.02, 1], [0.3, 0.6], [0.45, 0]], filter: lp(2500) });
      whoosh(v, { len: 0.4, f: [600, 1500, 300], g: 0.4 });
    },
  },
  blink: {
    gain: 2.4, cap: 2, interval: 0.15, wet: 0.3,
    play(v) {
      v.tone({ f: [[0, 300], [0.12, 2400]], g: 0.08, a: 0.005, d: 0.12 });
      v.noise({ filter: bp([[0, 4000], [0.25, 1000]], 2), g: 0.3, env: [[0, 0], [0.02, 1], [0.25, 0]] });
      v.tone({ at: 0.12, f: [[0, 1800], [0.2, 600]], g: 0.06, a: 0.002, d: 0.2 });
    },
  },
  behemoth_roar: {
    gain: 1.1, cap: 1, interval: 0.6, range: 110, wet: 0.3, duck: { amount: 0.3, time: 1.5 },
    play(v) {
      roar(v, {
        f: [[0, 52], [0.35, 58], [1.6, 38]], parts: [[1, 0.6], [1.5, 0.3]],
        env: [[0, 0], [0.15, 1], [1.1, 0.8], [1.6, 0]], drive: 4, am: { rate: 14, depth: 0.5 },
        formants: [[300, 4, 1], [600, 5, 0.6], [1800, 6, 0.2]], breath: 0.35, rumble: { f: 150, g: 0.5 },
      });
    },
  },
  slam: {
    gain: 0.91, cap: 2, interval: 0.1, wet: 0.2,
    play(v) {
      boom(v, { f0: 55, g: 1, d: 0.9 });
      v.noise({ color: 'pink', filter: bp(500, 1.5), g: 0.8, a: 0.001, d: 0.15 });
      crumble(v, { at: 0.04, span: 0.8, n: 22, g: 0.9 });
    },
  },
  boss_roar: {
    gain: 0.87, cap: 1, interval: 1, range: 110, jitter: STEADY, wet: 0.35, duck: { amount: 0.5, time: 2.5 },
    play(v) {
      roar(v, {
        f: [[0, 55], [0.5, 62], [2.5, 46]], parts: [[1, 0.6], [1.5, 0.4, -10]],
        env: [[0, 0], [0.3, 1], [1.8, 0.85], [2.5, 0]], drive: 4, am: { rate: 28, depth: 0.35 },
        formants: [[250, 4, 1], [520, 5, 0.7], [1400, 6, 0.3], [2600, 8, 0.1]], breath: 0.4, rumble: { f: 120, g: 0.6 },
      });
    },
  },
  // The boss draws in the light, then blasts it out.
  boss_nova: {
    gain: 0.53, cap: 1, interval: 1, range: 110, wet: 0.3, duck: { amount: 0.4, time: 1.8 },
    play(v) {
      v.noise({ filter: bp([[0, 300], [0.8, 3000]], 2), g: 0.4, env: [[0, 0], [0.75, 1], [0.8, 0]] });
      v.tone({ type: 'sawtooth', f: [[0, 40], [0.8, 160]], g: 0.2, env: [[0, 0], [0.7, 1], [0.8, 0]], filter: lp(800) });
      boom(v, { at: 0.8, f0: 50, g: 1, d: 1.5 });
      v.fm({ at: 0.8, f: 146.8, ratio: 1.41, index: 5, indexEnd: 0.5, g: 0.12, a: 0.003, d: 1.2, filter: lp(3000) });
      v.noise({ at: 0.8, filter: bp([[0, 3000], [0.8, 400]], 1), g: 0.5, env: [[0, 0], [0.01, 1], [0.9, 0]] });
    },
  },
  boss_summon: {
    gain: 0.69, cap: 1, interval: 1, range: 110, jitter: STEADY, wet: 0.4, duck: { amount: 0.4, time: 2 },
    play(v) {
      gong(v, { f: 73.4, g: 0.8, d: 3 });
      v.noise({ color: 'pink', filter: bp([[0, 200], [1.2, 900]], 2), g: 0.5, env: [[0, 0], [1, 1], [1.8, 0]] });
      for (const midi of [38, 44, 49]) choirNote(v, { at: 0.2, midi, g: 0.1, len: 2, attack: 0.6, formants: OO });
    },
  },
  // The nova snuffing out a brazier: steam, a puff, a low thud.
  extinguish: {
    cap: 2, interval: 0.2, wet: 0.2,
    play(v) {
      v.noise({ filter: [hp([[0, 4000], [0.8, 1500]]), lp(9000)], g: 0.3, env: [[0, 0], [0.03, 1], [0.3, 0.6], [0.9, 0]] });
      v.noise({ color: 'pink', filter: bp(700, 1.2), g: 0.5, env: [[0, 0], [0.02, 1], [0.2, 0]] });
      thump(v, { f: [100, 50], g: 0.4, d: 0.2 });
    },
  },
  portal_open: {
    gain: 0.47, cap: 2, interval: 0.5, range: 110, wet: 0.35,
    play(v) {
      v.tone({ type: 'sawtooth', f: [[0, 45], [1.2, 90]], g: 0.25, env: [[0, 0], [1, 1], [1.3, 0]], filter: lp([[0, 150], [1.2, 1200]], 4) });
      v.noise({ color: 'pink', filter: bp([[0, 150], [1.2, 1800]], 2), g: 0.6, env: [[0, 0], [1.1, 1], [1.3, 0]] });
      boom(v, { at: 1.2, f0: 60, g: 0.7, d: 1 });
      v.fm({ at: 1.2, f: 110, ratio: 2.76, index: 3, indexEnd: 0.3, g: 0.1, a: 0.003, d: 1.2 });
    },
  },
  portal_close: {
    gain: 0.53, cap: 2, interval: 0.5, range: 110, wet: 0.3,
    play(v) {
      const suck = [[0, 0], [0.1, 1], [0.72, 0.6], [0.74, 0]];
      v.noise({ color: 'pink', filter: bp([[0, 2000], [0.72, 200]], 2), g: 0.5, env: suck });
      v.tone({ f: [[0, 400], [0.72, 60]], g: 0.15, env: suck });
      thump(v, { at: 0.72, f: [90, 40], g: 0.7, d: 0.35 });
      v.noise({ at: 0.72, filter: hp(1500), g: 0.35, a: 0.0005, d: 0.05 });
    },
  },
};
