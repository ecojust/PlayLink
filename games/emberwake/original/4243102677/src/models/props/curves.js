// Timing for pickups, projectiles and the portal, as pure functions of time. Three-free, so they are
// unit-testable in node.
import { clamp, smoothstep } from '../../core/math.js';

const TAU = Math.PI * 2;

// Pickups float: a slow bob between BOB.low and BOB.high metres above the root and a steady spin,
// both offset by a per-instance phase so neighbouring loot doesn't move in step.
export const BOB = { low: 0.05, high: 0.12, period: 2.6 };
export const SPIN_RATE = 0.75; // rad/s

export function bob(t, phase) {
  return BOB.low + (BOB.high - BOB.low) * (0.5 - 0.5 * Math.cos((t / BOB.period) * TAU + phase));
}

export function spin(t, phase) {
  return phase + t * SPIN_RATE;
}

// A fresh (or re-used) projectile's tail stretches out behind it instead of trailing back into the
// shooter: its length share over the first TAIL_GROW seconds of flight.
export const TAIL_GROW = 0.12;
export const tailGrow = (age) => smoothstep(0, TAIL_GROW, age);

// Seconds for a full open (0 → 1) and a full close (1 → 0).
export const PORTAL = { open: 1.2, close: 0.9 };

// The portal's openness, 0 closed … 1 open, moving toward its goal at a fixed rate, so a close that
// interrupts an open reverses from where the rift is. onDone runs once, when the goal is reached;
// playing again first completes the pending run (as OneShot does), so no caller waits on a
// dropped callback. A goal already reached completes at once.
export class Envelope {
  constructor() {
    this.level = 0;
    this.goal = 0;
    this.rate = 0;
    this.onDone = null;
  }

  play(goal, duration, onDone) {
    this.finish();
    this.goal = goal;
    this.rate = 1 / duration;
    this.onDone = onDone ?? null;
    if (duration === 0) this.level = goal;
    if (this.level === goal) this.finish();
  }

  step(dt) {
    if (this.level === this.goal) return this.level;
    const gap = this.goal - this.level;
    const move = this.rate * dt;
    this.level = Math.abs(gap) <= move ? this.goal : this.level + Math.sign(gap) * move;
    if (this.level === this.goal) this.finish();
    return this.level;
  }

  finish() {
    const done = this.onDone;
    this.onDone = null;
    done?.();
  }
}

const outBack = (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;

// How the rift looks at openness k (0..1), shared by opening and closing (which plays it backwards):
//   crack   the ground cracks, spreading out first;
//   height  the tear splitting from nothing to full height as a thin slit;
//   width   the slit then parting wide, with a small overshoot before it settles;
//   flare   extra edge brightness while it tears (0 when fully closed or fully open).
export function riftShape(k) {
  const height = smoothstep(0.08, 0.45, k);
  const part = clamp((k - 0.3) / 0.7, 0, 1);
  const width = (0.06 + 0.94 * outBack(part)) * smoothstep(0.08, 0.3, k);
  const flare = Math.sin(Math.PI * clamp((k - 0.08) / 0.8, 0, 1)) ** 2;
  return { crack: smoothstep(0, 0.5, k), height, width, flare };
}
