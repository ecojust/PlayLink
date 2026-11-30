// The sound of the world: steady beds and creature calls that follow the phase of the day, and the
// heart fire burning where it stands.
import { Beds } from './beds.js';
import { Calls } from './calls.js';
import { Campfire } from './campfire.js';

export class Ambience {
  constructor(ctx, bus) {
    this.beds = new Beds(ctx, bus);
    this.calls = new Calls(ctx, bus);
    this.fire = new Campfire(ctx, bus);
    this.phase = null;
  }

  setPhase(phase) {
    if (phase === this.phase) return;
    this.phase = phase;
    this.beds.setPhase(phase);
    this.calls.setPhase(phase);
  }

  setFireLevel(level) {
    this.fire.setLevel(level);
  }

  setListener(listener) {
    this.fire.setListener(listener);
  }

  schedule(now, until) {
    this.beds.schedule(now, until);
    this.calls.schedule(now, until);
    this.fire.schedule(now, until);
  }
}
