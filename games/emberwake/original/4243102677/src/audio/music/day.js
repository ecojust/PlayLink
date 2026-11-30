// Day and dusk music: a guzheng improvising over a slow pad. At dusk the melody drops into the minor
// mode and plays less, and a darker, lower pad takes over.
import { gliss, sawChord } from '../instruments.js';
import { logRange, rand } from '../rand.js';
import { lp, Voice } from '../voice.js';
import { Layer } from './layer.js';
import { Melody } from './melody.js';

const MELODY_GAIN = 0.75;

// chords: MIDI notes. span: seconds each chord holds before the next swells in over it.
// cutoff: the range each note's filter wanders in. g: each note's level; the low dusk pad needs more
// to sound as present.
const PADS = {
  day: { chords: [[50, 57, 64], [47, 54, 62], [52, 59, 66], [45, 52, 59]], span: [10, 14], cutoff: [500, 900], g: 0.056 },
  dusk: { chords: [[38, 45, 53], [34, 41, 50]], span: [9, 12], cutoff: [350, 600], g: 0.075 },
};

// Chords one after another, never the same twice running, each fading in over the last.
class Pad {
  constructor(ctx, layer, { chords, span, cutoff, g }) {
    this.ctx = ctx;
    this.layer = layer;
    this.chords = chords;
    this.span = span;
    this.cutoff = cutoff;
    this.g = g;
    this.chord = rand.pick(chords);
    this.next = 0;
  }

  schedule(now, until) {
    if (!this.layer.active(now)) return;
    if (this.next < now) this.next = now + 0.1;
    while (this.next < until) {
      this.chord = rand.pick(this.chords.filter((chord) => chord !== this.chord));
      const span = rand.range(...this.span);
      const len = span + 3.5;
      const voice = new Voice(this.ctx, this.layer.input, this.next);
      for (const midi of this.chord) {
        sawChord(voice, {
          notes: [midi], g: this.g, spread: 5,
          env: [[0, 0], [2.5, 1], [span, 0.8], [len, 0]],
          filter: lp([[0, logRange(...this.cutoff)], [len, logRange(...this.cutoff)]]),
        });
      }
      this.next += span;
    }
  }
}

export class DayMusic {
  constructor(ctx, out) {
    this.ctx = ctx;
    this.layers = { melody: new Layer(ctx, out, 0.35), dayPad: new Layer(ctx, out, 0.4), duskPad: new Layer(ctx, out, 0.4) };
    // The instrument's body: warm low mids, less box, a little presence, no fizz.
    const body = [
      new BiquadFilterNode(ctx, { type: 'peaking', frequency: 250, Q: 1, gain: 3 }),
      new BiquadFilterNode(ctx, { type: 'peaking', frequency: 1200, Q: 1, gain: -2 }),
      new BiquadFilterNode(ctx, { type: 'peaking', frequency: 3000, Q: 1, gain: 2 }),
      new BiquadFilterNode(ctx, { type: 'highshelf', frequency: 7000, gain: -4 }),
    ];
    body.reduce((from, to) => from.connect(to));
    this.layers.melody.through(body[0], body.at(-1));
    this.pads = { day: new Pad(ctx, this.layers.dayPad, PADS.day), dusk: new Pad(ctx, this.layers.duskPad, PADS.dusk) };
    this.melody = new Melody();
    this.mode = 'day';
    this.nextPhrase = 0;
  }

  setMode(mode) {
    this.mode = mode;
    this.melody.setMode(mode);
  }

  // Hold the melody back until `time`, e.g. to let the dawn cue ring out first.
  startMelody(time) {
    this.nextPhrase = time;
  }

  schedule(now, until) {
    for (const pad of Object.values(this.pads)) pad.schedule(now, until);
    if (!this.layers.melody.active(now)) return;
    // Coming back after a silence, let the pad swell before the first phrase.
    if (this.nextPhrase < now) this.nextPhrase = now + rand.range(1.5, 3);
    while (this.nextPhrase < until) this.nextPhrase += this.playPhrase(this.nextPhrase);
  }

  // Play one phrase from `t`; returns the seconds until the next one.
  playPhrase(t) {
    const phrase = this.melody.next();
    const voice = new Voice(this.ctx, this.layers.melody.input, t);
    const lead = phrase.gliss ? 0.3 : 0;
    const first = phrase.notes[0].midi;
    if (phrase.gliss) gliss(voice, { from: first - 12, to: first - 1, g: 0.35 * MELODY_GAIN });
    if (phrase.bass) {
      let root = this.pads[this.mode].chord[0];
      while (root < 45) root += 12;
      voice.pluck({ at: lead, midi: root, variant: 'zhengLow', g: 0.7 * MELODY_GAIN });
    }
    for (const note of phrase.notes) {
      const at = lead + note.time;
      const g = note.g * MELODY_GAIN;
      if (note.grace) voice.pluck({ at: at - 0.07, midi: note.grace, g: g / 2, len: 0.2 });
      // A bend plays the string a tone below and presses it up into the note.
      const string = note.bend ? { midi: note.midi - 2, bend: [[0, 0], [0.12, 200]] } : { midi: note.midi };
      voice.pluck({ at, ...string, g, len: note.len, vib: note.vib });
    }
    return lead + phrase.length + phrase.rest;
  }
}
