// Player engine synthesis: a four-stroke V6 modelled event by event.
//
// Every firing adds an exhaust pressure pulse (difference of two exponentials,
// a constant share of the 720-degree cycle) plus turbulent flow noise to its
// bank's header pipe. The two headers and the collector are feedback combs, the
// result runs through body resonances and a load-dependent muffler, and intake
// roar, valvetrain tick, a firing-order sub tone and overrun pops are added on
// top. Cylinder-to-cylinder differences give the half-order growl of a real
// engine.
//
// Loaded as a standalone AudioWorklet module (see engineVoice.js): no imports.

const TAU = Math.PI * 2;
const FIRING = [0, 0.1671, 0.3329, 0.5012, 0.6662, 0.8339]; // position in the 720-degree cycle
const CYLINDER_GAIN = [1.0, 0.84, 0.95, 1.1, 0.88, 1.03];
const CYLINDERS = FIRING.length;
const REDLINE = 7200;

// k-rate parameters are read once per render quantum. Never feed an invalid
// value into the recursive pipe and filter state.
function boundedParameter(values, previous, max) {
  const value = values?.[0];
  return Number.isFinite(value) ? Math.max(0, Math.min(max, value)) : previous;
}

class Biquad {
  constructor() { this.b0 = 1; this.b1 = 0; this.b2 = 0; this.a1 = 0; this.a2 = 0; this.z1 = 0; this.z2 = 0; }

  set(type, frequency, q, gainDb = 0) {
    const w = TAU * Math.min(frequency, sampleRate * 0.45) / sampleRate;
    const cos = Math.cos(w);
    const alpha = Math.sin(w) / (2 * q);
    let b0; let b1; let b2; let a0; let a1; let a2;
    if (type === 'lowpass') {
      b0 = (1 - cos) / 2; b1 = 1 - cos; b2 = b0;
      a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha;
    } else if (type === 'highpass') {
      b0 = (1 + cos) / 2; b1 = -(1 + cos); b2 = b0;
      a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha;
    } else if (type === 'bandpass') {
      b0 = alpha; b1 = 0; b2 = -alpha;
      a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha;
    } else {
      const A = Math.pow(10, gainDb / 40);
      b0 = 1 + alpha * A; b1 = -2 * cos; b2 = 1 - alpha * A;
      a0 = 1 + alpha / A; a1 = -2 * cos; a2 = 1 - alpha / A;
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0;
    this.a1 = a1 / a0; this.a2 = a2 / a0;
    return this;
  }

  run(x) {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }
}

/** Feedback comb with a damping low-pass in the loop: an exhaust pipe. */
class Pipe {
  constructor(seconds, feedback, damping) {
    this.delay = Math.max(1, Math.round(seconds * sampleRate));
    this.buffer = new Float32Array(this.delay);
    this.index = 0;
    this.feedback = feedback;
    this.coefficient = 1 - Math.exp(-TAU * damping / sampleRate);
    this.low = 0;
  }

  run(x) {
    const echo = this.buffer[this.index];
    this.low += (echo - this.low) * this.coefficient;
    const y = x + this.feedback * this.low;
    this.buffer[this.index] = y;
    if (++this.index === this.delay) this.index = 0;
    return y;
  }
}

class HorizonEngine extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    const p = (name, defaultValue, maxValue) => ({ name, defaultValue, minValue: 0, maxValue, automationRate: 'k-rate' });
    return [p('rpm', 850, 12000), p('load', 0, 1), p('overrun', 0, 1), p('cut', 0, 1)];
  }

  constructor() {
    super();
    this.seed = 0x2f6b8e31;
    this.rpm = 850;
    this.load = 0;
    this.overrun = 0;
    this.cut = 0;

    // crank position in 720-degree cycles
    this.position = 0;
    this.cycle = 0;
    this.cylinder = 0;
    this.nextFiring = 0.01;
    this.flutter = 0;
    this.flutterTarget = 0;
    this.flutterCountdown = 0;

    // per-bank excitation envelopes: slow, fast and noise
    this.slow = [0, 0];
    this.fast = [0, 0];
    this.hiss = [0, 0];
    this.intakeSlow = 0;
    this.intakeFast = 0;
    this.tick = 0;
    this.pop = 0;
    this.popDecay = 0.99;
    this.popBank = 0;
    this.pulseScale = 1;

    this.headers = [new Pipe(0.00412, -0.42, 2600), new Pipe(0.00463, -0.42, 2400)];
    this.collector = new Pipe(0.00935, -0.3, 1400);
    this.bodyA = new Biquad().set('peaking', 96, 1.3, 5);
    this.bodyB = new Biquad().set('peaking', 245, 1.8, 3.5);
    this.bodyC = new Biquad().set('peaking', 540, 2.6, 4);
    this.bodyD = new Biquad().set('peaking', 1320, 2.2, 2.5);
    this.muffler = new Biquad().set('lowpass', 900, 0.75);
    this.rasp = new Biquad().set('highpass', 1500, 0.7);
    this.intake = new Biquad().set('bandpass', 450, 1.4);
    this.intakeHonk = new Biquad().set('bandpass', 980, 3.0);
    this.mechanical = new Biquad().set('bandpass', 3400, 1.1);
    this.popBand = new Biquad().set('bandpass', 1100, 0.9);
    this.dcIn = 0;
    this.dcOut = 0;
  }

  random() {
    let s = this.seed;
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    this.seed = s;
    return s / 4294967296;
  }

  fire(idle) {
    const j = this.cylinder;
    const bank = j & 1;
    const load = this.load;
    let strength = CYLINDER_GAIN[j] * (0.46 + 0.54 * load)
      * (1 + (this.random() - 0.5) * (0.12 + 0.34 * idle));

    if (this.overrun > 0.02) {
      // lift-off: irregular burning, and unburnt fuel popping in the exhaust
      if (this.random() < 0.55) strength *= 1 + (this.random() - 0.55) * 1.4 * this.overrun;
      if (this.random() < this.overrun * 0.085) {
        this.pop = Math.max(this.pop, (0.7 + this.random() * 1.7) * this.overrun);
        this.popDecay = Math.exp(-1 / (sampleRate * (0.0025 + this.random() * 0.011)));
        this.popBank = this.random() < 0.5 ? 0 : 1;
      }
    }
    if (this.cut > 0.01 && this.random() < this.cut) strength *= 0.14;
    if (this.rpm > REDLINE && this.random() < 0.6) strength *= 0.12; // rev limiter

    const kick = strength * this.pulseScale;
    this.slow[bank] += kick;
    this.fast[bank] += kick;
    this.hiss[bank] += strength * (0.3 + 0.7 * load);
    // intake strokes are spread evenly between the exhaust events
    this.intakeSlow += strength;
    this.intakeFast += strength;
    this.tick = Math.min(1.5, this.tick + 0.5 + this.random() * 0.5);

    if (++this.cylinder === CYLINDERS) { this.cylinder = 0; this.cycle++; }
    const wander = (this.random() - 0.5) * (0.0035 + 0.008 * idle);
    this.nextFiring = this.cycle + FIRING[this.cylinder] + wander;
  }

  process(inputs, outputs, parameters) {
    const output = outputs[0];
    if (!output?.[0]?.length) return true;
    const left = output[0];
    const right = output[1] || output[0];
    const n = left.length;
    const dt = n / sampleRate;

    const rpm0 = this.rpm;
    this.rpm += (boundedParameter(parameters.rpm, this.rpm, 12000) - this.rpm) * (1 - Math.exp(-dt / 0.028));
    this.load += (boundedParameter(parameters.load, this.load, 1) - this.load) * (1 - Math.exp(-dt / 0.045));
    this.overrun += (boundedParameter(parameters.overrun, this.overrun, 1) - this.overrun) * (1 - Math.exp(-dt / 0.08));
    this.cut += (boundedParameter(parameters.cut, this.cut, 1) - this.cut) * (1 - Math.exp(-dt / 0.012));

    const rpm = Math.max(300, this.rpm);
    const load = this.load;
    const revs = Math.min(1, Math.max(0, (rpm - 800) / 6200));
    const idle = Math.max(0, 1 - revs * 4.5);

    // pulse timing: a share of the cycle, sharper attack under load
    const cycleSeconds = 120 / rpm;
    const tauSlow = Math.min(0.015, Math.max(0.0011, cycleSeconds * 0.056));
    const tauFast = tauSlow * (0.22 - 0.13 * load);
    const slowDecay = Math.exp(-1 / (sampleRate * tauSlow));
    const fastDecay = Math.exp(-1 / (sampleRate * tauFast));
    const peakTime = Math.log(tauSlow / tauFast) * tauSlow * tauFast / (tauSlow - tauFast);
    this.pulseScale = 1 / (Math.exp(-peakTime / tauSlow) - Math.exp(-peakTime / tauFast));
    const hissDecay = Math.exp(-1 / (sampleRate * tauSlow * 0.6));
    const intakeTau = Math.max(0.002, cycleSeconds / CYLINDERS * 0.55);
    const intakeSlowDecay = Math.exp(-1 / (sampleRate * intakeTau));
    const intakeFastDecay = Math.exp(-1 / (sampleRate * intakeTau * 0.3));
    const tickDecay = Math.exp(-1 / (sampleRate * 0.0009));

    this.muffler.set('lowpass', 820 + 2000 * Math.pow(load, 1.3) + 2300 * revs * (0.35 + 0.65 * load), 0.8);
    this.intake.set('bandpass', 300 + rpm * 0.095 + load * 180, 1.5);
    this.intakeHonk.set('bandpass', 760 + rpm * 0.12, 3.2);
    this.popBand.set('bandpass', 420 + 700 * this.random(), 0.8);

    const noiseMix = 0.24 + 0.34 * idle + 0.5 * load * revs + 0.3 * this.overrun;
    const exhaustGain = 0.62 + 0.38 * load;
    const raspGain = 0.08 + 0.12 * idle + 0.32 * load * revs;
    const intakeGain = (0.05 + 0.9 * load * load) * (0.2 + 0.8 * revs);
    const mechGain = 0.045 + 0.05 * revs;
    const subGain = 0.06 + 0.08 * load + 0.05 * idle;
    const drive = 1.35 + 1.75 * load;
    const makeup = 1 / Math.tanh(drive * 0.7) * 0.7;
    const level = 0.36 * (0.56 + 0.44 * load) * (0.82 + 0.36 * revs + 0.3 * idle);
    const flutterDepth = 0.0025 + 0.011 * idle;

    for (let i = 0; i < n; i++) {
      const speed = rpm0 + (this.rpm - rpm0) * (i / n);
      if (--this.flutterCountdown <= 0) {
        this.flutterCountdown = 500 + (this.random() * 1500) | 0;
        this.flutterTarget = (this.random() * 2 - 1) * flutterDepth;
      }
      this.flutter += (this.flutterTarget - this.flutter) * 0.0016;
      this.position += speed * (1 + this.flutter) / (120 * sampleRate);
      while (this.position >= this.nextFiring) this.fire(idle);

      const noiseA = this.random() * 2 - 1;
      const noiseB = this.random() * 2 - 1;

      let a = this.slow[0] - this.fast[0] + noiseA * this.hiss[0] * noiseMix;
      let b = this.slow[1] - this.fast[1] + noiseB * this.hiss[1] * noiseMix;
      this.slow[0] *= slowDecay; this.slow[1] *= slowDecay;
      this.fast[0] *= fastDecay; this.fast[1] *= fastDecay;
      this.hiss[0] *= hissDecay; this.hiss[1] *= hissDecay;

      let crack = 0;
      if (this.pop > 0.001) {
        crack = this.popBand.run(noiseA) * this.pop * 1.7;
        if (this.popBank === 0) a += this.pop * noiseB * 0.5;
        else b += this.pop * noiseB * 0.5;
        this.pop *= this.popDecay;
      }

      const headerA = this.headers[0].run(a);
      const headerB = this.headers[1].run(b);
      let exhaust = this.collector.run(headerA + headerB);
      exhaust = this.bodyD.run(this.bodyC.run(this.bodyB.run(this.bodyA.run(exhaust))));
      const pipeNote = this.muffler.run(exhaust) + this.rasp.run(exhaust) * raspGain;

      const breath = this.intakeSlow - this.intakeFast;
      this.intakeSlow *= intakeSlowDecay;
      this.intakeFast *= intakeFastDecay;
      const inlet = noiseB * (0.3 + breath);
      const roar = this.intake.run(inlet) + this.intakeHonk.run(inlet) * 0.45 * load;

      const valves = this.mechanical.run(noiseA * this.tick);
      this.tick *= tickDecay;

      const sub = Math.sin(this.position * CYLINDERS * TAU) * subGain;

      let s = pipeNote * exhaustGain * 0.52 + roar * intakeGain * 0.5 + valves * mechGain + sub + crack;
      s = Math.tanh(s * drive * 0.7) * makeup;

      // DC blocker
      const clean = s - this.dcIn + 0.9955 * this.dcOut;
      this.dcIn = s;
      this.dcOut = clean;

      const side = (headerA - headerB) * 0.07;
      const l = Math.fround((clean + side) * level);
      const r = Math.fround((clean - side) * level);
      if (!Number.isFinite(l) || !Number.isFinite(r)) {
        // A recursive filter cannot recover from non-finite state. Silence the
        // remainder before it reaches the mixer and let the host replace us.
        left.fill(0, i);
        right.fill(0, i);
        this.port.postMessage('fallback');
        return false;
      }
      left[i] = l;
      right[i] = r;
    }

    if (this.position > 1024) {
      this.position -= 1024;
      this.nextFiring -= 1024;
      this.cycle -= 1024;
    }
    return true;
  }
}

registerProcessor('horizon-engine', HorizonEngine);
