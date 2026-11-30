// The daytime melody: a guzheng improvising in phrases. Motifs come back shifted and varied, lines
// move mostly by step and lean toward home, phrases settle on long notes and long breaths come
// between groups of them. This only chooses notes; DayMusic plays them.
import { rand } from '../rand.js';
import { D_GONG, D_YU, scaleNotes } from '../theory.js';

const BEAT = 60 / 70; // seconds: an unhurried walking pace

// notes: the strings the melody uses. home: the note it gravitates to. rest: seconds between
// phrases; breath: a long silence every `breathEvery` phrases. length: notes per phrase.
// g: loudness. gliss: chance a phrase opens with a sweep across the strings.
const MODES = {
  day: { notes: scaleNotes(D_GONG, 62, 86), home: 74, rest: [2, 6], breath: [14, 28], breathEvery: [4, 7], length: [3, 7], g: 1, gliss: 0.06 },
  dusk: { notes: scaleNotes(D_YU, 50, 74), home: 62, rest: [4, 9], breath: [18, 30], breathEvery: [3, 5], length: [3, 5], g: 0.9, gliss: 0 },
};

const CELLS = [[1, 1], [0.5, 0.5, 1], [1.5, 0.5], [2], [0.5, 0.5, 0.5, 0.5], [1, 0.5, 0.5], [0.75, 0.25, 1], [3]]; // rhythms in beats
const STEPS = [[1, 3], [-1, 3], [2, 1], [-2, 1], [3, 0.4], [-3, 0.4], [0, 0.6]]; // [scale steps, weight]
const RECALL = 0.45; // chance a phrase reuses a recent motif
const MOTIFS_KEPT = 4;
const CADENCE = 0.7; // chance a phrase ends on D or A rather than wherever the line took it

export class Melody {
  constructor() {
    this.motifs = []; // [{ steps, beats, uses, life }], oldest first; kept across modes, so dusk echoes the day
    this.setMode('day');
  }

  setMode(name) {
    if (this.mode === MODES[name]) return;
    this.mode = MODES[name];
    this.home = this.mode.notes.indexOf(this.mode.home);
    this.cadences = this.mode.notes.flatMap((midi, i) => ([0, 7].includes((midi - 2) % 12) ? [i] : []));
    this.degree = this.home;
    this.untilBreath = rand.int(...this.mode.breathEvery);
  }

  // The next phrase: its notes timed in seconds from its start, how long it lasts, the rest after it,
  // and whether it opens with a glissando or a low bass string.
  next() {
    const { mode } = this;
    const motif = this.motifs.length > 0 && rand.chance(RECALL) ? this.recall() : this.invent();
    const degrees = this.line(motif.steps);
    this.degree = degrees.at(-1);
    const beat = BEAT * rand.range(0.92, 1.08); // rubato: every phrase breathes at its own pace
    let time = 0;
    const notes = degrees.map((degree, i) => {
      const beats = motif.beats[i];
      const note = {
        time: i === 0 ? 0 : time + rand.range(-0.015, 0.015),
        midi: mode.notes[degree],
        len: Math.max(beats * beat * 1.5, 0.6),
        g: mode.g * (0.7 + 0.3 * Math.sin((Math.PI * (i + 0.5)) / degrees.length)) * rand.range(0.9, 1.1),
        ...this.ornament(degree, beats, i),
      };
      time += beats * beat;
      return note;
    });
    return { notes, length: time, rest: this.rest(), gliss: rand.chance(mode.gliss), bass: rand.chance(0.35) };
  }

  // A recent motif, shifted and with one interval changed, so themes return but never exactly.
  recall() {
    const motif = rand.pick(this.motifs);
    if (++motif.uses >= motif.life) this.motifs.splice(this.motifs.indexOf(motif), 1);
    const steps = [...motif.steps];
    steps[0] += rand.int(-2, 2); // the first step sets where the whole motif sits
    if (steps.length > 1 && rand.chance(0.5)) steps[rand.int(1, steps.length - 1)] += rand.pick([-1, 1]);
    return { steps, beats: motif.beats };
  }

  // A new motif: a rhythm chained from cells and a line of steps that leans toward home.
  invent() {
    const count = rand.int(...this.mode.length);
    const beats = [];
    while (beats.length < count) beats.push(...rand.pick(CELLS));
    beats.length = count;
    beats[count - 1] = rand.range(2, 3); // phrases settle on a long note
    const steps = [];
    let degree = this.degree;
    for (let i = 0; i < count; i++) {
      const step = this.step(degree);
      steps.push(step);
      degree = this.move(degree, step);
    }
    this.motifs.push({ steps, beats, uses: 0, life: rand.int(3, 5) });
    if (this.motifs.length > MOTIFS_KEPT) this.motifs.shift();
    return { steps, beats };
  }

  // One step of the line: mostly to a neighbouring string, sometimes a leap; pulled home when far off.
  step(degree) {
    const away = degree - this.home;
    return rand.weighted(STEPS.map(([step, weight]) => ({
      value: step,
      weight: Math.abs(away) > 2 && Math.sign(step) === -Math.sign(away) ? weight * 2 : weight,
    })));
  }

  // A step that would run off the strings turns back instead.
  move(degree, step) {
    const to = degree + step;
    return to < 0 || to >= this.mode.notes.length ? degree - step : to;
  }

  // The phrase's degrees from its steps, starting from the last note played.
  line(steps) {
    const degrees = [];
    let degree = this.degree;
    for (const step of steps) degrees.push((degree = this.move(degree, step)));
    if (rand.chance(CADENCE)) degrees[degrees.length - 1] = this.nearestCadence(degrees.at(-1));
    return degrees;
  }

  nearestCadence(degree) {
    return this.cadences.reduce((best, c) => (Math.abs(c - degree) < Math.abs(best - degree) ? c : best));
  }

  // Guzheng ornaments: a grace note from the string above, a bend up into the note (pressing the
  // string behind the bridge), and vibrato (揉弦) on long notes.
  ornament(degree, beats, i) {
    const { notes } = this.mode;
    const midi = notes[degree];
    const grace = i > 0 && degree + 1 < notes.length && rand.chance(0.18);
    return {
      grace: grace ? notes[degree + 1] : null,
      bend: !grace && beats >= 1 && notes.includes(midi - 2) && rand.chance(0.12),
      vib: beats >= 1.5 && rand.chance(0.6) ? { rate: rand.range(5, 6), depth: rand.range(18, 30), delay: 0.25 } : null,
    };
  }

  // Seconds of silence after a phrase; every few phrases the player sits back for a long breath.
  rest() {
    if (--this.untilBreath > 0) return rand.range(...this.mode.rest);
    this.untilBreath = rand.int(...this.mode.breathEvery);
    return rand.range(...this.mode.breath);
  }
}
