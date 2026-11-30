// Summoning heroes, and the heroes' abilities.
import { AH, choirNote } from '../instruments.js';
import { rand } from '../rand.js';
import { mtof } from '../theory.js';
import { bp, hp, lp } from '../voice.js';
import { boom, chimes, crackle, creak, crumble, ring, sparkle, STEADY, thump, whoosh } from './layers.js';

export const heroes = {
  // The fire answers an offering: a rising rush, then a choir and bells as the hero steps out.
  summon: {
    gain: 0.56, cap: 1, interval: 1, jitter: STEADY, wet: 0.35, duck: { amount: 0.5, time: 3 },
    play(v) {
      const rise = [[0, 0], [1.3, 1], [1.5, 0]];
      v.noise({ color: 'pink', filter: bp([[0, 200], [1.4, 3000]], 1.5), g: 0.5, env: rise });
      v.tone({ type: 'sawtooth', f: [[0, 55], [1.4, 110]], g: 0.2, env: rise, filter: lp([[0, 200], [1.4, 1500]]) });
      boom(v, { at: 1.45, f0: 70, g: 0.6, d: 1 });
      for (const midi of [62, 69, 78]) choirNote(v, { at: 1.45, midi, g: 0.12, len: 1.4, attack: 0.15, formants: AH });
      chimes(v, { at: 1.45, notes: [74, 81, 86, 90], step: 0.08, g: 0.1, d: 1.2 });
    },
  },
  hero_spawn: {
    gain: 0.86, cap: 2, interval: 0.3, jitter: STEADY, wet: 0.3,
    play(v) {
      v.noise({ filter: bp([[0, 3000], [0.5, 800]], 2), g: 0.35, env: [[0, 0], [0.05, 1], [0.5, 0]] });
      thump(v, { at: 0.05, f: [160, 60], g: 0.6, d: 0.3 });
      v.bell({ at: 0.05, f: mtof(69), g: 0.15, d: 1.4 });
      sparkle(v, { at: 0.1, span: 0.6, n: 8 });
    },
  },
  // Light striking down: a hit, a bright metallic FM bell and a major triad hanging in the air.
  holy_smite: {
    cap: 2, interval: 0.15, wet: 0.3,
    play(v) {
      boom(v, { f0: 90, g: 0.6, d: 0.7 });
      v.fm({ f: mtof(74), ratio: 3.5, index: 3, indexEnd: 0.2, g: 0.12, a: 0.002, d: 1.5 });
      v.noise({ filter: hp(4000), g: 0.2, env: [[0, 0], [0.01, 1], [0.6, 0]] });
      for (const midi of [62, 66, 69]) v.tone({ at: 0.02, type: 'triangle', f: mtof(midi), g: 0.06, a: 0.01, d: 1.2 });
    },
  },
  // A volley overhead, then the arrows thudding down all around.
  arrow_rain: {
    gain: 1.8, cap: 2, interval: 0.3,
    play(v) {
      for (let i = 0; i < 8; i++) whoosh(v, { at: i * 0.06 + rand.range(0, 0.02), len: 0.3, f: [2500, 4000, 1500], q: 3, g: 0.25 });
      v.grains({ at: 0.45, span: 0.5, n: 14, g: 0.8, f: [500, 1200], q: 3, color: 'pink', d: [0.01, 0.04] });
    },
  },
  fireball_cast: {
    gain: 0.68, cap: 2, interval: 0.15,
    play(v) {
      v.noise({ color: 'pink', filter: bp([[0, 400], [0.4, 1800]], 1), g: 0.6, env: [[0, 0], [0.3, 1], [0.5, 0]] });
      v.noise({ color: 'brown', filter: lp(500), g: 0.5, env: [[0, 0], [0.25, 1], [0.5, 0]] });
      crackle(v, { span: 0.45, n: 8, g: 0.5 });
      v.tone({ type: 'sawtooth', f: [[0, 110], [0.4, 220]], g: 0.1, env: [[0, 0], [0.3, 1], [0.45, 0]], filter: lp(900) });
    },
  },
  // 冰锥, 冰环, 寒冰屏障: a cold rush and glassy chimes.
  frost_cast: {
    gain: 0.8, cap: 2, interval: 0.15, wet: 0.35,
    play(v) {
      whoosh(v, { len: 0.3, f: [1200, 4200, 2000], q: 2, g: 0.5 });
      ring(v, { at: 0.05, freqs: [2637, 3520, 4699], g: 0.05, d: 0.5 });
      sparkle(v, { at: 0.08, span: 0.4, n: 9, g: 0.05 });
    },
  },
  fireball_explode: {
    gain: 0.83, cap: 3, interval: 0.08, wet: 0.2,
    play(v) {
      boom(v, { f0: 75, g: 0.9, d: 0.8 });
      v.noise({ color: 'pink', filter: bp([[0, 2000], [0.5, 500]], 1), g: 0.6, env: [[0, 0], [0.01, 1], [0.6, 0]] });
      crackle(v, { at: 0.05, span: 0.8, n: 16, g: 0.6 });
    },
  },
  // A falling whistle, then the strike and the ground raining back down.
  meteor: {
    gain: 0.57, cap: 1, interval: 0.5, wet: 0.25, duck: { amount: 0.4, time: 1.5 },
    play(v) {
      v.tone({ f: [[0, 2400], [0.9, 500]], g: 0.06, env: [[0, 0], [0.3, 1], [0.9, 0.6], [0.92, 0]] });
      v.noise({ filter: bp([[0, 2000], [0.9, 600]], 1.5), g: 0.35, env: [[0, 0], [0.8, 1], [0.92, 0]] });
      boom(v, { at: 0.9, f0: 55, g: 1, d: 1.4 });
      v.noise({ at: 0.9, color: 'pink', filter: lp(2500), g: 0.5, a: 0.002, d: 0.4 });
      crumble(v, { at: 0.95, span: 1.2, n: 20, g: 0.8 });
    },
  },
  // Roots bursting up and knotting tight.
  entangle: {
    gain: 0.86, cap: 2, interval: 0.2,
    play(v) {
      v.noise({ filter: bp([[0, 800], [0.5, 2500]], 1.5), g: 0.35, env: [[0, 0], [0.2, 1], [0.6, 0]] });
      creak(v, { len: 0.6, f: [[0, 60], [0.6, 90]], g: 0.35 });
      v.grains({ at: 0.05, span: 0.5, n: 12, g: 0.5, f: [1500, 4000], q: 5, d: [0.003, 0.01] });
      thump(v, { at: 0.55, f: [120, 60], g: 0.5, d: 0.2 });
    },
  },
  level_up: {
    gain: 1.2, cap: 1, interval: 0.5, jitter: STEADY, wet: 0.3,
    play(v) {
      thump(v, { f: [140, 70], g: 0.4, d: 0.2 });
      [62, 66, 69, 74, 78].forEach((midi, i) => v.pluck({ at: i * 0.07, midi, g: 0.35, len: 1.5 }));
      chimes(v, { at: 0.38, notes: [74, 78, 81], g: 0.08, d: 1.4 });
      sparkle(v, { at: 0.4, span: 0.7, n: 10 });
    },
  },
  // A low funeral bell and a falling sigh.
  hero_fallen: {
    gain: 0.83, cap: 1, interval: 1, jitter: STEADY, wet: 0.35, duck: { amount: 0.5, time: 2.5 },
    play(v) {
      thump(v, { f: [110, 50], g: 0.5, d: 0.3 });
      v.bell({ at: 0.35, f: mtof(45), g: 0.25, d: 2.5 });
      v.tone({
        at: 0.4, type: 'triangle', f: [[0, mtof(65)], [0.5, mtof(65)], [0.9, mtof(62)]], g: 0.12,
        env: [[0, 0], [0.1, 1], [1.2, 0.7], [1.8, 0]], vib: { rate: 5, depth: 15, delay: 0.3 },
      });
    },
  },
};
