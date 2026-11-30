// The land as the shaders see it (§5.2): the sim's terrain (logic/terrain.js) baked once per run into
// two textures over [-EXTENT, EXTENT]², one texel every 0.625 m, on the ground mesh's vertices.
//   tLand (half float) r: height, g: heat (1 on lava, fading out over HEAT_REACH), b: forest weight,
//     a: the up component of the ground's normal (1 on the flat, falling on slopes);
//   tBiome (bytes) r: frost, g: crag, b: ember, a: marsh weight.
// Everything that stands on the ground in a shader (scatter, particles) samples landHeight, and what
// lies on it (marks, shockwaves) landDrape;
// the night pass samples landHeat so lava lights the dark. The textures are samples of heightAt, one
// per ground mesh vertex; what the view stands on the ground stands on that mesh (terrain.js landSurface).
import * as THREE from 'three';
import { TERRAIN } from '../config/balance.js';
import { distToSegment } from '../core/math.js';
import { BIOMES, FOREST, CRAG, MARSH, FROST, EMBER } from '../logic/terrain.js';

export const EXTENT = 160; // m either side of the fire the textures reach
export const STEP = 0.625; // m between texels
export const TEXELS = 2 * EXTENT / STEP + 1; // 513
// The night pass lifts the darkness as the heat climbs from DARK_LIFT[0] to DARK_LIFT[1]
// (lightfield.js). HEAT_REACH (m past a fissure's lava edge over which the ground cools) puts the middle
// of that climb TERRAIN.lavaLight past the edge, where the sim stops counting the ground as lit.
export const DARK_LIFT = [0.1, 0.35];
const HEAT_REACH = TERRAIN.lavaLight / (1 - unsmoothstep((DARK_LIFT[0] + DARK_LIFT[1]) / 2));

export function createLandUniforms() {
  return { tLand: { value: blankTexture(THREE.HalfFloatType) }, tBiome: { value: blankTexture(THREE.UnsignedByteType) } };
}

// Included by several chunks that may meet in one shader, hence the guard.
export const LAND_PARS = /* glsl */ `
  #ifndef LAND_PARS
  #define LAND_PARS
  uniform sampler2D tLand;
  uniform sampler2D tBiome;
  vec2 landUv(vec2 p) {
    return (p + ${EXTENT.toFixed(1)}) / ${(2 * EXTENT).toFixed(1)} * ${((TEXELS - 1) / TEXELS).toFixed(6)} + ${(0.5 / TEXELS).toFixed(6)};
  }
  float landHeight(vec2 p) { return texture2D(tLand, landUv(p)).r; }
  float landHeat(vec2 p) { return texture2D(tLand, landUv(p)).g; }
  // The surface a mark or a shockwave lies on: the land, or the lake over it.
  float landDrape(vec2 p) { return max(landHeight(p), ${TERRAIN.water.toFixed(2)}); }
  #endif
`;

// Bakes `terrain` into the land uniforms' textures and returns the heights (TEXELS², row z, column x)
// for the ground mesh.
export function bakeLand(land, terrain) {
  const heights = new Float32Array(TEXELS * TEXELS);
  const lands = new Uint16Array(TEXELS * TEXELS * 4);
  const biomes = new Uint8Array(TEXELS * TEXELS * 4);
  const heat = heatField(terrain.fissures);
  const w = new Float64Array(BIOMES.length);
  for (let row = 0; row < TEXELS; row++) {
    const z = -EXTENT + row * STEP;
    for (let col = 0; col < TEXELS; col++) {
      const x = -EXTENT + col * STEP;
      const k = row * TEXELS + col;
      const h = terrain.heightAt(x, z);
      heights[k] = h;
      terrain.biomeAt(x, z, w);
      lands[k * 4] = THREE.DataUtils.toHalfFloat(h);
      lands[k * 4 + 1] = THREE.DataUtils.toHalfFloat(heat[k]);
      lands[k * 4 + 2] = THREE.DataUtils.toHalfFloat(w[FOREST]);
      biomes[k * 4] = Math.round(w[FROST] * 255);
      biomes[k * 4 + 1] = Math.round(w[CRAG] * 255);
      biomes[k * 4 + 2] = Math.round(w[EMBER] * 255);
      biomes[k * 4 + 3] = Math.round(w[MARSH] * 255);
    }
  }
  for (let row = 0; row < TEXELS; row++) {
    for (let col = 0; col < TEXELS; col++) {
      const k = row * TEXELS + col;
      lands[k * 4 + 3] = THREE.DataUtils.toHalfFloat(upNormal(heights, row, col));
    }
  }
  land.tLand.value.dispose();
  land.tBiome.value.dispose();
  land.tLand.value = dataTexture(lands, THREE.HalfFloatType);
  land.tBiome.value = dataTexture(biomes, THREE.UnsignedByteType);
  return heights;
}

// 1 within lavaHalf of a fissure's line, easing to 0 over HEAT_REACH past it.
function heatField(fissures) {
  const heat = new Float32Array(TEXELS * TEXELS);
  const inner = TERRAIN.lavaHalf, outer = TERRAIN.lavaHalf + HEAT_REACH;
  for (const pts of fissures) {
    for (let s = 0; s + 3 < pts.length; s += 2) {
      const ax = pts[s], az = pts[s + 1], bx = pts[s + 2], bz = pts[s + 3];
      const c0 = texel(Math.min(ax, bx) - outer), c1 = texel(Math.max(ax, bx) + outer);
      const r0 = texel(Math.min(az, bz) - outer), r1 = texel(Math.max(az, bz) + outer);
      for (let row = r0; row <= r1; row++) {
        for (let col = c0; col <= c1; col++) {
          const d = distToSegment(-EXTENT + col * STEP, -EXTENT + row * STEP, ax, az, bx, bz);
          const t = Math.min(Math.max((outer - d) / (outer - inner), 0), 1);
          const k = row * TEXELS + col;
          heat[k] = Math.max(heat[k], t * t * (3 - 2 * t));
        }
      }
    }
  }
  return heat;
}

// The normal's y from central differences over the neighbouring texels (one-sided at the edges).
export function upNormal(heights, row, col) {
  const at = (r, c) => heights[Math.min(Math.max(r, 0), TEXELS - 1) * TEXELS + Math.min(Math.max(c, 0), TEXELS - 1)];
  const gx = (at(row, col + 1) - at(row, col - 1)) / (2 * STEP);
  const gz = (at(row + 1, col) - at(row - 1, col)) / (2 * STEP);
  return 1 / Math.sqrt(1 + gx * gx + gz * gz);
}

// The t in [0, 1] where t²(3 − 2t) = y.
function unsmoothstep(y) {
  return 0.5 - Math.sin(Math.asin(1 - 2 * y) / 3);
}

const texel = (v) => Math.min(Math.max(Math.round((v + EXTENT) / STEP), 0), TEXELS - 1);

function dataTexture(data, type) {
  const texture = new THREE.DataTexture(data, TEXELS, TEXELS, THREE.RGBAFormat, type);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

// Until the first run's land is baked (the title screen draws no ground).
function blankTexture(type) {
  const texture = new THREE.DataTexture(type === THREE.HalfFloatType ? new Uint16Array(4) : new Uint8Array(4), 1, 1, THREE.RGBAFormat, type);
  texture.needsUpdate = true;
  return texture;
}
