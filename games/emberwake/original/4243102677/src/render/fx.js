// Effects (§5.2): one-shot bursts built from presets (particles plus ground shockwaves), ember
// streams over fires, loot beams, camera shake, screen flash and the motes in the air (fireflies,
// snow, embers, mist). All of it is pooled and evaluated on the GPU: a burst writes a few instance
// records and costs nothing after that.
import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { createRng } from '../core/rng.js';
import { ParticlePool, SHAPE } from './particles.js';
import { createRingPool, createDomePool } from './shockwaves.js';
import { BeamPool } from './beams.js';
import { Motes } from './motes.js';
import { PRESETS } from './fx-presets.js';

const TAU = Math.PI * 2;
const NO_OPTS = {};
const DIR_BIAS = 0.6; // how far opts.dir pulls velocities toward its heading
const EMBER_RATE = 14; // embers per second at strength 1
const SMOKE_RATE = 1.2; // smoke puffs per second at strength 1
const EMBER_COLORS = [0xffb050, 0xff8a3c, 0xffd27a];
const SMOKE_COLOR = 0x2a2420;

const _color = new THREE.Color();
const _dir = new THREE.Vector3();
const _p = {
  x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t0: 0, life: 1, size0: 0, size1: 0,
  r: 0, g: 0, b: 0, a: 1, gravity: 0, drag: 1, spin: 0, flutter: 0, shape: 0, seed: 0,
};

export class Fx {
  // shared: { uTime }; land: the land uniforms (land.js) and heightAt the run's ground height; field:
  // light-field uniforms; lightLevel: the sky's ambient light (Vector3); rig: the CameraRig; flash:
  // uniforms holding uFlashColor and uFlash. Every height fx take is above the ground there, except a beam's
  // foot, which is where its loot floats.
  constructor(scene, { shared, land, heightAt, field, lightLevel, rig, flash }) {
    this.shared = shared;
    this.heightAt = heightAt;
    this.rig = rig;
    this.flashUniforms = flash;
    this.rng = createRng(7);
    this.glows = new ParticlePool(3000, { additive: true, shared, land, field, lightLevel });
    this.matter = new ParticlePool(2000, { additive: false, shared, land, field, lightLevel });
    this.rings = createRingPool(32, shared, land);
    this.domes = createDomePool(16, shared, land);
    this.beams = new BeamPool(shared);
    this.motes = new Motes(shared, field, land);
    for (const part of [this.glows, this.matter, this.rings, this.domes, this.beams, this.motes]) scene.add(part.mesh);
    this.emberSources = [];
    this.flashColor = new THREE.Color();
    this.flashStrength = 0;
    this.flashAge = 0;
    this.flashDuration = 1;
  }

  // opts: scale (size and reach), count (particles of the first emitter; the others follow in
  // proportion), color (replaces the first emitter's and the shockwaves' colours), dir (heading,
  // atan2(dx, dz), that the particles lean toward).
  burst(type, x, y, z, opts = NO_OPTS) {
    const preset = PRESETS[type];
    if (!preset) throw new Error(`Unknown fx burst type: ${type}`);
    const scale = opts.scale ?? 1;
    const k = opts.count !== undefined ? opts.count / preset.emitters[0].count : clamp(scale, 0.5, 2.5);
    const { emitters } = preset;
    y += this.heightAt(x, z);
    for (let i = 0; i < emitters.length; i++) this.emit(emitters[i], x, y, z, scale, k, i === 0 ? opts.color : undefined, opts.dir);
    if (preset.ring) this.wave(this.rings, preset.ring, x, z, scale, opts.color);
    if (preset.dome) this.wave(this.domes, preset.dome, x, z, scale, opts.color);
  }

  emit(e, x, y, z, scale, k, color, dir) {
    const { rng } = this;
    const pool = e.additive ? this.glows : this.matter;
    const n = Math.round(e.count * k);
    const p = _p;
    const spread = (e.spread ?? 0.1) * scale;
    const drag = e.drag ?? 1;
    for (let i = 0; i < n; i++) {
      p.life = pick(rng, e.life);
      const speed = e.speed === undefined ? 0 : pick(rng, e.speed) * scale;
      this.launch(p, e.pattern, x, y, z, speed, spread, drag);
      if (dir !== undefined) lean(p, dir);
      p.t0 = this.shared.uTime.value;
      p.size0 = pick(rng, e.size) * scale;
      p.size1 = p.size0 * (e.grow ?? 1);
      setColor(p, color ?? rng.pick(e.colors), e.hdr ?? 1);
      p.a = e.alpha ?? 1;
      p.gravity = (e.gravity ?? 0) * scale;
      p.drag = drag;
      p.spin = (e.spin ?? 0) * rng.range(-1, 1);
      p.flutter = (e.flutter ?? 0) * scale;
      p.shape = SHAPE[e.shape];
      p.seed = rng.next();
      pool.spawn(p);
    }
  }

  // Start position and velocity for one particle of an emitter pattern.
  launch(p, pattern, x, y, z, speed, spread, drag) {
    const { rng } = this;
    switch (pattern) {
      case 'burst':
      case 'up': {
        randomDirection(rng, pattern === 'up' ? 0.55 : -0.3, 1);
        const reach = spread * rng.next();
        setPosition(p, x + _dir.x * reach, y + _dir.y * reach, z + _dir.z * reach);
        setVelocity(p, _dir.x * speed, _dir.y * speed, _dir.z * speed);
        break;
      }
      case 'ring': {
        randomDirection(rng, 0.02, 0.25);
        const flat = Math.hypot(_dir.x, _dir.z);
        setPosition(p, x + (_dir.x / flat) * spread, y, z + (_dir.z / flat) * spread);
        setVelocity(p, _dir.x * speed, _dir.y * speed, _dir.z * speed);
        break;
      }
      case 'rise': {
        const a = rng.next() * TAU;
        const r = Math.sqrt(rng.next()) * spread;
        setPosition(p, x + Math.cos(a) * r, y + rng.range(-0.3, 0.3) * spread, z + Math.sin(a) * r);
        _dir.set(rng.range(-0.3, 0.3), 1, rng.range(-0.3, 0.3)).normalize().multiplyScalar(speed);
        setVelocity(p, _dir.x, _dir.y, _dir.z);
        break;
      }
      case 'column': {
        // Spiralling up around the centre.
        const a = rng.next() * TAU;
        const r = spread * rng.range(0.3, 1);
        setPosition(p, x + Math.cos(a) * r, y + rng.range(0, 0.3), z + Math.sin(a) * r);
        setVelocity(p, -Math.sin(a) * speed * 0.35, speed, Math.cos(a) * speed * 0.35);
        break;
      }
      case 'swirl': {
        // Sweeping round the centre, counter-clockwise seen from above, as a blade's arc.
        const a = rng.next() * TAU;
        const r = spread * rng.range(0.6, 1);
        setPosition(p, x + Math.cos(a) * r, y + rng.range(0, 0.5), z + Math.sin(a) * r);
        setVelocity(p, -Math.sin(a) * speed, speed * 0.1, Math.cos(a) * speed);
        break;
      }
      case 'implode': {
        // Starts on a shell and, slowed by drag, arrives exactly at the centre as it dies.
        randomDirection(rng, 0, 1);
        setPosition(p, x + _dir.x * spread, y + _dir.y * spread, z + _dir.z * spread);
        const v = (-spread * drag) / (1 - Math.exp(-drag * p.life));
        setVelocity(p, _dir.x * v, _dir.y * v, _dir.z * v);
        break;
      }
      default:
        throw new Error(`Unknown fx emitter pattern: ${pattern}`);
    }
  }

  wave(pool, w, x, z, scale, color) {
    _color.setHex(color ?? w.color).multiplyScalar(w.hdr);
    pool.spawn(x, z, this.shared.uTime.value, w.life, w.from * scale, w.to * scale, (w.width ?? 0) * scale, _color);
  }

  // A soft pulsing column of light rising from (x, y, z) until removed.
  beam(x, y, z, color) {
    return this.beams.add(x, y, z, color);
  }

  // Embers (and a thin smoke) rising from a fire at (x, z); strength 0..1 scales the rate.
  embers(x, z, strength) {
    const source = { x, y: this.heightAt(x, z), z, strength, embers: 0, smoke: 0 };
    this.emberSources.push(source);
    return {
      set: (s) => {
        source.strength = s;
      },
      remove: () => {
        this.emberSources.splice(this.emberSources.indexOf(source), 1);
      },
    };
  }

  shake(amount, duration) {
    this.rig.addShake(amount, duration);
  }

  // A full-screen tint that fades out over `duration`; a stronger flash replaces a weaker one.
  flash(color, strength, duration) {
    if (strength < this.currentFlash()) return;
    this.flashColor.setHex(color);
    this.flashStrength = strength;
    this.flashAge = 0;
    this.flashDuration = duration;
  }

  currentFlash() {
    if (this.flashAge >= this.flashDuration) return 0;
    const k = 1 - this.flashAge / this.flashDuration;
    return this.flashStrength * k * k;
  }

  // cx, cz: the centre of the view on the ground. Nothing is spawned while the clock is stopped.
  update(dt, cx, cz) {
    if (dt > 0) for (const source of this.emberSources) this.feedEmbers(source, dt);
    this.flashAge += dt;
    this.flashUniforms.uFlashColor.value.copy(this.flashColor);
    this.flashUniforms.uFlash.value = this.currentFlash();
    this.motes.update(cx, cz);
    this.glows.flush();
    this.matter.flush();
    this.rings.flush();
    this.domes.flush();
  }

  // Fractional rates carry over between frames; spawn times are spread across the frame.
  feedEmbers(source, dt) {
    source.embers += EMBER_RATE * source.strength * dt;
    for (; source.embers >= 1; source.embers--) this.spawnEmber(source, dt);
    source.smoke += SMOKE_RATE * source.strength * dt;
    for (; source.smoke >= 1; source.smoke--) this.spawnSmoke(source, dt);
  }

  spawnEmber(source, dt) {
    const { rng } = this;
    const p = _p;
    const a = rng.next() * TAU;
    const r = Math.sqrt(rng.next()) * 0.8;
    setPosition(p, source.x + Math.cos(a) * r, source.y + rng.range(0.8, 1.8), source.z + Math.sin(a) * r);
    setVelocity(p, rng.range(-0.3, 0.3), rng.range(0.8, 1.6), rng.range(-0.3, 0.3));
    p.t0 = this.shared.uTime.value - rng.next() * dt;
    p.life = rng.range(1.4, 2.6);
    p.size0 = rng.range(0.1, 0.16);
    p.size1 = p.size0 * 0.3;
    setColor(p, rng.pick(EMBER_COLORS), rng.range(2.5, 4));
    p.a = 1;
    p.gravity = -0.5; // hot air keeps lifting them
    p.drag = 0.9;
    p.spin = 0;
    p.flutter = 0.35;
    p.shape = rng.chance(0.3) ? SHAPE.spark : SHAPE.dot;
    p.seed = rng.next();
    this.glows.spawn(p);
  }

  spawnSmoke(source, dt) {
    const { rng } = this;
    const p = _p;
    setPosition(p, source.x + rng.range(-0.4, 0.4), source.y + rng.range(2.8, 3.4), source.z + rng.range(-0.4, 0.4));
    setVelocity(p, rng.range(-0.15, 0.15), rng.range(0.5, 0.9), rng.range(-0.15, 0.15));
    p.t0 = this.shared.uTime.value - rng.next() * dt;
    p.life = rng.range(3, 4.5);
    p.size0 = rng.range(0.6, 0.9);
    p.size1 = p.size0 * 3;
    setColor(p, SMOKE_COLOR, 1);
    p.a = 0.22;
    p.gravity = -0.3;
    p.drag = 0.5;
    p.spin = rng.range(-0.4, 0.4);
    p.flutter = 0.6;
    p.shape = SHAPE.smoke;
    p.seed = rng.next();
    this.matter.spawn(p);
  }
}

// A number, or a random value in an [a, b] range.
function pick(rng, v) {
  return typeof v === 'number' ? v : rng.range(v[0], v[1]);
}

// A random unit vector in _dir whose y lies in [yMin, yMax].
function randomDirection(rng, yMin, yMax) {
  const y = rng.range(yMin, yMax);
  const flat = Math.sqrt(1 - y * y);
  const a = rng.next() * TAU;
  _dir.set(Math.cos(a) * flat, y, Math.sin(a) * flat);
}

// Pulls the velocity toward a heading (keeping its speed), with a little lift.
function lean(p, heading) {
  const speed = Math.hypot(p.vx, p.vy, p.vz);
  _dir.set(Math.sin(heading), 0.3, Math.cos(heading)).normalize().multiplyScalar(speed);
  p.vx += (_dir.x - p.vx) * DIR_BIAS;
  p.vy += (_dir.y - p.vy) * DIR_BIAS;
  p.vz += (_dir.z - p.vz) * DIR_BIAS;
}

function setPosition(p, x, y, z) {
  p.x = x;
  p.y = y;
  p.z = z;
}

function setVelocity(p, x, y, z) {
  p.vx = x;
  p.vy = y;
  p.vz = z;
}

// Linear rgb from a hex colour, times gain (above 1 glows).
function setColor(p, hex, gain) {
  _color.setHex(hex).multiplyScalar(gain);
  p.r = _color.r;
  p.g = _color.g;
  p.b = _color.b;
}
