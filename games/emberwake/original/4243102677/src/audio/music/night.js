// Night music on a sixteenth-note grid: a drone that is always there, then a pulse, taiko and a
// plucked ostinato that come in as the fighting builds. A blood moon adds a heartbeat and a choir;
// the boss night heavier drums and brass.
import { AH, brassStab, choirNote, heartbeat, ka, sawChord, taiko } from '../instruments.js';
import { logRange, rand } from '../rand.js';
import { D_YU, mtof, scaleNotes } from '../theory.js';
import { formantBank, lp, Voice } from '../voice.js';
import { Layer } from './layer.js';

// Each part's level into its layer.
const GAIN = { drone: 0.07, glass: 0.03, pulse: 0.35, taiko: 0.5, ka: 0.25, ostinato: 0.38, heartbeat: 0.55, choir: 0.55, brass: 0.5 };

// One bar of sixteenths: X a full stroke, x a lighter one.
const TAIKO = { plain: 'X.....x.X.......', turn: 'X..x..X.X.x.....', fill: 'X.x.XxX.X.xxXXXX' };
// Four bars each, in D minor: the second climbs from the octave, the third sits a fourth lower.
const OSTINATO = [
  [62, 62, 69, 62, 65, 62, 69, 67, 62, 62, 69, 62, 72, 69, 67, 65],
  [62, 74, 72, 69, 62, 72, 69, 67, 62, 69, 67, 65, 62, 67, 65, 64],
  [57, 62, 65, 62, 57, 62, 67, 65, 57, 62, 65, 69, 67, 65, 62, 60],
];
const ACCENTS = new Set([0, 3, 6, 8, 11, 14]); // 3+3+2 twice across the bar
const CHOIR = [[50, 53, 57], [46, 50, 53], [48, 52, 55]]; // Dm, B♭, C
const BRASS = [[38, 45, 50, 53], [34, 41, 46, 50], [36, 43, 48, 52]];
const GLASS = scaleNotes(D_YU, 74, 93);

export class NightMusic {
  constructor(ctx, out) {
    this.ctx = ctx;
    this.layers = {
      drone: new Layer(ctx, out, 0.4),
      pulse: new Layer(ctx, out, 0.15),
      taiko: new Layer(ctx, out, 0.25),
      ostinato: new Layer(ctx, out, 0.2),
      heartbeat: new Layer(ctx, out, 0.1),
      choir: new Layer(ctx, out, 0.45),
      brass: new Layer(ctx, out, 0.3),
    };
    // The whole choir sings one vowel through one formant bank.
    const vowel = new GainNode(ctx);
    this.layers.choir.through(vowel, formantBank(ctx, vowel, AH, (param, f) => { param.value = f; }));
    this.nextStep = Infinity;
  }

  // A night begins: set its tempo and start the grid from bar one, just past what is already scheduled.
  start(now, { night, boss }) {
    this.boss = boss;
    const bpm = boss ? 104 : 88 + 1.2 * Math.min(night, 10); // later nights press harder, up to the last
    this.bar = 240 / bpm;
    this.stepLength = this.bar / 16;
    this.nextStep = now + 0.3;
    this.index = 0;
  }

  schedule(now, until) {
    if (!Object.values(this.layers).some((layer) => layer.active(now))) return;
    if (this.nextStep < now) {
      // Late (the tab was busy): skip the missed steps but keep the grid where it was.
      const missed = Math.ceil((now - this.nextStep) / this.stepLength);
      this.nextStep += missed * this.stepLength;
      this.index += missed;
    }
    while (this.nextStep < until) {
      this.playStep(this.nextStep, this.index % 16, Math.floor(this.index / 16));
      this.nextStep += this.stepLength;
      this.index++;
    }
  }

  // Everything on sixteenth `s` of bar `bar`, starting at time t.
  playStep(t, s, bar) {
    const on = (name) => this.layers[name].active(t);
    if (s === 0 && bar % 4 === 0 && on('drone')) this.drone(t);
    if (s === 0 && on('drone') && rand.chance(0.3)) this.glass(t + rand.range(0, this.bar));
    if (s % 4 === 0 && on('pulse')) this.voice('pulse', t).tone({ type: 'triangle', f: [[0, 110], [0.06, 73.4]], g: GAIN.pulse, a: 0.003, d: 0.4 });
    if (on('taiko')) this.drums(t, s, bar);
    if (on('ostinato')) this.ostinato(t, s, bar);
    if ((s === 0 || s === 8) && on('heartbeat')) heartbeat(this.voice('heartbeat', t), { g: GAIN.heartbeat });
    if (s === 0 && bar % 3 === 0 && on('choir')) this.choir(t, bar / 3);
    if (bar % 2 === 0 && (s === 0 || s === 6) && on('brass')) {
      brassStab(this.voice('brass', t), { notes: BRASS[(bar / 2) % 3], g: GAIN.brass * (s === 0 ? 1 : 0.7), len: s === 0 ? 0.7 : 0.35 });
    }
  }

  voice(layer, t) {
    return new Voice(this.ctx, this.layers[layer].input, t);
  }

  // Four bars of low open fifths, swelling in under the last and filtered by a slow random sweep.
  drone(t) {
    const len = 4 * this.bar + 3.5;
    sawChord(this.voice('drone', t), {
      notes: [38, 45], g: GAIN.drone, spread: 7,
      env: [[0, 0], [3, 1], [len - 3.5, 0.9], [len, 0]],
      filter: lp([0, len / 2, len].map((at) => [at, logRange(180, 700)]), 6),
    });
  }

  // A faint glassy tone high above: two sines a few cents apart, beating slowly.
  glass(t) {
    const voice = this.voice('drone', t);
    const f = mtof(rand.pick(GLASS));
    for (const cents of [-4, 4]) voice.tone({ f: f * 2 ** (cents / 1200), g: GAIN.glass, env: [[0, 0], [1.5, 1], [4, 0]] });
  }

  drums(t, s, bar) {
    const pattern = bar % 8 === 7 ? TAIKO.fill : bar % 4 === 3 ? TAIKO.turn : TAIKO.plain;
    const voice = this.voice('taiko', t);
    if (pattern[s] !== '.') taiko(voice, { g: GAIN.taiko * (pattern[s] === 'X' ? 1 : 0.55), f0: this.boss ? 52 : 62 });
    else if (s === 4 || s === 12) ka(voice, { g: GAIN.ka });
    if (this.boss && s === 0) taiko(voice, { f0: 40, g: GAIN.taiko * 1.1, d: 1.2 }); // the big o-daiko under the downbeat
  }

  // Sixteenths on the pipa: accents ring, the notes between are palm-muted.
  ostinato(t, s, bar) {
    const midi = OSTINATO[Math.floor(bar / 4) % OSTINATO.length][s];
    const voice = this.voice('ostinato', t);
    if (ACCENTS.has(s)) voice.pluck({ midi, variant: 'pipa', g: GAIN.ostinato, len: 2 * this.stepLength });
    else voice.pluck({ midi, variant: 'mute', g: GAIN.ostinato * 0.6 });
  }

  // A chord held for three bars, one per `turn`.
  choir(t, turn) {
    const voice = this.voice('choir', t);
    for (const midi of CHOIR[turn % CHOIR.length]) choirNote(voice, { midi, g: GAIN.choir, len: 3 * this.bar + 2, attack: 1.5 });
  }
}
