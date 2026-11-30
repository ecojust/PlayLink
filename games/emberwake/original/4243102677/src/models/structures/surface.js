// Tileable surface detail for every structure, packed into two texture arrays (albedo + tangent
// normal) so a single material covers bark, planks, stone, masonry, iron, cloth and rope.
// Albedo layers are near-white detail that multiplies the vertex colour; alpha is a per-layer
// mask (bark crevices, masonry mortar, rust, cracks between coals) used for ember glow and roughness.
//
//   const { albedo, normal } = surfaceTextures();   // built once, on first use
//   builder.add(geometry, { layer: LAYER.stone, ... });
import * as THREE from 'three';

export const LAYER = { bark: 0, grain: 1, endgrain: 2, stone: 3, masonry: 4, iron: 5, cloth: 6, rope: 7, plain: 8, coal: 9 };

const SIZE = 256;

function hash(x, y, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed + 1, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const wrap = (n, p) => ((n % p) + p) % p;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

// Value noise that repeats every (px, py) lattice cells.
function noise(x, y, px, py, seed) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const x0 = wrap(xi, px), x1 = wrap(xi + 1, px), y0 = wrap(yi, py), y1 = wrap(yi + 1, py);
  const a = hash(x0, y0, seed), b = hash(x1, y0, seed), c = hash(x0, y1, seed), d = hash(x1, y1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// Fractal noise over the unit square that tiles; sx × sy lattice cells at the base octave,
// so sx ≠ sy stretches features (bark fissures run along v).
function tile(u, v, sx, sy, octaves, seed) {
  let sum = 0, amp = 0.5, norm = 0;
  for (let o = 0, f = 1; o < octaves; o++, f *= 2) {
    sum += amp * noise(u * sx * f, v * sy * f, sx * f, sy * f, seed + o * 31);
    norm += amp;
    amp *= 0.5;
  }
  return sum / norm;
}

// Each painter maps (u, v) in [0, 1) to [r, g, b, height, mask]; rgb is sRGB 0..1.
const PAINTERS = {
  bark(u, v) {
    const warp = tile(u, v, 4, 2, 3, 1) - 0.5;
    const fissure = tile(u + warp * 0.1, v, 14, 2, 3, 2);
    const crevice = 1 - smooth(0.015, 0.09, Math.abs(fissure - 0.5));
    const plates = tile(u, v, 7, 3, 4, 3);
    const fine = tile(u, v, 48, 12, 2, 4);
    const k = (0.74 + plates * 0.26 + (fine - 0.5) * 0.14) * (1 - crevice * 0.62);
    return [k, k * 0.96, k * 0.92, 0.55 + plates * 0.35 - crevice * 0.6, crevice];
  },
  grain(u, v) {
    const warp = tile(u, v, 3, 1, 3, 5) - 0.5;
    const lines = tile(u + warp * 0.12, v, 40, 2, 3, 6);
    const bands = tile(u + warp * 0.08, v, 9, 1, 2, 7);
    const k = 0.84 + (lines - 0.5) * 0.3 + (bands - 0.5) * 0.22;
    return [k, k * 0.97, k * 0.93, 0.5 + (lines - 0.5) * 0.5, 0];
  },
  endgrain(u, v) {
    const r = Math.hypot(u - 0.5, v - 0.5) * 2;
    const wobble = (tile(u, v, 6, 6, 2, 8) - 0.5) * 0.09;
    const rings = 0.5 + 0.5 * Math.cos((r + wobble) * Math.PI * 2 * 6.5);
    const rim = smooth(0.8, 0.9, r);
    const split = 1 - smooth(0.0, 0.03, Math.abs(Math.atan2(v - 0.5, u - 0.5) - 0.9) * r);
    const k = mix(0.8 + rings * 0.18, 0.42, rim) * (1 - split * 0.5 * (1 - rim));
    return [k, k * 0.95, k * 0.88, 0.6 + rings * 0.12 - rim * 0.3 - split * 0.3, rim];
  },
  stone(u, v) {
    const n = tile(u, v, 5, 5, 5, 9);
    const m = tile(u, v, 13, 13, 3, 10);
    const speck = tile(u, v, 64, 64, 1, 11);
    // Hairline cracks along a noise contour that fade in and out, and pale lichen flecks.
    const vein = Math.abs(tile(u, v, 3, 3, 4, 12) - 0.5);
    const crack = (1 - smooth(0.003, 0.013, vein)) * smooth(0.45, 0.62, tile(u, v, 4, 4, 2, 21));
    const lichen = smooth(0.7, 0.76, tile(u, v, 18, 18, 3, 22));
    const k = (0.8 + (n - 0.5) * 0.36 + (m - 0.5) * 0.14 + (speck - 0.5) * 0.12) * (1 - crack * 0.42) + lichen * 0.12;
    return [k, k * 0.99 - lichen * 0.01, k * 0.97 - lichen * 0.08, n * 0.65 + m * 0.35 - crack * 0.4 + lichen * 0.08, crack];
  },
  masonry(u, v) {
    // Running bond of 2 × 4 blocks per tile, chipped edges, recessed mortar.
    const row = Math.floor(v * 4);
    const rx = u * 2 + (row % 2) * 0.5;
    const col = Math.floor(rx);
    const fx = rx - col, fy = v * 4 - row;
    const id = hash(wrap(col, 2), wrap(row, 4), 13);
    const chip = (tile(u, v, 16, 16, 2, 14) - 0.5) * 0.02;
    const edge = Math.min(Math.min(fx, 1 - fx) / 2, Math.min(fy, 1 - fy) / 4) + chip;
    const mortar = 1 - smooth(0.004, 0.012, edge);
    const bevel = smooth(0.006, 0.035, edge);
    const n = tile(u, v, 8, 8, 4, 15);
    const block = 0.7 + id * 0.26 + (n - 0.5) * 0.2;
    const k = mix(block, 0.46 + n * 0.08, mortar);
    return [k, k * 0.99, k * 0.96, mix(0.15, 0.7 + bevel * 0.25 + n * 0.1, 1 - mortar), mortar];
  },
  iron(u, v) {
    const n = tile(u, v, 6, 6, 4, 16);
    const dents = tile(u, v, 18, 18, 2, 17);
    const rust = smooth(0.6, 0.78, tile(u, v, 5, 5, 4, 18));
    const k = 0.82 + (n - 0.5) * 0.26;
    return [k + rust * 0.12, k * 0.96 - rust * 0.02, k * 0.92 - rust * 0.14, 0.5 + (dents - 0.5) * 0.7, rust];
  },
  cloth(u, v) {
    const threads = 32;
    const wx = 0.5 + 0.5 * Math.sin(u * threads * Math.PI * 2);
    const wy = 0.5 + 0.5 * Math.sin(v * threads * Math.PI * 2);
    const weave = (Math.floor(u * threads) + Math.floor(v * threads)) % 2 ? wx : wy;
    const folds = tile(u, v, 3, 3, 3, 19);
    const k = 0.8 + weave * 0.1 + (folds - 0.5) * 0.24;
    return [k, k * 0.98, k * 0.95, weave * 0.4 + folds * 0.6, 0];
  },
  rope(u, v) {
    const phase = u * 8 + v * 3;
    const f = phase - Math.floor(phase);
    const profile = Math.sin(f * Math.PI);
    const fibre = tile(u, v, 64, 16, 1, 20);
    const k = 0.62 + profile * 0.34 + (fibre - 0.5) * 0.1;
    return [k, k * 0.97, k * 0.9, profile, 0];
  },
  plain() {
    return [1, 1, 1, 0.5, 1];
  },
  coal(u, v) {
    // Tiling Voronoi lumps (6 × 6 per tile): the mask is the cracks between lumps plus a few whole
    // lumps that are red-hot.
    const N = 6;
    const x = u * N, y = v * N;
    const xi = Math.floor(x), yi = Math.floor(y);
    let f1 = 9, f2 = 9, id = 0;
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) {
        const cx = wrap(xi + i, N), cy = wrap(yi + j, N);
        const d = Math.hypot(x - (xi + i + hash(cx, cy, 23)), y - (yi + j + hash(cx, cy, 24)));
        if (d < f1) [f2, f1, id] = [f1, d, hash(cx, cy, 25)];
        else if (d < f2) f2 = d;
      }
    }
    const gap = 1 - smooth(0.02, 0.08, f2 - f1);
    const dome = 1 - smooth(0, 0.75, f1);
    const fine = tile(u, v, 32, 32, 2, 26);
    const hot = smooth(0.84, 0.97, id) * (0.3 + 0.7 * dome);
    const k = (0.6 + 0.3 * dome + (fine - 0.5) * 0.22) * (1 - gap * 0.6);
    return [k, k * 0.97, k * 0.95, dome * 0.8 + fine * 0.2 - gap * 0.6, Math.max(gap * 0.8, hot * 0.7)];
  },
};

const NORMAL_STRENGTH = { bark: 5, grain: 1.2, endgrain: 2, stone: 3, masonry: 7, iron: 2, cloth: 2, rope: 4, plain: 0, coal: 3 };

let cache = null;

export function surfaceTextures() {
  if (cache) return cache;
  const names = Object.keys(LAYER);
  const texels = SIZE * SIZE;
  const albedo = new Uint8Array(texels * 4 * names.length);
  const normal = new Uint8Array(texels * 4 * names.length);
  const height = new Float32Array(texels);
  for (const name of names) {
    const base = LAYER[name] * texels * 4;
    const paint = PAINTERS[name];
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const [r, g, b, h, m] = paint(x / SIZE, y / SIZE);
        const i = y * SIZE + x;
        const o = base + i * 4;
        albedo[o] = Math.round(Math.min(1, Math.max(0, r)) * 255);
        albedo[o + 1] = Math.round(Math.min(1, Math.max(0, g)) * 255);
        albedo[o + 2] = Math.round(Math.min(1, Math.max(0, b)) * 255);
        albedo[o + 3] = Math.round(Math.min(1, Math.max(0, m)) * 255);
        height[i] = h;
      }
    }
    writeNormals(normal, base, height, NORMAL_STRENGTH[name]);
  }
  cache = {
    albedo: arrayTexture(albedo, names.length, THREE.SRGBColorSpace),
    normal: arrayTexture(normal, names.length, THREE.NoColorSpace),
  };
  return cache;
}

// Central differences over the wrapped height field; +x follows u and +y follows v.
function writeNormals(out, base, height, strength) {
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const dx = height[y * SIZE + wrap(x + 1, SIZE)] - height[y * SIZE + wrap(x - 1, SIZE)];
      const dy = height[wrap(y + 1, SIZE) * SIZE + x] - height[wrap(y - 1, SIZE) * SIZE + x];
      const nx = -dx * strength, ny = -dy * strength;
      const len = Math.hypot(nx, ny, 1);
      const o = base + (y * SIZE + x) * 4;
      out[o] = Math.round((nx / len * 0.5 + 0.5) * 255);
      out[o + 1] = Math.round((ny / len * 0.5 + 0.5) * 255);
      out[o + 2] = Math.round((1 / len * 0.5 + 0.5) * 255);
      out[o + 3] = 255;
    }
  }
}

function arrayTexture(data, depth, colorSpace) {
  const tex = new THREE.DataArrayTexture(data, SIZE, SIZE, depth);
  tex.colorSpace = colorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
