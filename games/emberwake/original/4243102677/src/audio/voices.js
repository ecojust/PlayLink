// One-shot sound effects: placement relative to the listener, voice limits and slight random
// variation, so repeats never sound identical and fifty monsters stay a crowd instead of noise.
import { clamp } from '../core/math.js';
import { rand } from './rand.js';
import { place } from './space.js';
import { Voice } from './voice.js';

const MAX_VOICES = 24;
const LEAD = 0.01; // seconds; a voice starts just after now so none of its first events are already late
const RELEASE = 0.06; // seconds to fade out a stolen voice
const CENTRE = { gain: 1, send: 0 }; // a sound with no position: UI, stingers, the player's own body

export class VoicePool {
  constructor(ctx, bus) {
    this.ctx = ctx;
    this.bus = bus;
    this.listener = { x: 0, z: 0, yaw: 0 };
    this.entries = [];
    this.lastStart = new Map();
  }

  // Voices sounding now, not counting ones released and fading out.
  get count() {
    return this.live(this.ctx.currentTime).length;
  }

  // Returns the new Voice, or null when the sound was dropped (too soon, too far, or too quiet to
  // be worth a voice).
  play(name, sound, { x, z, volume = 1, pitch = 1 } = {}) {
    const now = this.ctx.currentTime;
    this.prune(now);
    if (now - (this.lastStart.get(name) ?? -Infinity) < sound.interval) return null;
    const spot = x === undefined ? CENTRE : place(this.listener, x, z, sound.range);
    if (!spot) return null;
    const live = this.live(now);
    const same = live.filter((entry) => entry.name === name);
    // Each extra copy of a sound adds less: ten hits read as a flurry, not as ten times louder.
    const level = (sound.gain * volume * spot.gain * vary(sound.jitter.volume)) / Math.sqrt(1 + 0.5 * same.length);
    if (same.length >= sound.cap) {
      this.release(same[0], now);
    } else if (live.length >= MAX_VOICES) {
      const score = (entry) => entry.level * remaining(entry, now);
      const victim = live.reduce((a, b) => (score(b) < score(a) ? b : a));
      if (score(victim) > level) return null;
      this.release(victim, now);
    }

    const input = new GainNode(this.ctx, { gain: level });
    const send = input.connect(new GainNode(this.ctx, { gain: sound.wet + spot.send }));
    send.connect(this.bus.wet);
    const tail = spot.pan === undefined
      ? input
      : input
        .connect(new BiquadFilterNode(this.ctx, { type: 'lowpass', frequency: spot.cutoff, Q: 0 }))
        .connect(new StereoPannerNode(this.ctx, { pan: spot.pan }));
    tail.connect(this.bus.dry);

    const voice = new Voice(this.ctx, input, now + LEAD, pitch * vary(sound.jitter.pitch));
    sound.play(voice);
    this.entries.push({ name, voice, input, tail, send, level, start: voice.t0, end: voice.end, released: false });
    this.lastStart.set(name, now);
    return voice;
  }

  live(now) {
    return this.entries.filter((entry) => !entry.released && entry.end > now);
  }

  release(entry, now) {
    entry.input.gain.setTargetAtTime(0, now, RELEASE / 6);
    entry.voice.stop(now + RELEASE);
    entry.end = now + RELEASE;
    entry.released = true;
  }

  // Forget voices that have finished, detaching their nodes from the buses.
  prune(now) {
    this.entries = this.entries.filter((entry) => {
      if (entry.end + 0.1 > now) return true;
      entry.tail.disconnect();
      entry.send.disconnect();
      return false;
    });
  }
}

const vary = (amount) => 1 + rand.range(-amount, amount);

// How much of a voice is still to come, 1 at its start and 0 at its end.
const remaining = (entry, now) => clamp((entry.end - now) / (entry.end - entry.start), 0, 1);
