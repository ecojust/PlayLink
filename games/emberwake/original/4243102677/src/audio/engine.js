// The game's sound, one object from the first frame. Browsers start audio only from a user gesture,
// so until unlock() the setters just remember their latest values, which unlock() applies; sounds
// played before then are dropped.
import { AudioCore } from './core.js';
import { BUS_NAMES } from './graph.js';
import { SOUNDS } from './sfx/index.js';

export { SOUND_NAMES } from './sfx/index.js';

const PHASES = ['day', 'dusk', 'night', 'dawn'];
const VOLUMES = ['master', ...BUS_NAMES];
const TICK = 50; // ms between scheduling passes; the core's lookahead rides over late ones

export class AudioEngine {
  constructor() {
    this.core = null;
    this.pending = new Map(); // setting → [method, args], the latest call before unlock
  }

  // Call from a user gesture. Safe to call again: it resumes the context.
  unlock() {
    if (!this.core) {
      const ctx = new AudioContext({ latencyHint: 'interactive' });
      this.core = new AudioCore(ctx);
      for (const [method, args] of this.pending.values()) this.core[method](...args);
      this.pending.clear();
      setInterval(() => this.core.tick(), TICK);
      document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()));
    }
    return this.core.ctx.resume();
  }

  // options: { x, z } to place it in the world (omit for UI and stingers), volume, pitch.
  // Returns the Voice, or null when it was dropped (locked, too far, too soon, too many).
  play(name, options) {
    if (!(name in SOUNDS)) throw new Error(`AudioEngine: unknown sound "${name}"`);
    return this.core ? this.core.play(name, options) : null;
  }

  // The player's position and the camera's yaw, every frame.
  setListener(x, z, yaw) {
    this.forward('setListener', 'setListener', x, z, yaw);
  }

  // phase: 'day' | 'dusk' | 'night' | 'dawn'; flags: { night, boss, bloodMoon }.
  setPhase(phase, flags) {
    if (!PHASES.includes(phase)) throw new Error(`AudioEngine: unknown phase "${phase}"`);
    this.forward('setPhase', 'setPhase', phase, flags);
  }

  // Danger around the player, 0 (calm) to 1 (a boss, a horde).
  setIntensity(value) {
    this.forward('setIntensity', 'setIntensity', value);
  }

  // The heart fire's fuel, 0 (out) to 1 (full).
  setFireLevel(level) {
    this.forward('setFireLevel', 'setFireLevel', level);
  }

  // name: 'master' | 'music' | 'sfx' | 'ambience'; value 0 to 1.
  setVolume(name, value) {
    if (!VOLUMES.includes(name)) throw new Error(`AudioEngine: unknown volume "${name}"`);
    this.forward(`setVolume:${name}`, 'setVolume', name, value);
  }

  forward(setting, method, ...args) {
    if (this.core) this.core[method](...args);
    else this.pending.set(setting, [method, args]);
  }
}
