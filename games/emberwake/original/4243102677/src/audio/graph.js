// The mix: sfx, music and ambience buses into a master gain, then a limiter and a soft ceiling to the
// speakers. Each bus has a dry output and a send into one shared reverb, so one volume control scales
// both.
import { impulseBuffer } from './buffers.js';

export const DEFAULT_VOLUMES = { master: 0.8, music: 0.5, sfx: 0.8, ambience: 0.6 };
export const BUS_NAMES = ['sfx', 'music', 'ambience'];

const REVERB_RETURN = 0.5;
const VOLUME_GLIDE = 0.03; // seconds; smooths slider moves without zipper noise
const CEILING = 0.98; // no sample ever goes past this
const SHOULDER = 0.8; // samples below this pass the ceiling untouched

export class MixGraph {
  constructor(ctx) {
    this.ctx = ctx;
    this.master = new GainNode(ctx, { gain: DEFAULT_VOLUMES.master });
    // Transparent below -6 dBFS; above it, a fast soft-knee ratio that keeps pile-ups off the ceiling.
    // The compressor lets the odd transient through before it reacts; the ceiling rounds those off.
    const limiter = new DynamicsCompressorNode(ctx, { threshold: -6, knee: 6, ratio: 12, attack: 0.002, release: 0.2 });
    const ceiling = new WaveShaperNode(ctx, { curve: ceilingCurve() });
    this.master.connect(limiter).connect(ceiling).connect(ctx.destination);
    const reverb = new ConvolverNode(ctx, { buffer: impulseBuffer(ctx.sampleRate) });
    reverb.connect(new GainNode(ctx, { gain: REVERB_RETURN })).connect(this.master);
    this.buses = {};
    for (const name of BUS_NAMES) {
      const bus = { dry: new GainNode(ctx, { gain: DEFAULT_VOLUMES[name] }), wet: new GainNode(ctx, { gain: DEFAULT_VOLUMES[name] }) };
      bus.dry.connect(this.master);
      bus.wet.connect(reverb);
      this.buses[name] = bus;
    }
  }

  setVolume(name, value) {
    const gains = name === 'master' ? [this.master] : [this.buses[name].dry, this.buses[name].wet];
    for (const node of gains) node.gain.setTargetAtTime(value, this.ctx.currentTime, VOLUME_GLIDE);
  }
}

// Straight through below the shoulder, then a tanh bend that flattens out under the ceiling.
function ceilingCurve() {
  const points = 4097;
  const room = CEILING - SHOULDER;
  return Float32Array.from({ length: points }, (_, i) => {
    const x = (2 * i) / (points - 1) - 1;
    const over = Math.abs(x) - SHOULDER;
    return over <= 0 ? x : Math.sign(x) * (SHOULDER + room * Math.tanh(over / room));
  });
}
