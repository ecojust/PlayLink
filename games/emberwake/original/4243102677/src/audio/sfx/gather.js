// Gathering and building.
import { rand } from '../rand.js';
import { mtof } from '../theory.js';
import { bp, hp, lp } from '../voice.js';
import { boom, chimes, click, crackle, creak, crumble, knock, ring, sparkle, STEADY, thump } from './layers.js';

// Pick on stone: the tip's strike and ring, the rock cracking, a thud, then grit.
function mineHit(v) {
  v.noise({ filter: hp(4000), g: 0.5, a: 0.0005, d: 0.02 });
  ring(v, { freqs: [1800, 2900, 4400], g: 0.12, d: 0.25 });
  v.noise({ color: 'pink', filter: bp(900, 2), g: 1.2, a: 0.001, d: 0.09 });
  thump(v, { f: [140, 90], g: 0.45, d: 0.1, time: 0.03 });
  crumble(v, { at: 0.03, span: 0.25, n: 8, g: 0.6 });
}

export const gather = {
  chop: {
    gain: 1.7, cap: 3,
    play(v) {
      click(v, { f: 2500, q: 1.2, g: 0.6 });
      thump(v, { f: [180, 110], g: 0.6, d: 0.12, time: 0.04 });
      knock(v, { f: 600, g: 0.8, d: 0.14 });
      v.tone({ type: 'triangle', f: [[0, 420], [0.08, 380]], g: 0.12, a: 0.001, d: 0.1 });
      v.grains({ at: 0.01, span: 0.08, n: 5, g: 0.4, f: [1500, 5000], d: [0.003, 0.012] });
    },
  },
  tree_fall: {
    gain: 0.48, cap: 2, interval: 0.3, wet: 0.2,
    play(v) {
      creak(v, { len: 0.9, f: [[0, 90], [0.9, 55]], g: 0.5 });
      v.noise({ at: 0.4, filter: [hp(2500), lp(9000)], g: 0.3, env: [[0, 0], [0.7, 1], [0.85, 0.6], [1.3, 0]] });
      boom(v, { at: 1.1, f0: 60, g: 0.9, d: 0.8 });
      v.grains({ at: 1.12, span: 0.5, n: 14, g: 0.5, f: [800, 4000], d: [0.01, 0.04], color: 'pink', fade: 0.6 });
    },
  },
  mine: { gain: 2, cap: 3, play: mineHit },
  mine_gold: {
    gain: 1.1, cap: 3,
    play(v) {
      mineHit(v);
      chimes(v, { at: 0.02, notes: [93, 100], step: 0.08, g: 0.11, d: 0.55 });
      sparkle(v, { at: 0.05, span: 0.4, n: 6, g: 0.05 });
    },
  },
  pick: {
    gain: 2.2,
    play(v) {
      v.noise({ filter: bp(3000, 1.5), g: 0.35, env: [[0, 0], [0.03, 1], [0.12, 0]] });
      v.grains({ at: 0.02, span: 0.1, n: 4, g: 0.5, f: [1500, 3500], d: [0.004, 0.012] });
      click(v, { at: 0.1, f: 1800, q: 2, g: 0.6 });
    },
  },
  pickup: {
    gain: 1.6, cap: 3, interval: 0.05, jitter: STEADY,
    play(v) {
      const f = mtof(rand.pick([74, 76, 78, 81, 83]));
      v.tone({ f: [[0, f * 0.6], [0.05, f]], g: 0.35, a: 0.004, d: 0.18 });
      v.tone({ at: 0.05, f: f * 2, g: 0.08, a: 0.002, d: 0.1 });
      v.noise({ filter: bp(2000, 1), g: 0.25, a: 0.001, d: 0.03 });
    },
  },
  pickup_rare: {
    cap: 2, interval: 0.1, jitter: STEADY, wet: 0.25,
    play(v) {
      chimes(v, { notes: [74, 78, 81, 86], step: 0.06, g: 0.15, d: 0.7 });
      sparkle(v, { at: 0.15, span: 0.5, n: 8, g: 0.05 });
    },
  },
  craft: {
    cap: 2, interval: 0.1,
    play(v) {
      knock(v, { f: 700, g: 0.7 });
      knock(v, { at: 0.14, f: 820, g: 0.8 });
      chimes(v, { at: 0.3, notes: [81], g: 0.15, d: 0.8 });
    },
  },
  build: {
    gain: 0.45, cap: 2, interval: 0.15,
    play(v) {
      [0, 0.16, 0.32].forEach((at, i) => knock(v, { at, f: 520 + i * 60, g: 0.6 }));
      thump(v, { at: 0.5, f: [120, 50], g: 0.8, d: 0.3 });
      v.noise({ at: 0.5, color: 'pink', filter: lp(900), g: 0.4, a: 0.002, d: 0.3 });
      v.noise({ at: 0.52, filter: bp(2500, 0.8), g: 0.12, env: [[0, 0], [0.05, 1], [0.5, 0]] });
    },
  },
  upgrade: {
    cap: 2, interval: 0.2, jitter: STEADY, wet: 0.25,
    play(v) {
      ring(v, { freqs: [950, 1580, 2400], g: 0.15, d: 0.3 });
      thump(v, { f: [160, 70], g: 0.5, d: 0.2 });
      [74, 78, 81, 86].forEach((midi, i) => v.pluck({ at: 0.15 + i * 0.09, midi, g: 0.35 }));
      chimes(v, { at: 0.42, notes: [86], g: 0.1 });
    },
  },
  demolish: {
    gain: 0.73, cap: 2, interval: 0.15,
    play(v) {
      v.noise({ filter: hp(1500), g: 0.5, a: 0.001, d: 0.06 });
      knock(v, { f: 450, g: 0.8, d: 0.18 });
      boom(v, { at: 0.04, f0: 70, g: 0.6, d: 0.5 });
      crumble(v, { at: 0.08, span: 0.55, n: 18, g: 0.8 });
    },
  },
  // Taking an item apart at the workbench: a pry, a clatter of parts.
  salvage: {
    gain: 1.7, cap: 2, interval: 0.15,
    play(v) {
      creak(v, { len: 0.18, f: [[0, 130], [0.18, 90]], g: 0.3 });
      click(v, { at: 0.16, f: 2200, g: 0.6 });
      knock(v, { at: 0.17, f: 680, g: 0.6, d: 0.1 });
      v.grains({ at: 0.18, span: 0.3, n: 7, g: 0.5, f: [900, 3500], q: 5, d: [0.01, 0.03], fade: 0.5 });
    },
  },
  repair: {
    gain: 1.5, cap: 2,
    play(v) {
      for (const at of [0, 0.18]) {
        click(v, { at, f: 3000, g: 0.5 });
        knock(v, { at, f: 750, g: 0.7, d: 0.1 });
      }
    },
  },
  fuel_add: {
    gain: 0.6, cap: 2, interval: 0.1,
    play(v) {
      thump(v, { f: [130, 70], g: 0.5, d: 0.15 });
      knock(v, { f: 500, g: 0.4 });
      v.noise({ at: 0.05, color: 'pink', filter: bp([[0, 300], [0.3, 1500], [0.9, 800]], 1.2), g: 0.6, env: [[0, 0], [0.25, 1], [0.9, 0]] });
      v.noise({ at: 0.05, color: 'brown', filter: lp(400), g: 0.5, env: [[0, 0], [0.3, 1], [1.1, 0]] });
      crackle(v, { at: 0.15, span: 0.9, n: 14, g: 0.5 });
    },
  },
  chest_open: {
    gain: 0.8, cap: 1, interval: 0.3, jitter: STEADY, wet: 0.2,
    play(v) {
      creak(v, { len: 0.35, f: [[0, 110], [0.35, 70]], g: 0.35 });
      thump(v, { at: 0.36, f: [140, 70], g: 0.5, d: 0.2 });
      knock(v, { at: 0.36, f: 380, g: 0.5 });
      chimes(v, { at: 0.42, notes: [86, 93], step: 0.1, g: 0.11 });
      sparkle(v, { at: 0.45, span: 0.6, n: 6, g: 0.04 });
    },
  },
};
