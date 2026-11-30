// Sample buffers computed in JS. AudioBuffers need no context, so they are cached per sample rate
// and shared by the live AudioContext and the offline check renders.
import { rand } from './rand.js';

const cache = new Map();

export function cached(sampleRate, key, make) {
  const id = `${sampleRate}:${key}`;
  if (!cache.has(id)) cache.set(id, make());
  return cache.get(id);
}

export const white = () => rand.next() * 2 - 1;

export function monoBuffer(sampleRate, data) {
  const buffer = new AudioBuffer({ length: data.length, sampleRate, numberOfChannels: 1 });
  buffer.copyToChannel(data, 0);
  return buffer;
}

export function rms(data) {
  let sum = 0;
  for (const x of data) sum += x * x;
  return Math.sqrt(sum / data.length);
}

function normalizePeak(data, target) {
  let peak = 0;
  for (const x of data) peak = Math.max(peak, Math.abs(x));
  for (let i = 0; i < data.length; i++) data[i] *= target / peak;
  return data;
}

function normalizeRms(data, target) {
  const scale = target / rms(data);
  for (let i = 0; i < data.length; i++) data[i] *= scale;
  return data;
}

// Equal-power crossfade of the overhang into the head, so the first `length` samples loop without a click.
function loopable(raw, length) {
  const fade = raw.length - length;
  const out = raw.slice(0, length);
  for (let i = 0; i < fade; i++) {
    const u = (Math.PI / 2) * (i / fade);
    out[i] = raw[i] * Math.sin(u) + raw[length + i] * Math.cos(u);
  }
  return out;
}

const NOISE = {
  white: (n) => Float32Array.from({ length: n }, white),
  // Paul Kellet's refined pink filter.
  pink(n) {
    const out = new Float32Array(n);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < n; i++) {
      const w = white();
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.016898;
      out[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
      b6 = w * 0.115926;
    }
    return out;
  },
  // Leaky integration: a deep rumble for wind, drones and impacts.
  brown(n) {
    const out = new Float32Array(n);
    let last = 0;
    for (let i = 0; i < n; i++) out[i] = last = (last + 0.02 * white()) / 1.02;
    return out;
  },
};

// Four seconds of seamless noise; voices start it at a random offset so repeats never line up.
export const noiseBuffer = (sampleRate, color) =>
  cached(sampleRate, `noise:${color}`, () => {
    const length = sampleRate * 4;
    const raw = NOISE[color](length + Math.round(sampleRate * 0.05));
    return monoBuffer(sampleRate, normalizeRms(loopable(raw, length), 0.35));
  });

// Stereo reverb impulse: decaying noise whose highs die faster than its lows, plus a few early reflections.
export const impulseBuffer = (sampleRate) =>
  cached(sampleRate, 'impulse', () => {
    const seconds = 2.2;
    const start = Math.round(sampleRate * 0.015); // pre-delay
    const length = start + Math.round(sampleRate * seconds);
    const buffer = new AudioBuffer({ length, sampleRate, numberOfChannels: 2 });
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c);
      let low = 0;
      for (let i = start; i < length; i++) {
        const t = (i - start) / sampleRate;
        const cutoff = 8000 * (1200 / 8000) ** (t / seconds);
        low += (1 - Math.exp((-2 * Math.PI * cutoff) / sampleRate)) * (white() - low);
        data[i] = low * 10 ** ((-3 * t) / seconds) * Math.min(1, t / 0.006);
      }
      for (let k = 0; k < 7; k++) {
        const at = start + Math.round(sampleRate * rand.range(0.004, 0.07));
        const amp = rand.range(0.3, 0.7) * (rand.chance(0.5) ? 1 : -1);
        for (let j = 0; j < 32; j++) data[at + j] += amp * (1 - j / 32) * white();
      }
    }
    return buffer;
  });

// Add a windowed burst into a looping buffer, wrapping around its end.
function addBurst(data, sampleRate, time, seconds, sample) {
  const first = Math.round(time * sampleRate);
  const count = Math.round(seconds * sampleRate);
  for (let i = 0; i < count; i++) data[(first + i) % data.length] += sample(i / count, (first + i) / sampleRate);
}

// One cricket, looped: chirps of 3–4 pulses near 4.6 kHz. Several copies at different rates make a field.
export const cricketBuffer = (sampleRate) =>
  cached(sampleRate, 'crickets', () => {
    const seconds = 2.2;
    const data = new Float32Array(Math.round(seconds * sampleRate));
    for (let t = rand.range(0, 0.1); t < seconds; t += rand.range(0.36, 0.5)) {
      const pulses = rand.int(3, 4);
      const freq = rand.range(4450, 4750);
      const amp = rand.range(0.6, 1);
      for (let p = 0; p < pulses; p++) {
        addBurst(data, sampleRate, t + p * 0.031, 0.018, (u, time) =>
          amp * Math.sin(Math.PI * u) ** 2 * Math.sin(2 * Math.PI * freq * (1 - 0.02 * u) * time));
      }
    }
    return monoBuffer(sampleRate, normalizePeak(data, 0.9));
  });

// Burning wood: a Poisson stream of tiny bright clicks, mostly faint with the odd loud snap.
export const crackleBuffer = (sampleRate) =>
  cached(sampleRate, 'crackle', () => {
    const seconds = 6;
    const data = new Float32Array(seconds * sampleRate);
    for (let t = 0; t < seconds; t += -Math.log(1 - rand.next()) / 24) {
      const amp = 0.08 + 0.92 * rand.next() ** 4;
      let prev = 0;
      addBurst(data, sampleRate, t, rand.range(0.0015, 0.006) * (0.5 + amp), (u) => {
        const x = white();
        const click = x - prev; // first difference brightens the click
        prev = x;
        return amp * Math.exp(-5 * u) * click;
      });
    }
    return monoBuffer(sampleRate, normalizePeak(data, 0.9));
  });
