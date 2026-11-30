// The player, weapons, towers and traps.
import { sawChord, whisper } from '../instruments.js';
import { mtof } from '../theory.js';
import { bp, hp, lp } from '../voice.js';
import { boom, chimes, click, crackle, creak, crumble, knock, ring, STEADY, thump, whoosh } from './layers.js';

// A blow landing on a body: a low thump, a wet squelch, a slap on top.
function fleshHit(v, g = 1) {
  thump(v, { f: [150, 55], g: g * 0.8, d: 0.18, time: 0.06 });
  v.noise({ color: 'pink', filter: bp([[0, 1100], [0.08, 700]], 2), drive: 2, g: g * 1.2, a: 0.002, d: 0.1 });
  click(v, { f: 3000, g: g * 0.5 });
}

// A bowstring's twang and the arrow leaving.
function twang(v, { midi, g, air }) {
  v.pluck({ midi, variant: 'mute', g });
  whoosh(v, { at: 0.02, len: 0.22, f: air, g: 0.35, q: 2 });
}

export const combat = {
  swing: {
    cap: 3, interval: 0.05,
    play(v) {
      whoosh(v, { len: 0.2, f: [600, 2400, 800], g: 0.7, q: 1.5 });
    },
  },
  hit_flesh: { gain: 1.3, play: (v) => fleshHit(v) },
  hit_wood: {
    gain: 2.6,
    play(v) {
      knock(v, { f: 520, g: 0.9, d: 0.14 });
      thump(v, { f: [160, 90], g: 0.5, d: 0.12 });
      click(v, { f: 2200, g: 0.5 });
    },
  },
  hit_stone: {
    gain: 4.4,
    play(v) {
      v.noise({ filter: hp(3000), g: 0.45, a: 0.0005, d: 0.02 });
      v.noise({ color: 'pink', filter: bp(1300, 3), g: 1.4, a: 0.001, d: 0.07 });
      thump(v, { f: [120, 80], g: 0.45, d: 0.08 });
      crumble(v, { at: 0.02, span: 0.15, n: 5, g: 0.5 });
    },
  },
  crit: {
    cap: 2, interval: 0.08,
    play(v) {
      fleshHit(v, 1.1);
      v.noise({ filter: hp(5000), g: 0.3, env: [[0, 0], [0.005, 1], [0.25, 0]] });
      ring(v, { freqs: [3100, 4700, 6200], g: 0.08, d: 0.4 });
      v.tone({ f: [[0, 90], [0.25, 35]], g: 0.6, a: 0.002, d: 0.35 });
    },
  },
  player_hurt: {
    gain: 2.3, cap: 1, interval: 0.25,
    play(v) {
      thump(v, { f: [130, 60], g: 0.6, d: 0.15 });
      v.noise({ color: 'pink', filter: bp(900, 1.5), g: 0.6, a: 0.001, d: 0.06 });
      // A grunt: a saw through the formants of "uh".
      v.tone({
        at: 0.02, type: 'sawtooth', f: [[0, 175], [0.06, 190], [0.28, 140]], g: 0.5,
        env: [[0, 0], [0.02, 1], [0.15, 0.7], [0.3, 0]],
        formants: [[600, 8, 1], [1000, 10, 0.5], [2500, 12, 0.2]],
      });
    },
  },
  player_death: {
    gain: 1.1, cap: 1, interval: 1, jitter: STEADY, wet: 0.3, duck: { amount: 0.6, time: 2.5 },
    play(v) {
      thump(v, { f: [120, 45], g: 0.7, d: 0.4 });
      v.tone({
        type: 'sawtooth', f: [[0, 220], [1.4, 55]], g: 0.35,
        env: [[0, 0], [0.05, 1], [0.6, 0.6], [1.5, 0]],
        formants: [[700, 6, 1], [1100, 8, 0.5], [2600, 10, 0.2]],
      });
      sawChord(v, { at: 0.3, notes: [38, 45, 50, 53], g: 0.05, env: [[0, 0], [0.6, 1], [2.1, 0]], filter: lp(600) });
      v.bell({ at: 0.3, f: mtof(38), g: 0.2, d: 2 });
    },
  },
  respawn: {
    gain: 0.77, cap: 1, interval: 1, jitter: STEADY, wet: 0.35,
    play(v) {
      v.noise({ filter: bp([[0, 400], [1, 4000]], 2), g: 0.35, env: [[0, 0], [0.9, 1], [1.2, 0]] });
      chimes(v, { at: 0.9, notes: [62, 66, 69, 74], step: 0.07, g: 0.12, d: 1.2 });
      v.tone({ at: 0.9, f: mtof(50), g: 0.2, env: [[0, 0], [0.1, 1], [1.2, 0]] });
    },
  },
  eat: {
    cap: 1, interval: 0.3,
    play(v) {
      for (const at of [0, 0.18, 0.36]) {
        v.noise({ at, filter: bp(1800, 1.2), g: 0.4, a: 0.002, d: 0.05 });
        v.grains({ at, span: 0.08, n: 5, g: 0.4, f: [1200, 4000], d: [0.003, 0.01] });
      }
      v.tone({ at: 0.6, f: [[0, 300], [0.08, 180]], g: 0.35, a: 0.005, d: 0.1, filter: lp(900) });
      v.noise({ at: 0.6, color: 'pink', filter: bp(400, 3), g: 0.5, a: 0.005, d: 0.08 });
    },
  },
  salve: {
    gain: 1.2, cap: 1, interval: 0.3, jitter: STEADY,
    play(v) {
      v.noise({ color: 'pink', filter: bp([[0, 600], [0.2, 1200]], 2), g: 0.5, env: [[0, 0], [0.05, 1], [0.25, 0]] });
      v.noise({ at: 0.2, filter: bp(1500, 2), g: 0.3, env: [[0, 0], [0.05, 1], [0.3, 0]] });
      chimes(v, { at: 0.3, notes: [81, 86], step: 0.12, g: 0.1, d: 0.9 });
    },
  },
  torch_light: {
    gain: 0.76, cap: 2, interval: 0.2,
    play(v) {
      v.noise({ filter: bp(3000, 1), g: 0.4, env: [[0, 0], [0.01, 1], [0.08, 0]] });
      v.noise({ at: 0.06, color: 'pink', filter: bp([[0, 300], [0.15, 1200], [0.5, 700]], 1), g: 0.6, env: [[0, 0], [0.1, 1], [0.6, 0]] });
      v.noise({ at: 0.06, color: 'brown', filter: lp(300), g: 0.4, env: [[0, 0], [0.1, 1], [0.5, 0]] });
      crackle(v, { at: 0.2, span: 0.6, n: 8, g: 0.5 });
    },
  },
  bow_shoot: {
    gain: 1.4, cap: 3,
    play(v) {
      twang(v, { midi: 45, g: 0.6, air: [1200, 3000, 1500] });
      v.tone({ f: [[0, 220], [0.1, 180]], g: 0.2, a: 0.001, d: 0.12 });
    },
  },
  arrow_shoot: { gain: 1.7, play: (v) => twang(v, { midi: 52, g: 0.45, air: [1500, 3500, 2000] }) },
  arrow_hit: {
    gain: 5.4,
    play(v) {
      click(v, { f: 2800, g: 0.5 });
      knock(v, { f: 650, g: 0.5, d: 0.08 });
      // The shaft quivering in its target.
      v.tone({ at: 0.005, type: 'triangle', f: [[0, 190], [0.2, 170]], g: 0.15, a: 0.001, d: 0.25, am: { rate: 30, depth: 0.8 } });
    },
  },
  catapult_throw: {
    gain: 0.68, cap: 2, interval: 0.15,
    play(v) {
      creak(v, { len: 0.25, f: [[0, 80], [0.25, 50]], g: 0.3 });
      thump(v, { at: 0.2, f: [110, 55], g: 0.6, d: 0.2 });
      knock(v, { at: 0.2, f: 420, g: 0.6, d: 0.15 });
      whoosh(v, { at: 0.22, len: 0.6, f: [300, 1000, 400], g: 0.5, q: 1 });
    },
  },
  rock_impact: {
    gain: 1.1, cap: 3, interval: 0.08,
    play(v) {
      boom(v, { f0: 80, g: 0.8, d: 0.6 });
      v.noise({ color: 'pink', filter: bp(700, 1.5), g: 0.7, a: 0.001, d: 0.12 });
      crumble(v, { at: 0.03, span: 0.5, n: 16, g: 0.8 });
    },
  },
  spike_trap: {
    gain: 2.5, cap: 3,
    play(v) {
      v.noise({ filter: hp(2500), g: 0.4, a: 0.0005, d: 0.03 });
      ring(v, { freqs: [1200, 1900, 3100], g: 0.12, d: 0.2 });
      thump(v, { f: [200, 80], g: 0.5, d: 0.1 });
      v.noise({ at: 0.02, color: 'pink', filter: bp(800, 2), g: 0.7, a: 0.001, d: 0.08 });
    },
  },
  // The dark itself biting a player who strays from the light: a whisper, then a snap and a tritone.
  darkness_bite: {
    gain: 0.62, cap: 1, interval: 0.5, jitter: STEADY, wet: 0.35,
    play(v) {
      whisper(v, { len: 0.5, g: 0.8 });
      v.noise({ at: 0.42, filter: bp(1500, 1), g: 0.6, a: 0.0005, d: 0.05, drive: 3 });
      thump(v, { at: 0.42, f: [100, 40], g: 0.7, d: 0.3 });
      sawChord(v, { at: 0.42, notes: [38, 44], g: 0.06, spread: 5, env: [[0, 0], [0.02, 1], [1, 0]], filter: lp(500) });
    },
  },
  // Burning damage: a sizzle and a small flare.
  fire_hit: {
    gain: 1.2, cap: 3, interval: 0.1,
    play(v) {
      v.noise({ filter: [hp(2000), lp(8000)], g: 0.3, env: [[0, 0], [0.01, 1], [0.25, 0]] });
      v.noise({ color: 'pink', filter: bp([[0, 500], [0.2, 1100]], 1), g: 0.5, env: [[0, 0], [0.05, 1], [0.3, 0]] });
      crackle(v, { span: 0.3, n: 6, g: 0.5 });
    },
  },
  // Putting on gear: cloth, a buckle.
  equip: {
    gain: 1.2, cap: 1, interval: 0.1,
    play(v) {
      v.noise({ filter: bp(1500, 1), g: 0.35, env: [[0, 0], [0.04, 1], [0.12, 0]] });
      ring(v, { at: 0.08, freqs: [1400, 2300, 3500], g: 0.08, d: 0.25 });
      knock(v, { at: 0.08, f: 900, g: 0.35, d: 0.06 });
    },
  },
};
