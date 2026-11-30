// The steady beds under everything: wind, leaves, crickets and a low night rumble, crossfaded by the
// phase of the day. Wind and leaves swell and ebb in random gusts.
import { cricketBuffer, noiseBuffer } from '../buffers.js';
import { rand } from '../rand.js';
import { startLoop } from '../loop.js';

// Each bed's level per phase, scaled by MIX.
const LEVELS = {
  day: { wind: 0.8, leaves: 0.6, crickets: 0, rumble: 0 },
  dusk: { wind: 0.7, leaves: 0.35, crickets: 0.55, rumble: 0.3 },
  night: { wind: 0.55, leaves: 0.12, crickets: 0.4, rumble: 0.8 },
  dawn: { wind: 0.6, leaves: 0.45, crickets: 0.15, rumble: 0 },
};
// The beds balanced against each other at level 1.
const MIX = { wind: 0.25, leaves: 0.23, crickets: 0.2, rumble: 0.14 };
const FADE = 1; // seconds (time constant) of a change of phase
const GUST_EVERY = [1.5, 4]; // seconds between changes in the wind

export class Beds {
  constructor(ctx, out) {
    this.ctx = ctx;
    this.gusts = []; // [{ next, params: [[AudioParam, lo, hi], ...] }]
    this.gains = {};
    for (const [name, build] of Object.entries({ wind, leaves, crickets, rumble })) {
      this.gains[name] = new GainNode(ctx, { gain: 0 });
      this.gains[name].connect(out.dry);
      build(ctx, this.gains[name], this.gusts);
    }
  }

  setPhase(phase) {
    const now = this.ctx.currentTime;
    for (const [name, gain] of Object.entries(this.gains)) gain.gain.setTargetAtTime(LEVELS[phase][name] * MIX[name], now, FADE);
  }

  // Each gust stream picks a new strength every few seconds, and its params glide there within [lo, hi].
  schedule(now, until) {
    for (const gust of this.gusts) {
      if (gust.next < now) gust.next = now;
      while (gust.next < until) {
        const span = rand.range(...GUST_EVERY);
        const strength = rand.range(0.2, 1);
        for (const [param, lo, hi] of gust.params) param.setTargetAtTime(lo + (hi - lo) * strength, gust.next, span / 3);
        gust.next += span;
      }
    }
  }
}

// Brown noise in two bands, the low one on the left and the higher on the right, gusting apart.
function wind(ctx, out, gusts) {
  for (const [f, pan] of [[350, -0.5], [800, 0.5]]) {
    const band = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: f, Q: 0.8 });
    const gust = new GainNode(ctx, { gain: 0.6 });
    startLoop(ctx, noiseBuffer(ctx.sampleRate, 'brown')).connect(band).connect(gust).connect(new StereoPannerNode(ctx, { pan })).connect(out);
    gusts.push({ next: 0, params: [[gust.gain, 0.4, 1], [band.frequency, f * 0.8, f * 1.3]] });
  }
}

// A high hiss either side whose level flutters with slow noise and rises with its own gusts.
function leaves(ctx, out, gusts) {
  for (const pan of [-0.6, 0.6]) {
    const rustle = new GainNode(ctx, { gain: 0.4 });
    startLoop(ctx, noiseBuffer(ctx.sampleRate, 'brown'), { rate: 0.12 }).connect(new GainNode(ctx, { gain: 1.1 })).connect(rustle.gain);
    const gust = new GainNode(ctx, { gain: 0.5 });
    startLoop(ctx, noiseBuffer(ctx.sampleRate, 'white'))
      .connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: 3000, Q: 0 }))
      .connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 9000, Q: 0 }))
      .connect(rustle)
      .connect(gust)
      .connect(new StereoPannerNode(ctx, { pan }))
      .connect(out);
    gusts.push({ next: 0, params: [[gust.gain, 0.1, 1]] });
  }
}

// One chirping insect looped three times at slightly different rates across the field.
function crickets(ctx, out) {
  for (const pan of [-0.7, 0.2, 0.8]) {
    startLoop(ctx, cricketBuffer(ctx.sampleRate), { rate: rand.range(0.93, 1.07) }).connect(new StereoPannerNode(ctx, { pan })).connect(out);
  }
}

// The dark's low rumble.
function rumble(ctx, out) {
  startLoop(ctx, noiseBuffer(ctx.sampleRate, 'brown')).connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 170, Q: 0 })).connect(out);
}
