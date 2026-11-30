// Follow camera (§5.2): damped follow, smoothed zoom (16–42 m), animated 45° rotation steps and
// additive screen shake. yaw is the heading: at yaw 0 the camera sits south (+Z) of the target
// looking north (-Z); the ground-forward direction is (-sin yaw, -cos yaw). It follows a point on the
// ground, so over hills and hollows the whole rig rises and sinks with it.
import * as THREE from 'three';
import { clamp, damp } from '../core/math.js';

const PITCH = THREE.MathUtils.degToRad(52);
const MIN_DISTANCE = 16;
const MAX_DISTANCE = 42;
const DEFAULT_DISTANCE = 26;
const YAW_STEP = Math.PI / 4;
const LOOK_HEIGHT = 0.8;
const TAU = Math.PI * 2;
const FOLLOW_LAMBDA = 7;
const ZOOM_LAMBDA = 8;
const YAW_LAMBDA = 9;
const SHAKE_SLOTS = 8;
const SHAKE_METERS = 0.6; // peak offset at full shake and default zoom

export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.target = new THREE.Vector3(0, 0, 0); // smoothed look-at point on the ground
    this.goalX = 0;
    this.goalY = 0;
    this.goalZ = 0;
    this.started = false;
    this.distance = DEFAULT_DISTANCE;
    this.goalDistance = DEFAULT_DISTANCE;
    this.yaw = 0;
    this.goalYaw = 0;
    this.time = 0;
    this.shakes = Array.from({ length: SHAKE_SLOTS }, () => ({ amount: 0, age: 0, duration: 1 }));
  }

  // Called every frame with the ground point to keep centred; the first call snaps.
  follow(x, y, z) {
    this.goalX = x;
    this.goalY = y;
    this.goalZ = z;
    if (this.started) return;
    this.started = true;
    this.target.set(x, y, z);
  }

  // Positive delta zooms out, in meters.
  zoomBy(delta) {
    this.goalDistance = clamp(this.goalDistance + delta, MIN_DISTANCE, MAX_DISTANCE);
  }

  rotateStep(dir) {
    this.goalYaw += Math.sign(dir) * YAW_STEP;
    // Keep the goal in [-π, π); shifting both angles by whole turns keeps the animation intact.
    const turns = Math.round(this.goalYaw / TAU);
    this.goalYaw -= turns * TAU;
    this.yaw -= turns * TAU;
  }

  // Shakes add up by taking the strongest; a new one replaces the weakest slot.
  addShake(amount, duration) {
    let weakest = this.shakes[0];
    for (const s of this.shakes) if (shakeStrength(s) < shakeStrength(weakest)) weakest = s;
    weakest.amount = amount;
    weakest.age = 0;
    weakest.duration = duration;
  }

  // Ground-forward unit vector of the current view (where "up" on screen points).
  forwardX() {
    return -Math.sin(this.yaw);
  }

  forwardZ() {
    return -Math.cos(this.yaw);
  }

  update(dt) {
    this.time += dt;
    this.target.x = damp(this.target.x, this.goalX, FOLLOW_LAMBDA, dt);
    this.target.y = damp(this.target.y, this.goalY, FOLLOW_LAMBDA, dt);
    this.target.z = damp(this.target.z, this.goalZ, FOLLOW_LAMBDA, dt);
    this.distance = damp(this.distance, this.goalDistance, ZOOM_LAMBDA, dt);
    this.yaw = damp(this.yaw, this.goalYaw, YAW_LAMBDA, dt);

    const { camera, target, distance, yaw } = this;
    const flat = distance * Math.cos(PITCH);
    camera.position.set(
      target.x + Math.sin(yaw) * flat,
      target.y + LOOK_HEIGHT + distance * Math.sin(PITCH),
      target.z + Math.cos(yaw) * flat,
    );
    camera.lookAt(target.x, target.y + LOOK_HEIGHT, target.z);
    this.applyShake(dt);
    camera.updateMatrixWorld();
  }

  applyShake(dt) {
    let strength = 0;
    for (const s of this.shakes) {
      if (s.amount === 0) continue;
      s.age += dt;
      if (s.age >= s.duration) s.amount = 0;
      else strength = Math.max(strength, shakeStrength(s));
    }
    if (strength === 0) return;
    // Sums of incommensurate sines read as noise without allocating anything.
    const t = this.time;
    const meters = SHAKE_METERS * strength * (this.distance / DEFAULT_DISTANCE);
    this.camera.translateX((Math.sin(t * 47.3) * 0.6 + Math.sin(t * 91.7 + 1.3) * 0.4) * meters);
    this.camera.translateY((Math.sin(t * 53.1 + 2.1) * 0.6 + Math.sin(t * 83.9 + 0.4) * 0.4) * meters);
    this.camera.rotateZ(Math.sin(t * 61.7 + 0.7) * 0.02 * strength);
  }
}

function shakeStrength(s) {
  if (s.amount === 0) return 0;
  const k = 1 - s.age / s.duration;
  return s.amount * k * k;
}
