// Everything that sounds, on one audio context: the mix, the sound effects, the score and the world
// around the player. It runs the same on a live context and on the offline one the dev check uses.
import { Ambience } from './ambience/index.js';
import { MixGraph } from './graph.js';
import { Conductor } from './music/conductor.js';
import { SOUNDS } from './sfx/index.js';
import { VoicePool } from './voices.js';

const LOOKAHEAD = 0.25; // seconds of music and ambience scheduled ahead of the clock

export class AudioCore {
  constructor(ctx) {
    this.ctx = ctx;
    this.graph = new MixGraph(ctx);
    this.voices = new VoicePool(ctx, this.graph.buses.sfx);
    this.music = new Conductor(ctx, this.graph.buses.music);
    this.ambience = new Ambience(ctx, this.graph.buses.ambience);
  }

  // Returns the Voice, or null when the pool dropped the sound.
  play(name, options) {
    const sound = SOUNDS[name];
    const voice = this.voices.play(name, sound, options);
    if (voice && sound.duck) this.music.duck(sound.duck.amount, sound.duck.time);
    return voice;
  }

  setListener(x, z, yaw) {
    this.voices.listener = { x, z, yaw };
    this.ambience.setListener(this.voices.listener);
  }

  setPhase(phase, flags) {
    this.music.setPhase(phase, flags);
    this.ambience.setPhase(phase);
  }

  setIntensity(value) {
    this.music.setIntensity(value);
  }

  setFireLevel(level) {
    this.ambience.setFireLevel(level);
  }

  setVolume(name, value) {
    this.graph.setVolume(name, value);
  }

  // Schedule the next stretch of music and ambience; call it every few tens of milliseconds.
  tick() {
    const now = this.ctx.currentTime;
    this.music.schedule(now, now + LOOKAHEAD);
    this.ambience.schedule(now, now + LOOKAHEAD);
  }
}
