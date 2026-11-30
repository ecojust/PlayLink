// Shared building blocks for every procedural model: palette, canvas textures,
// hand-made geometry jitter, per-material merging and the ModelBase handle.
import * as THREE from 'three';

export const PALETTE = {
  moss: 0x6b7443,
  dryGrass: 0xa39a5b,
  dirt: 0x7a5c3e,
  bark: 0x4a3527,
  barkDark: 0x2e2119,
  pine: 0x3d6a55,
  pineLight: 0x55845f,
  oak: 0x5b6b3a,
  oakLight: 0x7c8a45,
  stone: 0x7d8288,
  stoneDark: 0x55595e,
  gold: 0xd4a93c,
  parchment: 0xe8d9b5,
  ink: 0x1a1410,
  fire: 0xff9a3c,
  fireHot: 0xffcf7a,
  monster: 0x0d0b10,
  monsterSkin: 0x2a2233,
  eye: 0xffd35a,
  eyeArcane: 0xb07cff,
  shard: 0x8f5bff,
};

// Deterministic hash noise so textures and jitter look the same every run.
function hash2(x, y, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function valueNoise(x, y, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// Fractal noise in [0, 1). `period` makes it tile when x/y span [0, period).
export function fbm(x, y, { octaves = 4, seed = 0, period = 0 } = {}) {
  let sum = 0, amp = 0.5, freq = 1, norm = 0;
  for (let o = 0; o < octaves; o++) {
    const p = period * freq;
    const nx = x * freq, ny = y * freq;
    sum += amp * (p ? tiledNoise(nx, ny, p, seed + o) : valueNoise(nx, ny, seed + o));
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function tiledNoise(x, y, period, seed) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const w = (n) => ((n % period) + period) % period;
  const a = hash2(w(xi), w(yi), seed), b = hash2(w(xi + 1), w(yi), seed);
  const c = hash2(w(xi), w(yi + 1), seed), d = hash2(w(xi + 1), w(yi + 1), seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const textureCache = new Map();

// Paints a texture once per key. draw(ctx, size) paints into a size×size canvas.
// color textures are sRGB; pass { color: false } for roughness/normal/alpha data.
export function canvasTexture(key, size, draw, { color = true, repeat = 1 } = {}) {
  const cached = textureCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

// Pushes vertices along noise so primitives stop looking machine-made.
// Vertices that share a position move together, so seams stay closed.
export function jitter(geometry, amount, seed = 1, frequency = 1.3) {
  const pos = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const f = frequency;
    v.x += (valueNoise(v.y * f + 11.3, v.z * f, seed) - 0.5) * 2 * amount;
    v.y += (valueNoise(v.z * f + 5.1, v.x * f, seed + 1) - 0.5) * 2 * amount;
    v.z += (valueNoise(v.x * f + 2.7, v.y * f, seed + 2) - 0.5) * 2 * amount;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();

// Bakes a transform into a geometry: place(geo, [x,y,z], [rx,ry,rz], [sx,sy,sz] | s).
export function place(geometry, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1) {
  const s = Array.isArray(scale) ? scale : [scale, scale, scale];
  _m.compose(_p.set(...position), _q.setFromEuler(_e.set(...rotation)), _s.set(...s));
  return geometry.applyMatrix4(_m);
}

// Common handle every createModel() result extends. Subclasses override what they animate.
//   root: Object3D the caller positions; lift: meters the caller stands root above the ground under it
//   (a flier's altitude), so what lies on the ground stays there; height/radius: for bars and picking;
//   sockets: named attach points.
//   flashTargets: per-instance { emissive, emissiveIntensity } (materials, a character's shade) that flash on hit.
export class ModelBase {
  constructor({ height = 1, radius = 0.5 } = {}) {
    this.root = new THREE.Group();
    this.lift = 0;
    this.height = height;
    this.radius = radius;
    this.sockets = {};
    this.flashTargets = [];
    this.time = 0;
    this.flashTime = 0;
    this.flashColor = new THREE.Color();
    this.baseEmissive = new Map();
  }

  // Each target is this instance's own.
  registerFlash(...targets) {
    for (const t of targets) {
      this.flashTargets.push(t);
      this.baseEmissive.set(t, { color: t.emissive.clone(), intensity: t.emissiveIntensity });
    }
  }

  flash(color = 0xffffff) {
    this.flashColor.set(color);
    this.flashTime = 0.14;
  }

  update(dt) {
    this.time += dt;
    if (this.flashTime > 0) this.updateFlash(dt);
  }

  updateFlash(dt) {
    this.flashTime = Math.max(0, this.flashTime - dt);
    const k = this.flashTime / 0.14;
    for (const t of this.flashTargets) {
      const base = this.baseEmissive.get(t);
      t.emissive.copy(base.color).lerp(this.flashColor, k);
      t.emissiveIntensity = base.intensity + k * 1.6;
    }
  }

  play() {}
  setMoving() {}

  // Geometry is usually cached per kind and shared, so only meshes marked
  // userData.ownsGeometry free theirs.
  dispose() {
    this.root.removeFromParent();
    this.root.traverse((o) => {
      if (o.isMesh && o.userData.ownsGeometry) o.geometry.dispose();
    });
  }
}
