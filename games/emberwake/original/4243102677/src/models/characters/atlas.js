// One shared grayscale detail atlas for every character: 4×4 tiles of 256 px.
// Vertex colours carry the hue; tiles only add surface breakup (average ≈ 0.88),
// so a single material serves every kind and part.
import { canvasTexture, fbm } from '../kit.js';

const TILES = [
  'skin', 'cloth', 'leather', 'fur',
  'bark', 'wood', 'bone', 'metal',
  'plate', 'chitin', 'moss', 'smoke',
  'stone', 'flat', 'leaf', 'hide',
];
const GRID = 4;
const TILE_PX = 256;
const ATLAS_PX = GRID * TILE_PX;
const PAD = 8;

export function atlasTexture() {
  return canvasTexture('characters:atlas', ATLAS_PX, paintAtlas);
}

// UV rectangle of a tile, inset so mip levels don't bleed across neighbours.
export function tileRect(tile) {
  const i = TILES.indexOf(tile);
  if (i < 0) throw new Error(`characters atlas: unknown tile "${tile}"`);
  const c = i % GRID, r = Math.floor(i / GRID);
  const s = 1 / GRID, p = PAD / ATLAS_PX;
  return { u0: c * s + p, v0: 1 - (r + 1) * s + p, u1: (c + 1) * s - p, v1: 1 - r * s - p };
}

// Tileable fbm field shared by all tiles (sampled with different stretches).
function noiseField(seed) {
  const f = new Float32Array(TILE_PX * TILE_PX);
  for (let y = 0; y < TILE_PX; y++) {
    for (let x = 0; x < TILE_PX; x++) {
      f[y * TILE_PX + x] = fbm((x / TILE_PX) * 8, (y / TILE_PX) * 8, { octaves: 4, seed, period: 8 });
    }
  }
  return f;
}

const wrap = (v) => ((v % TILE_PX) + TILE_PX) % TILE_PX;

// Each shader returns a brightness in 0..1 for tile pixel (x, y); n(sx, sy, ox, oy) samples the field.
const SHADERS = {
  skin: (x, y, n) => 0.9 + (n(1, 1) - 0.5) * 0.16,
  cloth: (x, y, n) => 0.86 + ((x >> 2) + (y >> 2)) % 2 * 0.07 + (n(2, 2) - 0.5) * 0.22 - ((x % 4 === 0 || y % 4 === 0) ? 0.08 : 0),
  leather: (x, y, n) => 0.88 + (n(1, 1) - 0.5) * 0.28 - Math.max(0, 0.06 - Math.abs(n(1, 3, 40, 0) - 0.5)) * 3,
  fur: (x, y, n) => 0.84 + (n(4, 1) - 0.5) * 0.5 + (n(1, 1, 90, 30) - 0.5) * 0.12,
  bark: (x, y, n) => 0.9 - Math.max(0, 0.08 - Math.abs(n(3, 1) - 0.5)) * 5 + (n(1, 2, 20, 50) - 0.5) * 0.2,
  wood: (x, y, n) => 0.86 + Math.sin((x / TILE_PX) * 40 + n(1, 1) * 9) * 0.07 + (n(4, 1, 60, 0) - 0.5) * 0.12,
  bone: (x, y, n) => 0.95 + (n(1, 1) - 0.5) * 0.1 - (n(4, 4, 30, 70) > 0.72 ? 0.18 : 0),
  metal: (x, y, n) => 0.88 + (n(1, 6) - 0.5) * 0.18 + (n(2, 2, 10, 10) - 0.5) * 0.1,
  plate: (x, y, n) => 0.9 + (n(2, 2) - 0.5) * 0.22 - (n(8, 8, 50, 50) > 0.75 ? 0.1 : 0),
  chitin: (x, y, n) => 0.86 + Math.pow(Math.abs(Math.sin((y / TILE_PX) * Math.PI * 6 + n(1, 1) * 2)), 6) * 0.12 - Math.max(0, 0.05 - Math.abs(Math.sin((y / TILE_PX) * Math.PI * 6))) * 3,
  moss: (x, y, n) => 0.82 + (n(2, 2) - 0.5) * 0.4 + (n(8, 8, 70, 20) > 0.66 ? 0.12 : 0),
  smoke: (x, y, n) => 0.84 + (n(1, 3, n(1, 1) * 60, 0) - 0.5) * 0.45,
  stone: (x, y, n) => 0.9 + (n(2, 2) - 0.5) * 0.24 - Math.max(0, 0.05 - Math.abs(n(1, 1, 33, 91) - 0.5)) * 5,
  flat: () => 1,
  leaf: (x, y, n) => 0.88 + (n(2, 2) - 0.5) * 0.2 - (Math.abs(((x + y) % 64) - 32) < 1.5 || Math.abs((x % 64) - 32) < 1 ? 0.12 : 0),
  hide: (x, y, n) => 0.9 + (n(1, 1) - 0.5) * 0.2 - Math.max(0, 0.07 - Math.abs(n(4, 4, 11, 7) - 0.5)) * 2.5,
};

function paintAtlas(ctx) {
  const field = noiseField(7);
  const img = ctx.createImageData(ATLAS_PX, ATLAS_PX);
  let px = 0, py = 0;
  const n = (sx, sy, ox = 0, oy = 0) => field[wrap(Math.round(py * sy + oy)) * TILE_PX + wrap(Math.round(px * sx + ox))];
  TILES.forEach((tile, i) => {
    const shade = SHADERS[tile];
    const c = i % GRID, r = Math.floor(i / GRID);
    for (let y = 0; y < TILE_PX; y++) {
      for (let x = 0; x < TILE_PX; x++) {
        px = x; py = y;
        const v = Math.round(Math.min(1, Math.max(0, shade(x, y, n))) * 255);
        const o = ((r * TILE_PX + y) * ATLAS_PX + c * TILE_PX + x) * 4;
        img.data[o] = img.data[o + 1] = img.data[o + 2] = v;
        img.data[o + 3] = 255;
      }
    }
  });
  ctx.putImageData(img, 0, 0);
}
