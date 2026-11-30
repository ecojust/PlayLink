// The heart fire, which sits at the world origin (logic/fire.js): a low roar that flickers, a bed of
// crackle, and single pops that come faster the more fuel there is. It is placed for the listener by
// the same rule as every other sound.
import { crackleBuffer, noiseBuffer } from '../buffers.js';
import { rand } from '../rand.js';
import { crackle } from '../sfx/layers.js';
import { place } from '../space.js';
import { Voice } from '../voice.js';
import { startLoop } from '../loop.js';

const RANGE = 40; // metres the fire carries
const ROAR = 0.18;
const CRACKLE = 0.55;
const POP = 0.35;
const SEND = 0.1; // reverb send up close; distance adds more
const MOVE = 0.1; // seconds (time constant) to follow the listener
const SILENT = { gain: 0, pan: 0, cutoff: 1500, send: 0 }; // out of range

export class Campfire {
  constructor(ctx, out) {
    this.ctx = ctx;
    this.level = new GainNode(ctx, { gain: 0 });
    this.distance = new GainNode(ctx, { gain: 0 });
    this.air = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: SILENT.cutoff, Q: 0 });
    this.panner = new StereoPannerNode(ctx);
    this.send = new GainNode(ctx, { gain: SEND });
    this.level.connect(this.distance).connect(this.air).connect(this.panner).connect(out.dry);
    this.panner.connect(this.send).connect(out.wet);

    this.flicker = new GainNode(ctx);
    startLoop(ctx, noiseBuffer(ctx.sampleRate, 'brown'))
      .connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 400, Q: 0 }))
      .connect(this.flicker)
      .connect(new GainNode(ctx, { gain: ROAR }))
      .connect(this.level);
    startLoop(ctx, crackleBuffer(ctx.sampleRate))
      .connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: 1200, Q: 0 }))
      .connect(new GainNode(ctx, { gain: CRACKLE }))
      .connect(this.level);

    this.fuel = 0;
    this.spot = SILENT;
    this.nextFlicker = 0;
    this.nextPop = 0;
    this.setListener({ x: 0, z: 0, yaw: 0 });
  }

  // fuel: 0 (out) to 1 (full). Tiny changes are skipped so the game can call this every frame.
  setLevel(fuel) {
    if (Math.abs(fuel - this.fuel) < 0.01 && (fuel > 0) === (this.fuel > 0)) return;
    this.fuel = fuel;
    this.level.gain.setTargetAtTime(Math.sqrt(fuel), this.ctx.currentTime, 0.3);
  }

  setListener(listener) {
    const spot = place(listener, 0, 0, RANGE) ?? SILENT;
    if (Math.abs(spot.gain - this.spot.gain) < 0.01 && Math.abs(spot.pan - this.spot.pan) < 0.01) return;
    const now = this.ctx.currentTime;
    this.distance.gain.setTargetAtTime(spot.gain, now, MOVE);
    this.panner.pan.setTargetAtTime(spot.pan, now, MOVE);
    this.air.frequency.setTargetAtTime(spot.cutoff, now, MOVE);
    this.send.gain.setTargetAtTime(SEND + spot.send, now, MOVE);
    this.spot = spot;
  }

  schedule(now, until) {
    if (this.nextFlicker < now) this.nextFlicker = now;
    while (this.nextFlicker < until) {
      this.flicker.gain.setTargetAtTime(rand.range(0.5, 1.2), this.nextFlicker, 0.06);
      this.nextFlicker += rand.range(0.08, 0.35);
    }
    if (this.nextPop < now) this.nextPop = now;
    while (this.nextPop < until) {
      crackle(new Voice(this.ctx, this.level, this.nextPop), { span: 0.03, n: rand.int(1, 3), g: POP });
      this.nextPop += -Math.log(1 - rand.next()) / (0.4 + 2.5 * this.fuel); // a Poisson stream of pops
    }
  }
}
