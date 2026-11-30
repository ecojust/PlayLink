// Creatures heard now and then, somewhere around: birds by day, an owl at dusk, howls and whispers
// in the dark.
import { bird, howl, owl, whisper } from '../instruments.js';
import { rand } from '../rand.js';
import { Voice } from '../voice.js';

// Seconds between calls of each creature, per phase.
const GAPS = {
  day: { bird: [4, 12] },
  dusk: { bird: [15, 40], owl: [20, 45] },
  night: { owl: [40, 90], howl: [18, 45], whisper: [10, 25] },
  dawn: { bird: [1.5, 5] },
};
const CALLERS = {
  bird: (voice, pan) => bird(voice, { kind: rand.pick(['trill', 'whistle', 'warble']), g: 0.05, pan }),
  owl: (voice, pan) => owl(voice, { g: 0.06, pan }),
  howl: (voice, pan) => howl(voice, { g: 0.06, pan }),
  whisper: (voice, pan) => whisper(voice, { g: 0.7, len: rand.range(1.2, 2.2), pan }),
};
const SEND = 0.35;

export class Calls {
  constructor(ctx, out) {
    this.ctx = ctx;
    this.out = new GainNode(ctx);
    this.out.connect(out.dry);
    this.out.connect(new GainNode(ctx, { gain: SEND })).connect(out.wet);
    this.gaps = {}; // nothing calls before the first phase
    this.next = {};
  }

  // The first call of a phase comes a little sooner than the usual gap.
  setPhase(phase) {
    const now = this.ctx.currentTime;
    this.gaps = GAPS[phase];
    this.next = Object.fromEntries(Object.entries(this.gaps).map(([name, [lo, hi]]) => [name, now + rand.range(lo * 0.5, hi)]));
  }

  schedule(now, until) {
    for (const [name, [lo, hi]] of Object.entries(this.gaps)) {
      if (this.next[name] < now) this.next[name] = now;
      while (this.next[name] < until) {
        CALLERS[name](new Voice(this.ctx, this.out, this.next[name]), rand.range(-0.8, 0.8));
        this.next[name] += rand.range(lo, hi);
      }
    }
  }
}
