// Interface feedback, and the stingers that mark the story: nightfall, dawn, the boss, the ending.
import { AH, bird, brassStab, choirNote, gliss, gong, heartbeat, sawChord, taiko } from '../instruments.js';
import { mtof } from '../theory.js';
import { bp, hp, lp } from '../voice.js';
import { boom, chimes, crackle, sparkle, STEADY } from './layers.js';

const CRISP = { pitch: 0.02, volume: 0.05 }; // nearly the same every time, but never machine-exact

export const ui = {
  ui_click: {
    gain: 5.2, cap: 2, interval: 0.03, jitter: CRISP, wet: 0,
    play(v) {
      v.noise({ filter: bp(1800, 2.5), g: 0.4, a: 0.0005, d: 0.02 });
      v.tone({ f: [[0, 1300], [0.03, 1100]], g: 0.12, a: 0.001, d: 0.06 });
    },
  },
  ui_open: {
    gain: 2.2, cap: 1, interval: 0.08, jitter: CRISP, wet: 0.05,
    play(v) {
      v.noise({ filter: bp([[0, 800], [0.1, 2400]], 1.5), g: 0.2, env: [[0, 0], [0.04, 1], [0.12, 0]] });
      v.tone({ at: 0.03, f: [[0, 880], [0.04, 990]], g: 0.1, a: 0.002, d: 0.12 });
    },
  },
  ui_close: {
    gain: 2.6, cap: 1, interval: 0.08, jitter: CRISP, wet: 0.05,
    play(v) {
      v.noise({ filter: bp([[0, 2400], [0.1, 800]], 1.5), g: 0.2, env: [[0, 0], [0.04, 1], [0.12, 0]] });
      v.tone({ at: 0.02, f: [[0, 990], [0.04, 880]], g: 0.1, a: 0.002, d: 0.1 });
    },
  },
  // Two dull knocks: "no".
  ui_error: {
    gain: 1.4, cap: 1, interval: 0.2, jitter: CRISP, wet: 0,
    play(v) {
      for (const at of [0, 0.11]) {
        v.tone({ at, type: 'triangle', f: [[0, 190], [0.08, 160]], g: 0.25, a: 0.002, d: 0.09, filter: lp(900) });
        v.noise({ at, color: 'pink', filter: bp(500, 3), g: 0.5, a: 0.001, d: 0.04 });
      }
    },
  },
  toast: {
    cap: 2, interval: 0.1, jitter: STEADY, wet: 0.15,
    play(v) {
      v.pluck({ midi: 81, g: 0.2, len: 0.8 });
      v.pluck({ at: 0.09, midi: 86, g: 0.2, len: 0.9 });
    },
  },
  loot_legendary: {
    gain: 1.2, cap: 1, interval: 0.5, jitter: STEADY, wet: 0.35, duck: { amount: 0.5, time: 2.5 },
    play(v) {
      boom(v, { f0: 80, g: 0.5, d: 0.6 });
      chimes(v, { notes: [74, 81, 86, 90, 93], step: 0.09, g: 0.1, d: 1.4 });
      for (const midi of [62, 69, 74, 78]) choirNote(v, { at: 0.1, midi, g: 0.07, len: 2, attack: 0.3, formants: AH });
      sparkle(v, { at: 0.3, span: 1.2, n: 14 });
    },
  },
  // Nightfall: a gong, and horns rising out of it.
  night_start: {
    gain: 0.68, cap: 1, interval: 2, jitter: STEADY, wet: 0.4, duck: { amount: 0.5, time: 3 },
    play(v) {
      gong(v, { f: 65, g: 0.8, d: 4 });
      sawChord(v, { at: 0.2, notes: [38, 45], g: 0.1, env: [[0, 0], [1.2, 1], [2.8, 0.7], [4, 0]], filter: lp([[0, 150], [1.2, 900], [4, 200]]) });
    },
  },
  dawn: {
    gain: 1.2, cap: 1, interval: 2, jitter: STEADY, wet: 0.4,
    play(v) {
      [74, 81, 78].forEach((midi, i) => v.bell({ at: i * 0.35, f: mtof(midi), g: 0.12, d: 2 }));
      bird(v, { at: 0.8, kind: 'trill', g: 0.05, pan: -0.4 });
      bird(v, { at: 1.5, kind: 'whistle', g: 0.05, pan: 0.5 });
    },
  },
  // A swell sucked in backwards, then the hit: boom, gong and a clashing brass cluster.
  boss_intro: {
    gain: 0.32, cap: 1, interval: 3, jitter: STEADY, wet: 0.4, duck: { amount: 0.6, time: 4 },
    play(v) {
      const swell = [[0, 0], [0.6, 0.25], [0.9, 0.8], [0.98, 1], [1, 0]];
      v.noise({ color: 'pink', filter: lp([[0, 200], [1, 4000]]), g: 0.5, env: swell });
      v.tone({ type: 'sawtooth', f: [[0, 30], [1, 55]], g: 0.25, env: swell, filter: lp(400) });
      boom(v, { at: 1, f0: 45, g: 1, d: 2 });
      gong(v, { at: 1, f: 55, g: 0.7, d: 4 });
      brassStab(v, { at: 1, notes: [50, 51, 56, 57], g: 0.9, len: 1.4 });
    },
  },
  // The fire is starving: a heartbeat and a weak sputter.
  low_fuel: {
    gain: 1.1, cap: 1, interval: 0.5, range: 110, jitter: STEADY, wet: 0.1,
    play(v) {
      heartbeat(v, { g: 0.7 });
      crackle(v, { at: 0.05, span: 0.3, n: 4, g: 0.25 });
      v.noise({ at: 0.35, color: 'brown', filter: lp(300), g: 0.2, env: [[0, 0], [0.05, 1], [0.3, 0]] });
    },
  },
  victory: {
    gain: 0.5, cap: 1, interval: 3, jitter: STEADY, wet: 0.35, duck: { amount: 0.8, time: 5 },
    play(v) {
      gliss(v, { from: 62, to: 86, g: 0.3 });
      taiko(v, { at: 0.6, g: 0.7 });
      taiko(v, { at: 0.9, g: 0.9 });
      brassStab(v, { at: 0.9, notes: [50, 57, 62, 66], g: 0.8, len: 1.6 });
      chimes(v, { at: 1, notes: [74, 78, 81, 86], step: 0.12, g: 0.1, d: 1.6 });
      v.pluck({ at: 1.6, midi: 74, g: 0.4 });
    },
  },
  // Falling low strings, a gong, and a dark chord left hanging.
  gameover: {
    gain: 0.64, cap: 1, interval: 3, jitter: STEADY, wet: 0.4, duck: { amount: 0.8, time: 5 },
    play(v) {
      [57, 53, 50, 45].forEach((midi, i) => v.pluck({ at: i * 0.45, midi, variant: 'zhengLow', g: 0.63 }));
      gong(v, { at: 1.35, f: 49, g: 0.7, d: 4 });
      sawChord(v, { at: 1.35, notes: [38, 41, 45], g: 0.05, env: [[0, 0], [1, 1], [3, 0]], filter: lp(500) });
      v.noise({ at: 1.35, filter: hp(3000), g: 0.05, env: [[0, 0], [0.5, 1], [2.5, 0]] });
    },
  },
};
