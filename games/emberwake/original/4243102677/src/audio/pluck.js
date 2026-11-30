// Plucked strings by Karplus–Strong, rendered in JS into cached buffers. A DelayNode feedback loop
// cannot tune above ~344 Hz (its delay is at least one 128-frame render quantum), so each note is
// computed once per sample rate and played back from its buffer.
import { cached, monoBuffer, rms, white } from './buffers.js';
import { mtof } from './theory.js';

// t60: seconds for a 220 Hz string to fall 60 dB; higher strings ring shorter. cap: longest buffer.
// pick: pluck point as a fraction of the string, nearer the bridge sounds brighter.
// tone: brightness of the pluck noise (one-pole smoothing coefficient).
const VARIANTS = {
  zheng: { t60: 2.6, cap: 3.2, pick: 0.14, tone: 0.55 },
  zhengLow: { t60: 3.4, cap: 4, pick: 0.18, tone: 0.4 },
  pipa: { t60: 1.3, cap: 1.8, pick: 0.09, tone: 0.75 },
  mute: { t60: 0.22, cap: 0.4, pick: 0.12, tone: 0.3 },
};
// How hard every string is struck: the RMS of the first ATTACK seconds of every note. The pluck noise
// is random, and so is how much of it lands in the long-ringing low harmonics, so the finished note is
// scaled rather than the noise: otherwise some notes of a session would come out several dB louder than
// their neighbours, and high strings quieter than low ones.
const STRIKE = 0.21;
const ATTACK = 0.05;

export const pluckBuffer = (sampleRate, variant, midi) =>
  cached(sampleRate, `pluck:${variant}:${midi}`, () => renderString(sampleRate, VARIANTS[variant], mtof(midi)));

function renderString(sampleRate, { t60, cap, pick, tone }, freq) {
  const decay = t60 * (220 / freq) ** 0.4;
  const length = Math.round(sampleRate * Math.min(cap, decay));
  // The loop delay is the line length, plus half a sample for the averaging filter, plus the
  // fractional delay of a first-order allpass that tunes the string exactly.
  const period = sampleRate / freq;
  const size = Math.floor(period - 0.6);
  const frac = period - 0.5 - size;
  const c = (1 - frac) / (1 + frac);
  const loss = Math.min(0.9999, 10 ** (-3 / (freq * decay)));

  // Excitation: smoothed noise, combed at the pick point so the harmonics with a node there are missing.
  const noise = new Float32Array(size);
  let smooth = 0;
  for (let i = 0; i < size; i++) noise[i] = smooth += tone * (white() - smooth);
  const offset = Math.max(1, Math.round(pick * size));
  const line = noise.map((x, i) => x - noise[(i - offset + size) % size]);

  const out = new Float32Array(length);
  let prev = 0;
  let apIn = 0;
  let apOut = 0;
  for (let n = 0, i = 0; n < length; n++) {
    const x = line[i];
    out[n] = x;
    const averaged = 0.5 * (x + prev);
    prev = x;
    apOut = c * averaged + apIn - c * apOut;
    apIn = averaged;
    line[i] = loss * apOut;
    i = i + 1 === size ? 0 : i + 1;
  }
  // Strike the note to its loudness, and fade the tail so the buffer ends in silence.
  const strike = STRIKE / rms(out.subarray(0, Math.round(sampleRate * ATTACK)));
  const fade = Math.round(length * 0.1);
  for (let n = 0; n < length; n++) out[n] *= strike * Math.min(1, (length - 1 - n) / fade);
  return monoBuffer(sampleRate, out);
}
