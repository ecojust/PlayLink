// Instruments shared by the sound effects, the music and the ambience. Each one draws a single note
// or call into a Voice, starting `at` seconds after the voice's start.
import { rand } from './rand.js';
import { D_GONG, mtof, scaleNotes } from './theory.js';
import { bp, GONG, hp, lp } from './voice.js';

// Vowel formants as [[frequency, q, gain], ...] for the choir and the creatures.
export const AH = [[700, 6, 1], [1150, 8, 0.5], [2600, 10, 0.25]];
export const OO = [[320, 6, 1], [800, 8, 0.4], [2300, 10, 0.1]];

// A taiko: the head's pitch drops fast after the strike, then settles; skin noise and a stick on top.
export function taiko(v, { at = 0, g = 1, f0 = 62, d = 0.6 }) {
  v.tone({ at, f: [[0, f0 * 2.4], [0.012, f0 * 1.15], [0.2, f0]], g: g * 0.9, a: 0.001, d });
  v.tone({ at, type: 'triangle', f: [[0, f0 * 3.6], [0.05, f0 * 2.3]], g: g * 0.25, a: 0.001, d: d * 0.35 });
  v.noise({ at, color: 'pink', filter: bp(f0 * 9, 1.2), g: g * 0.8, a: 0.001, d: 0.12 });
  v.noise({ at, filter: hp(3500), g: g * 0.25, a: 0.0005, d: 0.012 });
}

// The rim click (ka) between taiko strokes.
export function ka(v, { at = 0, g = 1 }) {
  v.noise({ at, filter: bp(2600, 3), g: g * 1.2, a: 0.0005, d: 0.03 });
  v.tone({ at, type: 'triangle', f: [[0, 1400], [0.02, 1100]], g: g * 0.2, a: 0.0005, d: 0.04 });
}

// A brass chord: paired saws per note that scoop up into pitch while the filter opens and closes.
export function brassStab(v, { at = 0, notes, g = 1, len = 0.5 }) {
  const each = (g * 0.3) / Math.sqrt(notes.length);
  for (const midi of notes) {
    const f = mtof(midi);
    for (const detune of [-7, 7]) {
      v.tone({
        at, type: 'sawtooth', f: [[0, f * 0.94], [0.06, f]], detune, g: each,
        env: [[0, 0], [0.03, 1], [0.12, 0.7], [len, 0.5], [len + 0.15, 0]],
        filter: lp([[0, 250], [0.08, 2400], [len + 0.15, 700]]),
      });
    }
  }
}

// Paired saws `spread` cents either side of each note, sharing one envelope and filter: pads and horns.
export function sawChord(v, { at = 0, notes, g = 0.05, spread = 6, env, filter }) {
  for (const midi of notes) {
    for (const detune of [-spread, spread]) v.tone({ at, type: 'sawtooth', f: mtof(midi), detune, g, env, filter });
  }
}

// One choir voice section singing a note: three detuned saws with their own slow vibratos. Pass
// `formants` to shape the vowel here; the music's choir layer shapes all its notes with one bank.
export function choirNote(v, { at = 0, midi, g = 1, len = 3, attack = 0.8, formants }) {
  for (const detune of [-18, -6, 8]) {
    v.tone({
      at, type: 'sawtooth', f: mtof(midi), detune, g: g / 3,
      env: [[0, 0], [attack, 1], [len - 1, 0.85], [len, 0]],
      vib: { rate: rand.range(4.5, 5.6), depth: 12, delay: 0.3 },
      formants,
    });
  }
}

// A gong: bloom of inharmonic modes, the mallet's thump and a burst of strike noise.
export function gong(v, { at = 0, f = 65, g = 1, d = 4 }) {
  v.bell({ at, f, g: g * 0.5, d, partials: GONG });
  v.tone({ at, f: [[0, f * 1.6], [0.08, f]], g: g * 0.4, a: 0.002, d: 0.5 });
  v.noise({ at, color: 'pink', filter: bp(f * 6, 0.8), g: g * 0.3, a: 0.002, d: 0.3 });
}

// A plucked-string glissando (刮奏) through the guzheng's open strings.
export function gliss(v, { at = 0, from = 62, to = 86, g = 1, step = 0.035, down = false }) {
  const notes = scaleNotes(D_GONG, from, to);
  if (down) notes.reverse();
  notes.forEach((midi, i) => v.pluck({ at: at + i * step, midi, g: g * (0.6 + (0.4 * i) / notes.length) }));
}

// A heartbeat: lub, then a softer dub.
export function heartbeat(v, { at = 0, g = 1 }) {
  for (const [t, level] of [[0, 1], [0.16, 0.7]]) {
    v.tone({ at: at + t, f: [[0, 70], [0.08, 45]], g: g * level, a: 0.004, d: 0.18, filter: lp(200) });
    v.noise({ at: at + t, color: 'brown', filter: lp(160), g: g * level * 0.6, a: 0.004, d: 0.12 });
  }
}

// Songbirds: a falling trill, a two-note whistle, or a warble.
export function bird(v, { at = 0, kind, g = 1, pan }) {
  const base = rand.range(2600, 4200);
  if (kind === 'trill') {
    const count = rand.int(5, 9);
    const step = rand.range(0.05, 0.08);
    for (let i = 0; i < count; i++) {
      v.tone({ at: at + i * step, f: [[0, base * 1.15], [step * 0.7, base * 0.9]], g: g * (1 - i / (count * 1.5)), a: 0.004, d: step * 0.9, pan });
    }
  } else if (kind === 'whistle') {
    v.tone({ at, f: [[0, base * 0.8], [0.12, base * 1.1]], g, a: 0.02, hold: 0.08, d: 0.1, pan });
    v.tone({ at: at + 0.3, f: [[0, base * 1.05], [0.2, base * 0.75]], g: g * 0.8, a: 0.02, hold: 0.1, d: 0.12, pan });
  } else {
    v.tone({ at, f: base, g, a: 0.01, hold: 0.25, d: 0.15, vib: { rate: 22, depth: 150 }, pan });
  }
}

// An owl: three soft hoots, the last one long.
export function owl(v, { at = 0, g = 1, pan }) {
  const f = rand.range(370, 400);
  for (const [t, len] of [[0, 0.25], [0.45, 0.18], [0.7, 0.4]]) {
    const env = [[0, 0], [0.04, 1], [len - 0.06, 0.8], [len, 0]];
    v.tone({ at: at + t, f: [[0, f * 0.97], [len * 0.3, f], [len, f * 0.93]], g, env, pan });
    v.noise({ at: at + t, color: 'pink', filter: bp(f * 2, 4), g: g * 0.3, env, pan });
  }
}

// A wolf-like howl far off: rises, holds with vibrato, falls away.
export function howl(v, { at = 0, g = 1, pan }) {
  const s = rand.range(0.85, 1.15);
  const f = [[0, 330 * s], [0.5, 440 * s], [2, 420 * s], [2.8, 300 * s]];
  const shape = { env: [[0, 0], [0.4, 1], [2.2, 0.8], [2.8, 0]], vib: { rate: 5, depth: 25, delay: 0.5 }, filter: lp(1800), pan };
  v.tone({ at, f, g: g * 0.7, ...shape });
  v.tone({ at, type: 'triangle', f, detune: 8, g: g * 0.3, ...shape });
}

// A whisper: breath through vowel formants that drift, broken into syllables.
export function whisper(v, { at = 0, g = 1, len = 1.6, pan }) {
  const drift = (lo, hi) => [[0, rand.range(lo, hi)], [len, rand.range(lo, hi)]];
  v.noise({
    at, color: 'pink', g, pan,
    env: [[0, 0], [0.2, 1], [len - 0.3, 0.8], [len, 0]],
    am: { rate: rand.range(5, 7), depth: 0.8 },
    filter: hp(300),
    formants: [[drift(300, 800), 6, 1], [drift(900, 2200), 8, 0.7], [2800, 4, 0.3]],
  });
}
