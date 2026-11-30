// A voice is one sound: parts (tones, noise, FM, bells, plucks, grains) that start `at` seconds after
// the voice's t0 and all feed `out`. Frequencies scale with the voice's pitch; `end` is when the last
// part falls silent.
import { noiseBuffer } from './buffers.js';
import { startLoop } from './loop.js';
import { pluckBuffer } from './pluck.js';
import { logRange, rand } from './rand.js';

// Filter specs for a part's `filter`. WebAudio reads a lowpass or highpass Q as resonance in dB and a
// bandpass Q as centre frequency over bandwidth.
export const lp = (f, q = 0) => ({ type: 'lowpass', f, q });
export const hp = (f, q = 0) => ({ type: 'highpass', f, q });
export const bp = (f, q = 1) => ({ type: 'bandpass', f, q });

const HIGHEST_PARTIAL = 16000; // Hz; bell partials above this add nothing audible and could pass Nyquist

// Partials as [frequency ratio, level, decay scale, attack seconds].
const BELL = [[0.5, 0.35, 1.4], [1, 1, 1], [1.19, 0.3, 0.7], [1.5, 0.35, 0.6], [2, 0.5, 0.5], [2.74, 0.25, 0.35], [3.76, 0.15, 0.25], [5.4, 0.08, 0.15]];
// A struck bar: bright and pure, for magic and UI.
export const CHIME = [[1, 1, 1], [2.76, 0.32, 0.45], [5.4, 0.14, 0.22], [8.93, 0.05, 0.12]];
// A gong: inharmonic modes whose upper partials bloom in after the strike.
export const GONG = [[1, 1, 1, 0.005], [1.52, 0.6, 0.9, 0.05], [2.03, 0.5, 0.85, 0.12], [2.61, 0.45, 0.8, 0.25], [3.2, 0.35, 0.7, 0.4], [4.1, 0.3, 0.6, 0.55], [5.3, 0.22, 0.5, 0.7], [6.8, 0.15, 0.4, 0.8]];

// Parallel bandpasses, [[f, q, gain], ...], summed: the resonances of a throat or a body. `tune` sets
// each band's frequency param from its f, so a voice can glide it and a fixed bank can just set it.
export function formantBank(ctx, input, formants, tune) {
  const sum = new GainNode(ctx);
  for (const [f, q, gain] of formants) {
    const band = new BiquadFilterNode(ctx, { type: 'bandpass', Q: q });
    tune(band.frequency, f);
    input.connect(band).connect(new GainNode(ctx, { gain })).connect(sum);
  }
  return sum;
}

export class Voice {
  constructor(ctx, out, t0, pitch = 1) {
    this.ctx = ctx;
    this.out = out;
    this.t0 = t0;
    this.pitch = pitch;
    this.end = t0;
    this.sources = [];
  }

  tone({ at = 0, type = 'sine', f, detune = 0, vib, ...shape }) {
    const start = this.t0 + at;
    const osc = new OscillatorNode(this.ctx, { type, detune });
    glide(osc.frequency, f, start, this.pitch);
    const end = this.shape(osc, start, shape);
    if (vib) this.vibrato(osc.detune, start, end, vib);
    osc.start(start);
    this.track(osc, end);
  }

  noise({ at = 0, color = 'white', rate = 1, ...shape }) {
    const start = this.t0 + at;
    const source = startLoop(this.ctx, noiseBuffer(this.ctx.sampleRate, color), { rate: rate * this.pitch, at: start });
    this.track(source, this.shape(source, start, shape));
  }

  // Two-operator FM; the modulation index glides from `index` to `indexEnd` over the note.
  fm({ at = 0, f, ratio = 1, index = 1, indexEnd = index, ...shape }) {
    const start = this.t0 + at;
    const carrier = new OscillatorNode(this.ctx);
    const modulator = new OscillatorNode(this.ctx);
    const depth = new GainNode(this.ctx);
    glide(carrier.frequency, f, start, this.pitch);
    glide(modulator.frequency, f, start, this.pitch * ratio);
    modulator.connect(depth).connect(carrier.frequency);
    const end = this.shape(carrier, start, shape);
    const modHz = (typeof f === 'number' ? f : f[0][1]) * this.pitch * ratio;
    depth.gain.setValueAtTime(index * modHz, start);
    depth.gain.exponentialRampToValueAtTime(indexEnd * modHz, end);
    for (const osc of [carrier, modulator]) {
      osc.start(start);
      this.track(osc, end);
    }
  }

  // Additive bell: one decaying sine per partial.
  bell({ at = 0, f, g = 1, d = 1.5, partials = BELL, ...shape }) {
    for (const [ratio, level, decay, a = 0.002] of partials) {
      if (f * ratio * this.pitch > HIGHEST_PARTIAL) continue;
      this.tone({ at, f: f * ratio, g: g * level, d: d * decay, a, ...shape });
    }
  }

  // A Karplus–Strong string. `bend` is [[t, cents], ...] joined linearly; `len` cuts the ring short.
  pluck({ at = 0, midi, variant = 'zheng', g = 1, len = Infinity, bend, vib, ...shape }) {
    const start = this.t0 + at;
    const buffer = pluckBuffer(this.ctx.sampleRate, variant, midi);
    const source = new AudioBufferSourceNode(this.ctx, { buffer, playbackRate: this.pitch });
    if (bend) ramp(source.detune, bend, start);
    const length = Math.min(len, buffer.duration / this.pitch);
    const end = this.shape(source, start, { ...shape, g, env: [[0, 1], [length - 0.03, 1], [length, 0]] });
    if (vib) this.vibrato(source.detune, start, end, vib);
    source.start(start);
    this.track(source, end);
  }

  // n tiny filtered-noise bursts over `span` seconds, all on one source, gain and filter. skew > 1
  // crowds them toward the start; fade makes later ones quieter (debris settling).
  grains({ at = 0, span, n, g = 1, d = [0.005, 0.03], f = [800, 4000], q = 4, type = 'bandpass', color = 'white', skew = 1, fade = 0, pan }) {
    const start = this.t0 + at;
    const source = startLoop(this.ctx, noiseBuffer(this.ctx.sampleRate, color), { rate: this.pitch, at: start });
    const amp = new GainNode(this.ctx, { gain: 0 });
    const filter = new BiquadFilterNode(this.ctx, { type, Q: q });
    const offsets = Array.from({ length: n }, () => span * rand.next() ** skew).sort((a, b) => a - b);
    let when = -Infinity;
    for (const offset of offsets) {
      when = Math.max(start + offset, when + 0.002); // keeps each grain's automation after the last one's
      const level = g * (0.25 + 0.75 * rand.next() ** 2) * (1 - (fade * offset) / span);
      filter.frequency.setValueAtTime(logRange(f[0], f[1]) * this.pitch, when);
      amp.gain.setValueAtTime(0, when);
      amp.gain.linearRampToValueAtTime(level, when + 0.001);
      amp.gain.setTargetAtTime(0, when + 0.001, rand.range(d[0], d[1]) / 4);
    }
    this.connectOut(source.connect(amp).connect(filter), pan);
    this.track(source, when + d[1] * 1.5);
  }

  // Cut the voice short when it is stolen; its owner fades the output first.
  stop(t) {
    for (const source of this.sources) source.stop(t);
  }

  // source → drive → filters → formants → tremolo → envelope → pan → out. Returns when the part is silent.
  shape(source, start, { g = 1, a = 0.002, hold = 0, d = 0.3, env, filter, formants, drive, am, pan }) {
    const amp = new GainNode(this.ctx, { gain: 0 });
    const end = start + envelope(amp.gain, start, { g, a, hold, d, env });
    let node = source;
    if (drive) node = node.connect(new WaveShaperNode(this.ctx, { curve: driveCurve(drive), oversample: '2x' }));
    for (const spec of [filter ?? []].flat()) node = node.connect(this.biquad(spec, start));
    if (formants) node = formantBank(this.ctx, node, formants, (param, f) => glide(param, f, start, this.pitch));
    if (am) node = node.connect(this.tremolo(am, start, end));
    this.connectOut(node.connect(amp), pan);
    return end;
  }

  biquad({ type, f, q = 0.7, gain = 0 }, start) {
    const filter = new BiquadFilterNode(this.ctx, { type, Q: q, gain });
    glide(filter.frequency, f, start, this.pitch);
    return filter;
  }

  // Amplitude wobble: gain swings between 1 - depth and 1 at `rate` Hz.
  tremolo({ rate, depth }, start, end) {
    const gain = new GainNode(this.ctx, { gain: 1 - depth / 2 });
    const lfo = new OscillatorNode(this.ctx);
    glide(lfo.frequency, rate, start, 1);
    lfo.connect(new GainNode(this.ctx, { gain: depth / 2 })).connect(gain.gain);
    lfo.start(start);
    this.track(lfo, end);
    return gain;
  }

  // Pitch wobble of `depth` cents that fades in after `delay` seconds.
  vibrato(detune, start, end, { rate = 5.5, depth = 20, delay = 0 }) {
    const lfo = new OscillatorNode(this.ctx);
    glide(lfo.frequency, rate, start, 1);
    const amount = new GainNode(this.ctx, { gain: 0 });
    amount.gain.setValueAtTime(0, start + delay);
    amount.gain.linearRampToValueAtTime(depth, start + delay + 0.2);
    lfo.connect(amount).connect(detune);
    lfo.start(start);
    this.track(lfo, end);
  }

  connectOut(node, pan) {
    if (pan === undefined) node.connect(this.out);
    else node.connect(new StereoPannerNode(this.ctx, { pan })).connect(this.out);
  }

  // Stop a started source once its part is silent, and remember it so a stolen voice can be cut.
  track(source, end) {
    source.stop(end + 0.02);
    this.sources.push(source);
    this.end = Math.max(this.end, end);
  }
}

// A perc envelope (linear attack, optional hold, exponential fall to -60 dB over d) or explicit
// [[t, level], ...] breakpoints joined linearly; levels scale by g. Returns the envelope's length.
function envelope(param, start, { g, a, hold, d, env }) {
  if (env) {
    ramp(param, env.map(([t, level]) => [t, level * g]), start);
    return env.at(-1)[0];
  }
  param.setValueAtTime(0, start);
  param.linearRampToValueAtTime(g, start + a);
  param.setValueAtTime(g, start + a + hold);
  param.exponentialRampToValueAtTime(g / 1000, start + a + hold + d);
  return a + hold + d;
}

// A frequency given as a number, or as [[t, hz], ...] points joined by exponential glides.
function glide(param, f, start, scale) {
  if (typeof f === 'number') {
    param.setValueAtTime(f * scale, start);
    return;
  }
  param.setValueAtTime(f[0][1] * scale, start + f[0][0]);
  for (const [t, hz] of f.slice(1)) param.exponentialRampToValueAtTime(hz * scale, start + t);
}

// [[t, value], ...] joined linearly.
function ramp(param, points, start) {
  param.setValueAtTime(points[0][1], start + points[0][0]);
  for (const [t, value] of points.slice(1)) param.linearRampToValueAtTime(value, start + t);
}

const curves = new Map();

// tanh saturation of strength k, normalised so full scale stays full scale.
function driveCurve(k) {
  if (!curves.has(k)) {
    const curve = new Float32Array(1025);
    for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(k * (i / 512 - 1)) / Math.tanh(k);
    curves.set(k, curve);
  }
  return curves.get(k);
}
