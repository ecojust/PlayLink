// Building blocks the sound effects are layered from: a body, a transient, a texture.
import { rand } from '../rand.js';
import { D_GONG, mtof, scaleNotes } from '../theory.js';
import { bp, CHIME, lp } from '../voice.js';

// Jitter for melodic sounds: keep them in tune, vary the level a little.
export const STEADY = { pitch: 0, volume: 0.05 };

// A low body: a sine that falls from f[0] to f[1] over `time`.
export function thump(v, { at = 0, f = [150, 55], g = 1, d = 0.25, time = 0.08 }) {
  v.tone({ at, f: [[0, f[0]], [time, f[1]]], g, a: 0.001, d });
}

// A short bright transient.
export function click(v, { at = 0, f = 2500, q = 1.5, g = 1, d = 0.015 }) {
  v.noise({ at, filter: bp(f, q), g, a: 0.0005, d });
}

// Wood knocking on wood: a resonant band of noise with a hollow tone under it.
export function knock(v, { at = 0, f = 600, g = 1, d = 0.12 }) {
  v.noise({ at, color: 'pink', filter: bp(f, 6), g: g * 2.5, a: 0.001, d });
  v.tone({ at, type: 'triangle', f: [[0, f * 0.75], [d, f * 0.66]], g: g * 0.3, a: 0.001, d: d * 0.8 });
}

// A big low impact: a falling sine for the body, rumble, and a crack on top.
export function boom(v, { at = 0, f0 = 70, g = 1, d = 1 }) {
  v.tone({ at, f: [[0, f0 * 2.2], [0.06, f0], [d, f0 * 0.55]], g: g * 0.8, a: 0.002, d });
  v.noise({ at, color: 'brown', filter: lp([[0, 1200], [d * 0.6, 150]]), g: g * 1.2, a: 0.004, d: d * 0.9 });
  v.noise({ at, filter: bp(1800, 0.7), g: g * 0.5, a: 0.001, d: 0.06 });
}

// Debris settling after an impact: grit that thins out and quietens.
export function crumble(v, { at = 0, span = 0.4, n = 12, g = 1 }) {
  v.grains({ at, span, n, g, f: [300, 2500], q: 3, d: [0.006, 0.04], color: 'pink', skew: 1.6, fade: 0.7 });
}

// Burning wood: sparse bright pops.
export function crackle(v, { at = 0, span = 0.5, n = 10, g = 1 }) {
  v.grains({ at, span, n, g, f: [1500, 6000], q: 1.5, d: [0.002, 0.008] });
}

// Struck bars, one note every `step` seconds (a chord when step is 0).
export function chimes(v, { at = 0, notes, step = 0, g = 0.12, d = 1 }) {
  notes.forEach((midi, i) => v.bell({ at: at + i * step, f: mtof(midi), g, d, partials: CHIME }));
}

// Glints: tiny high pings on pentatonic notes.
export function sparkle(v, { at = 0, span = 0.5, n = 8, g = 0.05 }) {
  const notes = scaleNotes(D_GONG, 86, 105);
  for (let i = 0; i < n; i++) {
    v.tone({ at: at + rand.range(0, span), f: mtof(rand.pick(notes)), g: g * rand.range(0.4, 1), a: 0.001, d: rand.range(0.08, 0.25) });
  }
}

// Air moved fast: a noise band that sweeps f[0] → f[1] → f[2] while it swells and fades.
export function whoosh(v, { at = 0, len = 0.25, f = [600, 2400, 800], q = 1.5, g = 1, color = 'white' }) {
  v.noise({ at, color, filter: bp([[0, f[0]], [len * 0.4, f[1]], [len, f[2]]], q), g, env: [[0, 0], [len * 0.4, 1], [len, 0]] });
}

// Wood straining: a stick-slip pulse train (a low saw) through the resonances of a plank.
export function creak(v, { at = 0, len = 0.5, f = [[0, 70], [0.5, 45]], g = 1 }) {
  v.tone({
    at, type: 'sawtooth', f, g,
    env: [[0, 0], [len * 0.3, 1], [len * 0.8, 0.8], [len, 0]],
    formants: [[650, 6, 1], [1400, 8, 0.6], [2900, 10, 0.25]],
    am: { rate: 9, depth: 0.6 },
  });
}

// Struck metal: a few inharmonic partials, the higher ones dying first.
export function ring(v, { at = 0, freqs, g = 0.1, d = 0.3 }) {
  freqs.forEach((f, i) => v.tone({ at, f, g: g / (1 + 0.4 * i), a: 0.0005, d: d / (1 + 0.3 * i) }));
}
