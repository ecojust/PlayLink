// Time of day (§5.2). One cycle position p ∈ [0, 4) — dawn 0, day 1, dusk 2, night 3 — with
// p = phase start + t. Keyframes hold a whole "look" (key light, hemisphere, fog, darkness and
// colour grading) as one flat vector; the target look is sampled from the keyframes, the blood moon
// is blended over it, and the current look chases the target so every change fades in smoothly.
// Azimuth is in degrees from +Z toward +X (camera yaw 0 looks toward -Z).
import * as THREE from 'three';

const PHASE_START = { dawn: 0, day: 1, dusk: 2, night: 3 };
const CYCLE = 4;
const LAMBDA = 2.6;
const BLOOD_LAMBDA = 1.5;

// Channel layout of a look vector.
const KEY = 0; // rgb
const KEY_I = 3;
const DIR = 4; // xyz, toward the light
const SKY = 7; // rgb
const GROUND = 10; // rgb
const HEMI_I = 13;
const FOG = 14; // rgb
const FOG_D = 17;
const DARK = 18;
const EXPOSURE = 19;
const SATURATION = 20;
const CONTRAST = 21;
const SHADOW_TINT = 22; // rgb
const HIGH_TINT = 25; // rgb
const VIGNETTE = 28;
const OUTSIDE = 29; // rgb tint of the moonlight away from the lights at night
const CHANNELS = 32;

const _color = new THREE.Color();

const DAY_GRADE = { exposure: 1, saturation: 1, contrast: 1.08, shadowTint: [0.96, 0.97, 1.04], highTint: [1.03, 1, 0.95], vignette: 0.28, outside: [1, 1, 1] };
const DUSK_GRADE = { exposure: 1.05, saturation: 1, contrast: 1.08, shadowTint: [0.95, 0.9, 1.08], highTint: [1.08, 0.98, 0.88], vignette: 0.34, outside: [0.95, 0.8, 1.2] };
const NIGHT_GRADE = { exposure: 1.1, saturation: 1, contrast: 1.1, shadowTint: [0.9, 0.95, 1.12], highTint: [1.05, 0.98, 0.9], vignette: 0.42, outside: [0.75, 0.88, 1.3] };
const DAWN_GRADE = { exposure: 1.05, saturation: 0.95, contrast: 1.06, shadowTint: [1.02, 0.94, 1.04], highTint: [1.06, 0.97, 0.97], vignette: 0.32, outside: [1.1, 0.85, 1.05] };

const KEYS = [
  { p: 0.0, ...NIGHT_GRADE, key: 0x8fa6e0, keyI: 0.5, az: 330, el: 42, sky: 0x2a3656, ground: 0x3a2414, hemiI: 1.5, fog: 0x080b14, fogD: 0.02, dark: 1 },
  { p: 0.2, ...NIGHT_GRADE, key: 0x8f86b9, keyI: 0.12, az: 60, el: 6, sky: 0x3a3558, ground: 0x140e10, hemiI: 0.5, fog: 0x1a1826, fogD: 0.019, dark: 0.9, exposure: 1.08 },
  { p: 0.5, ...DAWN_GRADE, key: 0xff9aa2, keyI: 0.8, az: 95, el: 5, sky: 0xb98aa0, ground: 0x3a2a30, hemiI: 0.9, fog: 0x8c6f82, fogD: 0.015, dark: 0.45 },
  { p: 1.0, ...DAY_GRADE, key: 0xffd9a8, keyI: 2.2, az: 100, el: 22, sky: 0xb9c4c4, ground: 0x4a3b2a, hemiI: 1.25, fog: 0xb9bcaa, fogD: 0.009, dark: 0 },
  { p: 1.5, ...DAY_GRADE, key: 0xffecd0, keyI: 2.6, az: 350, el: 58, sky: 0xb4c3cc, ground: 0x4a3b2a, hemiI: 1.3, fog: 0xb3bcae, fogD: 0.008, dark: 0 },
  { p: 2.0, ...DAY_GRADE, key: 0xffc27a, keyI: 2.4, az: 280, el: 14, sky: 0xc9b89a, ground: 0x4a3526, hemiI: 1.15, fog: 0xc4a582, fogD: 0.01, dark: 0, exposure: 1.02 },
  { p: 2.5, ...DUSK_GRADE, key: 0xff7a3c, keyI: 1.1, az: 272, el: 4, sky: 0x7b5a8a, ground: 0x2a1d24, hemiI: 0.7, fog: 0x5a3f5e, fogD: 0.015, dark: 0.5 },
  { p: 2.8, ...DUSK_GRADE, key: 0xb0607a, keyI: 0.15, az: 268, el: 1, sky: 0x3a3558, ground: 0x140e14, hemiI: 0.45, fog: 0x231a2c, fogD: 0.018, dark: 0.85, exposure: 1.08, vignette: 0.4 },
  { p: 3.0, ...NIGHT_GRADE, key: 0x8fa6e0, keyI: 0.5, az: 320, el: 38, sky: 0x2a3656, ground: 0x3a2414, hemiI: 1.6, fog: 0x0b0f1c, fogD: 0.02, dark: 1 },
  { p: 3.5, ...NIGHT_GRADE, key: 0x8fa6e0, keyI: 0.55, az: 330, el: 45, sky: 0x2a3656, ground: 0x3a2414, hemiI: 1.5, fog: 0x080b14, fogD: 0.02, dark: 1 },
].map((k) => ({ p: k.p, v: lookVector(k) }));

// The blood moon replaces these channels, weighted by how dark it is.
const BLOOD = lookVector({
  ...NIGHT_GRADE, key: 0xc2362f, keyI: 0.55, az: 320, el: 40, sky: 0x2a0e12, ground: 0x0a0404, hemiI: 1.6,
  fog: 0x1c0608, fogD: 0.022, dark: 1, saturation: 1.1, shadowTint: [1.15, 0.85, 0.85], highTint: [1.1, 0.9, 0.85],
  vignette: 0.5, outside: [1.35, 0.4, 0.35],
});
const BLOOD_MASK = new Float32Array(CHANNELS);
for (const c of [KEY, KEY + 1, KEY + 2, KEY_I, SKY, SKY + 1, SKY + 2, GROUND, GROUND + 1, GROUND + 2, FOG, FOG + 1, FOG + 2, FOG_D,
  SATURATION, SHADOW_TINT, SHADOW_TINT + 1, SHADOW_TINT + 2, HIGH_TINT, HIGH_TINT + 1, HIGH_TINT + 2, VIGNETTE, OUTSIDE, OUTSIDE + 1, OUTSIDE + 2]) {
  BLOOD_MASK[c] = 1;
}

function lookVector(k) {
  const v = new Float32Array(CHANNELS);
  const put = (at, hex) => {
    _color.setHex(hex);
    v[at] = _color.r;
    v[at + 1] = _color.g;
    v[at + 2] = _color.b;
  };
  const az = THREE.MathUtils.degToRad(k.az);
  const el = THREE.MathUtils.degToRad(k.el);
  put(KEY, k.key);
  v[KEY_I] = k.keyI;
  v[DIR] = Math.sin(az) * Math.cos(el);
  v[DIR + 1] = Math.sin(el);
  v[DIR + 2] = Math.cos(az) * Math.cos(el);
  put(SKY, k.sky);
  put(GROUND, k.ground);
  v[HEMI_I] = k.hemiI;
  put(FOG, k.fog);
  v[FOG_D] = k.fogD;
  v[DARK] = k.dark;
  v[EXPOSURE] = k.exposure;
  v[SATURATION] = k.saturation;
  v[CONTRAST] = k.contrast;
  v.set(k.shadowTint, SHADOW_TINT);
  v.set(k.highTint, HIGH_TINT);
  v[VIGNETTE] = k.vignette;
  v.set(k.outside, OUTSIDE);
  return v;
}

function sampleKeys(p, out) {
  let i = KEYS.length - 1;
  while (KEYS[i].p > p) i--;
  const a = KEYS[i];
  const b = KEYS[(i + 1) % KEYS.length];
  const end = b.p > a.p ? b.p : b.p + CYCLE;
  const t = (p - a.p) / (end - a.p);
  for (let c = 0; c < CHANNELS; c++) out[c] = a.v[c] + (b.v[c] - a.v[c]) * t;
}

export class Sky {
  // grade: the composite's grading uniforms; field: the shared light-field uniforms.
  constructor(scene, lighting, grade, field) {
    this.lighting = lighting;
    this.grade = grade;
    this.field = field;
    this.fog = new THREE.FogExp2(0x000000, 0.01);
    scene.fog = this.fog;
    scene.background = this.fog.color; // the background is always the fog colour
    this.target = new Float32Array(CHANNELS);
    this.current = new Float32Array(CHANNELS);
    this.p = PHASE_START.day + 0.5;
    this.bloodMoon = false;
    this.blood = 0;
    this.started = false;
    this.lightDir = new THREE.Vector3(0, 1, 0);
    // What an albedo-1 surface shows in the sky light alone (rough irradiance / π): the night pass
    // divides by it to estimate albedo, and lit particles multiply by it.
    this.lightLevel = grade.uAmbient.value;
    sampleKeys(this.p, this.current);
  }

  get darkness() {
    return this.current[DARK];
  }

  setTimeOfDay({ phase, t, bloodMoon }) {
    this.p = PHASE_START[phase] + t;
    this.bloodMoon = bloodMoon;
    if (this.started) return;
    this.started = true;
    this.blood = bloodMoon ? 1 : 0;
    this.buildTarget();
    this.current.set(this.target);
  }

  buildTarget() {
    const { target } = this;
    sampleKeys(this.p, target);
    const b = this.blood;
    for (let c = 0; c < CHANNELS; c++) target[c] += (BLOOD[c] - target[c]) * BLOOD_MASK[c] * b;
  }

  update(dt) {
    this.blood += ((this.bloodMoon ? this.target[DARK] : 0) - this.blood) * (1 - Math.exp(-BLOOD_LAMBDA * dt));
    this.buildTarget();
    const k = 1 - Math.exp(-LAMBDA * dt);
    const { current, target } = this;
    for (let c = 0; c < CHANNELS; c++) current[c] += (target[c] - current[c]) * k;
    this.apply();
  }

  apply() {
    const v = this.current;
    const { sun, hemi } = this.lighting;
    sun.color.setRGB(v[KEY], v[KEY + 1], v[KEY + 2]);
    sun.intensity = v[KEY_I];
    this.lightDir.set(v[DIR], v[DIR + 1], v[DIR + 2]).normalize();
    hemi.color.setRGB(v[SKY], v[SKY + 1], v[SKY + 2]);
    hemi.groundColor.setRGB(v[GROUND], v[GROUND + 1], v[GROUND + 2]);
    hemi.intensity = v[HEMI_I];
    this.fog.color.setRGB(v[FOG], v[FOG + 1], v[FOG + 2]);
    this.fog.density = v[FOG_D];

    const g = this.grade;
    g.uExposure.value = v[EXPOSURE];
    g.uSaturation.value = v[SATURATION];
    g.uContrast.value = v[CONTRAST];
    g.uShadowTint.value.set(v[SHADOW_TINT], v[SHADOW_TINT + 1], v[SHADOW_TINT + 2]);
    g.uHighTint.value.set(v[HIGH_TINT], v[HIGH_TINT + 1], v[HIGH_TINT + 2]);
    g.uVignette.value = v[VIGNETTE];
    this.field.uNight.value = v[DARK];
    this.field.uOutsideTint.value.set(v[OUTSIDE], v[OUTSIDE + 1], v[OUTSIDE + 2]);

    // Sky dome plus a share of the key light, the way a Lambert surface facing up-ish would see it.
    const keyShare = v[KEY_I] * 0.6 * Math.max(this.lightDir.y, 0.25);
    this.lightLevel.set(
      (v[SKY] * v[HEMI_I] + v[KEY] * keyShare) / Math.PI,
      (v[SKY + 1] * v[HEMI_I] + v[KEY + 1] * keyShare) / Math.PI,
      (v[SKY + 2] * v[HEMI_I] + v[KEY + 2] * keyShare) / Math.PI,
    ).multiplyScalar(1.15);
  }
}
