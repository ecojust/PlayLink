// Dawn: the night's tension resolves into one warm chord and a rising run on the guzheng.
import { sawChord } from '../instruments.js';
import { lp, Voice } from '../voice.js';
import { Layer } from './layer.js';

const CHORD = [50, 57, 62, 66, 71, 76]; // D6/9, open voiced
const RUN = [62, 64, 66, 69, 71, 74];

export class DawnCue {
  constructor(ctx, out) {
    this.ctx = ctx;
    this.layer = new Layer(ctx, out, 0.45);
    this.layer.fade(1, 0.01);
  }

  play(t) {
    const voice = new Voice(this.ctx, this.layer.input, t);
    sawChord(voice, {
      notes: CHORD, g: 0.03, spread: 6,
      env: [[0, 0], [1.5, 1], [3.5, 0.7], [6, 0]],
      filter: lp([[0, 300], [1.5, 1400], [6, 400]]),
    });
    RUN.forEach((midi, i) => voice.pluck({ at: 1 + i * 0.2, midi, g: 0.5 }));
    for (const midi of [74, 81]) voice.pluck({ at: 2.4, midi, g: 0.45 });
  }
}
