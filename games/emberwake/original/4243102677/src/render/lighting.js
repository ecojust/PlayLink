// Scene lights (§5.2): a hemisphere light and the sun/moon (coloured and aimed by Sky) with a
// shadow frustum fitted to the view and snapped to texels; a pool of PointLights handed to the light
// sources that matter most to the view, fading in and out when reassigned; and the packed light
// field (see shaders/lightfield.js) that the night pass, overlays and particles read.
import * as THREE from 'three';
import { clamp, smoothstep } from '../core/math.js';
import { MAX_LIGHTS } from './shaders/lightfield.js';

const FADE_TIME = 0.35;
const GAIN = 5; // pool light irradiance at 0.55 r per unit of source intensity
const DECAY = 1.3;
// A light reaches exactly its radius, so the night is dark at r. three's range window,
// (1 - (d / distance)^4)^2, is then this much at 0.55 r; the intensity makes up for it.
const WINDOW = (1 - 0.55 ** 4) ** 2;
const MATCH_DISTANCE = 1.5; // a slot keeps its source while it moves less than this per frame
const HEIGHT = { fire: 2.4, brazier: 2.6, torch: 1.8, temple: 3, smithy: 1.2, gear: 2 };
const POINT_SHADOW_SIZE = 512;
// The point shadow redraws every shadow caster on six cube faces (the far plane is the light's
// distance, but culled geometry still costs vertex work), so it refreshes on every 4th frame only.
const POINT_SHADOW_INTERVAL = 4;
// Light colours are white-balanced halfway to neutral (a square root in linear space), the way the
// eye adapts to firelight: a fire colour lights the ground amber instead of lava red.
const WHITE_BALANCE = 0.5;
// The sun sits this far from the view centre toward the light; its shadow camera starts there and
// reaches as far again past the centre, so nothing farther toward the light casts a shadow.
export const SUN_DISTANCE = 80;

const _color = new THREE.Color();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _center = new THREE.Vector3();

export class Lighting {
  // heightAt: the ground height at (x, z); lights and the shadow box stand on it.
  constructor(scene, field, heightAt) {
    this.scene = scene;
    this.field = field;
    this.heightAt = heightAt;
    this.hemi = new THREE.HemisphereLight(0xd8d2b8, 0x4a3b2a, 1.4);
    this.sun = new THREE.DirectionalLight(0xfff0d6, 2.8);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 2 * SUN_DISTANCE;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.025;
    scene.add(this.hemi, this.sun, this.sun.target);
    this.shadowHalf = 0;
    this.sources = [];
    // Per-frame scratch, sized for the largest list seen so far.
    this.order = [];
    this.score = [];
    this.taken = new Int32Array(MAX_LIGHTS); // rank -> slot index, or -1
    this.wantRank = new Uint8Array(MAX_LIGHTS); // 1 for ranks a regular slot should light
    this.slots = [];
    this.pointShadow = false;
    this.frame = 0;
  }

  // Every frame. A light's kind sets the height of its PointLight.
  setSources(list) {
    for (const s of list) if (!(s.kind in HEIGHT)) throw new Error(`Unknown light source kind: ${s.kind}`);
    this.sources = list;
  }

  // Rebuilds the PointLight pool (changing the light count recompiles materials once).
  setPool(count, pointShadow) {
    for (const slot of this.slots) {
      this.scene.remove(slot.light);
      slot.light.dispose();
    }
    this.pointShadow = pointShadow;
    this.slots = Array.from({ length: count }, (_, i) => {
      const light = new THREE.PointLight(0xffffff, 0, 10, DECAY);
      if (i === 0 && pointShadow) {
        light.castShadow = true;
        light.shadow.mapSize.set(POINT_SHADOW_SIZE, POINT_SHADOW_SIZE);
        light.shadow.autoUpdate = false;
        light.shadow.bias = -0.004;
        light.shadow.normalBias = 0.03;
        light.shadow.radius = 2;
      }
      this.scene.add(light);
      return { light, active: false, wanted: false, kind: '', x: 0, y: 0, z: 0, radius: 1, intensity: 0, flicker: 0, fade: 0, color: new THREE.Color() };
    });
  }

  // The shadow map follows mapSize on its next render.
  setSunShadow(enabled, mapSize, radius) {
    this.sun.castShadow = enabled;
    this.sun.shadow.mapSize.set(mapSize, mapSize);
    this.sun.shadow.radius = radius;
  }

  // focus: the camera target, which ranks the sources; view: the ground point the view centres on;
  // distance: the camera distance.
  update(dt, time, sky, focus, viewX, viewZ, distance) {
    this.frame++;
    this.fitSun(sky.lightDir, viewX, viewZ, distance);
    const count = this.rankSources(focus);
    const shadowSource = this.pointShadow ? this.pickShadowSource(count) : -1;
    this.assignSlots(dt, count, shadowSource);
    this.packField(time, count);
    this.driveSlots(time, sky.darkness);
    if (this.pointShadow) this.refreshPointShadow(sky.darkness);
  }

  // Ortho shadow box around the view, snapped to whole texels in light space so the shadow edges
  // don't crawl while the camera follows the player.
  fitSun(dir, viewX, viewZ, distance) {
    const { sun } = this;
    const cam = sun.shadow.camera;
    const half = Math.ceil((distance * 1.1) / 2) * 2;
    if (half !== this.shadowHalf) {
      this.shadowHalf = half;
      cam.left = cam.bottom = -half;
      cam.right = cam.top = half;
      cam.updateProjectionMatrix();
    }
    _center.set(viewX, this.heightAt(viewX, viewZ), viewZ);
    _right.set(0, 1, 0).cross(dir).normalize();
    _up.copy(dir).cross(_right);
    const texel = (2 * half) / sun.shadow.mapSize.x;
    const u = _center.dot(_right);
    const v = _center.dot(_up);
    _center.addScaledVector(_right, Math.round(u / texel) * texel - u);
    _center.addScaledVector(_up, Math.round(v / texel) * texel - v);
    sun.target.position.copy(_center);
    sun.position.copy(_center).addScaledVector(dir, SUN_DISTANCE);
    sun.target.updateMatrixWorld();
  }

  // Sorts source indices by distance to the view, favouring big lights; returns how many count.
  rankSources(focus) {
    const { sources, order, score } = this;
    const n = sources.length;
    for (let i = 0; i < n; i++) {
      const s = sources[i];
      order[i] = i;
      score[i] = Math.hypot(s.x - focus.x, s.z - focus.z) - 1.5 * s.radius;
    }
    order.length = n;
    // Insertion sort: the list is short and nearly sorted from frame to frame.
    for (let i = 1; i < n; i++) {
      const idx = order[i];
      let j = i - 1;
      while (j >= 0 && score[order[j]] > score[idx]) {
        order[j + 1] = order[j];
        j--;
      }
      order[j + 1] = idx;
    }
    return Math.min(n, MAX_LIGHTS);
  }

  // The heart fire casts the one point shadow; without it, the largest light does.
  pickShadowSource(count) {
    const { sources, order } = this;
    let best = -1;
    for (let r = 0; r < count; r++) {
      const s = sources[order[r]];
      if (s.kind === 'fire') return r;
      if (best < 0 || s.radius > sources[order[best]].radius) best = r;
    }
    return best;
  }

  // Slots follow their source while it stays put (or moves a little, like a carried light); the
  // top-ranked sources are wanted; unwanted slots fade out and are then free for new sources.
  // Ranks (positions in `order`) identify sources within the frame.
  assignSlots(dt, count, shadowSource) {
    const { slots, sources, order, taken, wantRank } = this;
    let regular = slots.length - (shadowSource >= 0 ? 1 : 0);
    for (let r = 0; r < count; r++) {
      const wanted = r !== shadowSource && regular > 0;
      wantRank[r] = wanted ? 1 : 0;
      if (wanted) regular--;
    }
    taken.fill(-1, 0, count);

    for (let si = 0; si < slots.length; si++) {
      const slot = slots[si];
      if (!slot.active) continue;
      let match = -1;
      let best = MATCH_DISTANCE * MATCH_DISTANCE;
      for (let r = 0; r < count; r++) {
        if (taken[r] >= 0) continue;
        const s = sources[order[r]];
        if (s.kind !== slot.kind) continue;
        const d2 = (s.x - slot.x) ** 2 + (s.z - slot.z) ** 2;
        if (d2 < best) {
          best = d2;
          match = r;
        }
      }
      slot.wanted = match >= 0 && this.wants(match, si, shadowSource);
      if (match >= 0) {
        taken[match] = si;
        copySource(slot, sources[order[match]], this.heightAt);
      }
    }

    for (let r = 0; r < count; r++) {
      if (taken[r] >= 0) continue;
      for (let si = 0; si < slots.length; si++) {
        const slot = slots[si];
        if (slot.active || !this.wants(r, si, shadowSource)) continue;
        slot.active = true;
        slot.wanted = true;
        slot.fade = 0;
        copySource(slot, sources[order[r]], this.heightAt);
        taken[r] = si;
        break;
      }
    }

    const step = dt / FADE_TIME;
    for (const slot of slots) {
      if (!slot.active) continue;
      slot.fade = clamp(slot.fade + (slot.wanted ? step : -step), 0, 1);
      if (!slot.wanted && slot.fade === 0) slot.active = false;
    }
  }

  // Slot 0 is reserved for the shadow source when there is one.
  wants(rank, slotIndex, shadowSource) {
    if (shadowSource >= 0 && slotIndex === 0) return rank === shadowSource;
    return this.wantRank[rank] === 1;
  }

  // uLights / uLightColors for the post pass; the colour's alpha is the share a PointLight covers.
  packField(time, count) {
    const { sources, order, taken, slots } = this;
    const lights = this.field.uLights.value;
    const colors = this.field.uLightColors.value;
    for (let r = 0; r < count; r++) {
      const s = sources[order[r]];
      const f = flicker(time, s.x, s.z, s.flicker);
      const o = r * 4;
      lights[o] = s.x;
      lights[o + 1] = s.z;
      lights[o + 2] = s.radius * (1 + (f - 1) * 0.15);
      lights[o + 3] = s.intensity * f;
      balancedColor(_color, s.color);
      colors[o] = _color.r;
      colors[o + 1] = _color.g;
      colors[o + 2] = _color.b;
      colors[o + 3] = taken[r] >= 0 ? slots[taken[r]].fade : 0;
    }
    this.field.uLightCount.value = count;
  }

  driveSlots(time, darkness) {
    const lightsOn = 0.12 + 0.88 * smoothstep(0, 0.7, darkness);
    for (let si = 0; si < this.slots.length; si++) {
      const slot = this.slots[si];
      const { light } = slot;
      if (!slot.active) {
        light.intensity = 0;
        continue;
      }
      const f = flicker(time, slot.x, slot.z, slot.flicker);
      // A few centimetres of wobble make shadows and highlights dance with the flame.
      const wobble = slot.flicker * 0.06;
      light.position.set(
        slot.x + Math.sin(time * 9.1 + slot.z) * wobble,
        slot.y + HEIGHT[slot.kind] + Math.sin(time * 7.3 + slot.x) * wobble,
        slot.z + Math.sin(time * 8.3 + slot.x * 1.7) * wobble,
      );
      light.color.copy(slot.color);
      light.distance = slot.radius;
      light.intensity = ((slot.intensity * f * GAIN * (0.55 * slot.radius) ** DECAY) / WINDOW) * slot.fade * lightsOn;
    }
  }

  // The point shadow is only worth its six faces at night. It is also drawn once up front: lit
  // shaders sample it at every hour, and until it is drawn it is no depth map (a GL error per draw).
  refreshPointShadow(darkness) {
    const { shadow } = this.slots[0].light;
    shadow.intensity = smoothstep(0, 0.6, darkness);
    shadow.needsUpdate = shadow.map === null || (darkness > 0.05 && this.frame % POINT_SHADOW_INTERVAL === 0);
  }
}

function copySource(slot, s, heightAt) {
  slot.kind = s.kind;
  slot.x = s.x;
  slot.y = heightAt(s.x, s.z);
  slot.z = s.z;
  slot.radius = s.radius;
  slot.intensity = s.intensity;
  slot.flicker = s.flicker;
  balancedColor(slot.color, s.color);
}

function balancedColor(target, hex) {
  target.setHex(hex);
  return target.setRGB(target.r ** WHITE_BALANCE, target.g ** WHITE_BALANCE, target.b ** WHITE_BALANCE);
}

// 1 when steady; dips by up to 30 % of `amount`, as a sum of sines phased by position.
function flicker(time, x, z, amount) {
  const p = time * 8 + x * 0.37 + z * 0.61;
  const n = 0.5 * Math.sin(p) + 0.3 * Math.sin(2.3 * p + 1.7) + 0.2 * Math.sin(5.1 * p + 0.3);
  return 1 - amount * (0.5 + 0.5 * n) * 0.3;
}
