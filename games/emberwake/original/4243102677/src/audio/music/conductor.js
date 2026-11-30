// The score: crossfades the music's layers from the phase of the day, the danger around the player
// and the kind of night, and ducks everything under stingers.
import { clamp, smoothstep } from '../../core/math.js';
import { rand } from '../rand.js';
import { DawnCue } from './dawn.js';
import { DayMusic } from './day.js';
import { NightMusic } from './night.js';

const CROSSFADE = 1; // seconds: the time constant of every layer fade, so a change takes about 3 s
const RISE = 0.5; // intensity per second while danger grows: the drums come in quickly
const FALL = 0.08; // intensity per second as it passes: they linger for a while after a fight
const DUCK_ATTACK = 0.08; // seconds (time constant)
const DUCK_RELEASE = 0.8;

export class Conductor {
  constructor(ctx, bus) {
    this.ctx = ctx;
    this.ducked = [new GainNode(ctx), new GainNode(ctx)];
    this.ducked[0].connect(bus.dry);
    this.ducked[1].connect(bus.wet);
    const out = { dry: this.ducked[0], wet: this.ducked[1] };
    this.day = new DayMusic(ctx, out);
    this.night = new NightMusic(ctx, out);
    this.dawn = new DawnCue(ctx, out);
    this.layers = { ...this.day.layers, ...this.night.layers };
    this.phase = null;
    this.flags = { night: 0, boss: false, bloodMoon: false };
    this.intensity = 0;
    this.target = 0;
    this.last = ctx.currentTime;
    this.duckAmount = 0;
    this.duckUntil = -Infinity;
  }

  setPhase(phase, { night = 0, boss = false, bloodMoon = false } = {}) {
    const was = { phase: this.phase, ...this.flags };
    if (phase === was.phase && night === was.night && boss === was.boss && bloodMoon === was.bloodMoon) return;
    const now = this.ctx.currentTime;
    if (phase === 'night' && (was.phase !== 'night' || night !== was.night || boss !== was.boss)) this.night.start(now, { night, boss });
    if (phase === 'dawn' && was.phase !== 'dawn') {
      this.dawn.play(now + 0.3);
      this.day.startMelody(now + rand.range(12, 16));
    }
    if (phase === 'day' || phase === 'dusk') this.day.setMode(phase);
    this.phase = phase;
    this.flags = { night, boss, bloodMoon };
    this.mix();
  }

  setIntensity(value) {
    this.target = value;
  }

  // Every layer's level for the phase, the kind of night and the current intensity.
  mix() {
    const { phase, intensity } = this;
    const { boss, bloodMoon } = this.flags;
    const night = phase === 'night';
    const levels = {
      melody: phase === 'day' ? 1 : phase === 'dusk' ? 0.75 : 0,
      dayPad: phase === 'day' ? 1 : 0,
      duskPad: phase === 'dusk' ? 1 : 0,
      drone: night ? 1 : 0,
      pulse: night ? smoothstep(0.3, 0.5, intensity) : 0,
      taiko: night ? Math.max(boss ? 0.8 : 0, smoothstep(0.35, 0.55, intensity)) : 0,
      ostinato: night ? smoothstep(0.75, 1, intensity) : 0,
      heartbeat: night && bloodMoon ? 1 : 0,
      choir: night && bloodMoon ? 1 : 0,
      brass: night && boss ? 1 : 0,
    };
    for (const [name, level] of Object.entries(levels)) this.layers[name].fade(level, CROSSFADE);
  }

  schedule(now, until) {
    const dt = now - this.last;
    this.last = now;
    this.intensity += clamp(this.target - this.intensity, -FALL * dt, RISE * dt);
    this.mix();
    this.day.schedule(now, until);
    this.night.schedule(now, until);
  }

  // Pull the music down by `amount` for `time` seconds under a stinger, then let it swell back.
  // Overlapping ducks keep the deepest amount and the latest end.
  duck(amount, time) {
    const now = this.ctx.currentTime;
    if (now > this.duckUntil) this.duckAmount = 0;
    this.duckAmount = Math.max(this.duckAmount, amount);
    this.duckUntil = Math.max(this.duckUntil, now + time);
    for (const node of this.ducked) {
      node.gain.cancelScheduledValues(now);
      node.gain.setTargetAtTime(1 - this.duckAmount, now, DUCK_ATTACK);
      node.gain.setTargetAtTime(1, this.duckUntil, DUCK_RELEASE);
    }
  }
}
