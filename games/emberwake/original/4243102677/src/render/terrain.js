// Ground (§5.2): one mesh over the sim's landscape, coloured entirely in its shader. Its vertices are
// the land's heights (render/land.js) every 0.625 m over the world and in widening steps past it out
// into the fog, with normals worked out on the CPU. A large-scale mask texture decides where the moss
// dries to straw and where bare dirt shows through; a small-scale detail texture adds painted dabs,
// grass ticks and grit. Both are sampled at two scales, one of them rotated, so no tile ever lines
// up. Bare dirt gets a darker rim where it meets the grass, like an inked edge. The ground around the
// heart fire (at the origin) is trodden to dirt with a ring of ash. Out in the five lands the biome
// mask paints darker moss under the forest, rock on steep slopes and crag outcrops (projected three
// ways so cliffs don't stretch), snow on the frost's high flat ground, wet mud at the lakes' shores
// and ash with glowing cracks in the ember rift, which also glows where lava runs near. The same dabs
// drive a tiny bump and some roughness variation so a low sun rakes across it. The gloom past the
// playable square is added later, in the composite pass.
import * as THREE from 'three';
import { PALETTE, canvasTexture, fbm } from '../models/kit.js';
import { clamp } from '../core/math.js';
import { createRng } from '../core/rng.js';
import { TERRAIN } from '../config/balance.js';
import { LAND_PARS, EXTENT, STEP, TEXELS } from './land.js';

const WORLD_HALF = 100; // m: the mesh is at full detail over the world...
export const MESH_STEP = STEP; // ...a vertex on every texel, so the shaders' landHeight follows its triangles
const REACH = 320; // ...and runs out this far in widening steps, far past where fog and gloom hide it
const SKIRT_GROWTH = 1.35; // each step past the world this much longer than the one before
const TEXTURE_SIZE = 256;
const TICKS = 2600;
// The meadow is a touch greener than PALETTE.moss and the straw a golden olive only a little
// brighter, so dry patches read as a change of hue rather than as blotches.
const MOSS = 0x64763e;
const DRY = 0x8c8242;
const BUMP = 0.03; // meters of relief between the lowest and highest clump
const ROUGHNESS = 0.92;

// fbm clusters around 0.47 with a spread of ~0.12; stretch it over most of 0..255 so the
// thresholds in the shader have room to work.
const stretch = (n) => 255 * clamp((n - 0.47) * 2.2 + 0.5, 0, 1);

// Shared with the ground scatter, which places and tints its instances from the same layers.
// land: the land uniforms (render/land.js).
export function createGroundUniforms(land) {
  return {
    ...land,
    tGroundMask: { value: maskTexture() },
    tGroundDetail: { value: detailTexture() },
    uMoss: { value: new THREE.Color(MOSS) },
    uDry: { value: new THREE.Color(DRY) },
    uDirt: { value: new THREE.Color(PALETTE.dirt) },
    uAsh: { value: new THREE.Color(0x4a4038) },
  };
}

export const GROUND_PARS = /* glsl */ `
  uniform sampler2D tGroundMask;
  uniform sampler2D tGroundDetail;
  uniform vec3 uMoss;
  uniform vec3 uDry;
  uniform vec3 uDirt;
  uniform vec3 uAsh;
  ${LAND_PARS}

  const mat2 GROUND_ROT = mat2(0.8, 0.6, -0.6, 0.8);

  // x: dry grass, y: bare dirt, z: ash, w: brightness at world point p. clumps (0..1; 0.5 where
  // unknown) roughens the borders between the layers.
  vec4 groundLayers(vec2 p, float clumps) {
    vec3 m = texture2D(tGroundMask, p / 97.0).rgb * 0.62 + texture2D(tGroundMask, GROUND_ROT * p / 41.0 + 0.37).rgb * 0.38;
    float c = clumps - 0.5;
    float r = length(p);
    float rw = r + (m.b - 0.5) * 4.0 + c * 1.6; // wobbly distance for the clearing's ragged edge
    float worn = 1.0 - smoothstep(6.5, 9.5, rw);
    float dry = max(smoothstep(0.5, 0.72, m.r + c * 0.2), (1.0 - smoothstep(8.0, 13.0, rw)) * 0.4);
    float dirt = max(smoothstep(0.62, 0.74, m.g + c * 0.25), worn);
    float ash = 1.0 - smoothstep(1.4, 3.2, r + c * 1.2);
    return vec4(dry, dirt, ash, m.b);
  }

  vec3 groundColor(vec4 layers) {
    vec3 col = mix(uMoss, uDry, layers.x);
    col = mix(col, uDirt, layers.y);
    col = mix(col, uAsh, layers.z);
    return col * (0.88 + 0.24 * layers.w);
  }

  // What the lands lay over the meadow at world point p, of height y and up-normal ny:
  //   x: snow, y: bare rock, z: ash, w: wet mud.
  vec4 landCover(vec2 p, float y, float ny, float clumps, vec4 b) {
    float c = clumps - 0.5;
    float slope = 1.0 - ny;
    float outcrop = b.g * smoothstep(0.6, 0.72, texture2D(tGroundMask, p / 23.0 + 0.19).g + c * 0.3);
    float rock = max(smoothstep(0.1, 0.22, slope + c * 0.06), outcrop);
    float snow = b.r * smoothstep(0.78, 0.9, ny + c * 0.12) * smoothstep(0.8, 2.4, y + c * 1.6);
    float ash = smoothstep(0.3, 0.7, b.b + c * 0.4);
    float wet = 1.0 - smoothstep(${(TERRAIN.water + 0.05).toFixed(2)}, ${(TERRAIN.water + 0.5).toFixed(2)}, y + c * 0.25);
    return vec4(snow, rock * (1.0 - snow), ash, wet * (1.0 - rock));
  }
`;

// Mikkelsen's surface-gradient bump with unnormalised screen derivatives, so h is in meters
// whatever the zoom.
const BUMP_PARS = /* glsl */ `
  uniform float uBump;
  vec3 groundBump(vec3 pos, vec3 n, float h, float faceDir) {
    vec3 sx = dFdx(pos);
    vec3 sy = dFdy(pos);
    vec3 r1 = cross(sy, n);
    vec3 r2 = cross(n, sx);
    float det = dot(sx, r1) * faceDir;
    vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
    return normalize(abs(det) * n - grad);
  }
`;

const LAND_COLORS = /* glsl */ `
  const vec3 FOREST_MOSS = vec3(0.16, 0.24, 0.09);
  const vec3 ROCK_LIGHT = vec3(0.4, 0.38, 0.35);
  const vec3 ROCK_DARK = vec3(0.16, 0.15, 0.14);
  const vec3 SNOW = vec3(0.86, 0.9, 0.97);
  const vec3 ASH_LAND = vec3(0.1, 0.085, 0.08);
  const vec3 MUD = vec3(0.1, 0.08, 0.05);
  const vec3 CRACK_GLOW = vec3(1.5, 0.4, 0.07);
  varying float vLandY;
  varying vec3 vLandN;
`;

const GROUND_FRAGMENT = /* glsl */ `
  vec4 gDetailA = texture2D(tGroundDetail, vGround / 6.3);
  vec4 gDetailB = texture2D(tGroundDetail, GROUND_ROT * vGround / 4.1 + 0.5);
  float gClumps = gDetailA.r * 0.65 + gDetailB.r * 0.35;
  float gTicks = gDetailA.g + gDetailB.g - 1.0; // signed: dark and light grass ticks
  float gGrit = gDetailB.b * 0.6 + gDetailA.b * 0.4;
  vec4 gLayers = groundLayers(vGround, gClumps);
  vec3 gN = normalize(vLandN);
  vec4 gLand = texture2D(tLand, landUv(vGround)); // height, heat, forest, up-normal
  vec4 gCover = landCover(vGround, vLandY, gN.y, gClumps, texture2D(tBiome, landUv(vGround)));
  float gForest = gLand.b;
  float gBare = max(max(gCover.x, gCover.y), max(gCover.z, gCover.w));
  float gGrass = (1.0 - max(gLayers.y, gLayers.z)) * (1.0 - gBare);
  float gRim = 1.0 - abs(gLayers.y * 2.0 - 1.0); // peaks where the dirt meets the grass
  vec3 gColor = groundColor(gLayers);
  gColor = mix(gColor, FOREST_MOSS * (0.8 + 0.5 * gLayers.w), gForest * (1.0 - gLayers.y) * 0.75);
  // Rock, projected along the axis its face turns to most, with darker ledges across the cliffs.
  // Its grit and clumps are projected the same way, so the meadow's top-down detail does not
  // smear down a cliff face. Sampled only where there is rock: most of the land has none.
  float gStrata = 0.0;
  vec3 gRock = ROCK_DARK;
  if (gCover.y > 0.0) {
    vec3 gW = pow(abs(gN), vec3(4.0));
    gW /= gW.x + gW.y + gW.z;
    vec2 gFaceX = vec2(vGround.y, vLandY), gFaceZ = vec2(vGround.x, vLandY);
    float gStone = texture2D(tGroundMask, gFaceX / 7.0).b * gW.x
      + texture2D(tGroundMask, vGround / 7.0).b * gW.y
      + texture2D(tGroundMask, gFaceZ / 7.0).b * gW.z;
    vec4 gRockDetail = texture2D(tGroundDetail, gFaceX / 2.3) * gW.x
      + texture2D(tGroundDetail, vGround / 2.3) * gW.y
      + texture2D(tGroundDetail, gFaceZ / 2.3) * gW.z;
    gGrit = mix(gGrit, gRockDetail.b, gCover.y);
    gClumps = mix(gClumps, gRockDetail.r, gCover.y);
    gStrata = smoothstep(0.3, 0.7, 0.5 + 0.5 * sin(vLandY * 4.0 + gStone * 5.0));
    gRock = mix(ROCK_DARK, ROCK_LIGHT, gStone) * (0.7 + 0.35 * gStrata);
  }
  gColor = mix(gColor, MUD * (0.85 + 0.3 * gGrit), gCover.w);
  gColor = mix(gColor, ASH_LAND * (0.8 + 0.5 * gGrit), gCover.z);
  gColor = mix(gColor, gRock, gCover.y);
  gColor = mix(gColor, SNOW * (0.94 + 0.08 * gClumps), gCover.x);
  gColor *= mix(0.86 + 0.28 * gGrit, 1.0, gGrass) * mix(0.84, 1.1, smoothstep(0.3, 0.7, gClumps));
  gColor *= 1.0 + gTicks * gGrass * vec3(1.15, 1.05, 0.7); // cool dark ticks, warm light ones
  gColor *= 1.0 - 0.3 * gRim * gRim * (1.0 - gBare);
  diffuseColor.rgb *= gColor;
  float groundHeight = gClumps * 0.6 + gGrit * 0.3 + gTicks * 0.4 * gGrass + gStrata * gCover.y;
  float groundDirt = max(gLayers.y, gCover.w * 2.0 - gCover.x * 1.5);
  float groundGrit = gGrit;
  // Cracks glow in the ash: thin lines where the dabs cross their middle, hottest near the lava.
  vec3 groundGlow = vec3(0.0);
  if (gLand.g > 0.6 && gCover.z > 0.0) {
    float gCrack = 1.0 - smoothstep(0.0, 0.02, abs(texture2D(tGroundDetail, GROUND_ROT * vGround / 11.0 + 0.2).r - 0.5));
    groundGlow = CRACK_GLOW * gCrack * gCover.z * smoothstep(0.6, 0.95, gLand.g) * (1.0 - gCover.y);
  }
`;

export class Terrain {
  constructor(scene, groundUniforms) {
    this.scene = scene;
    this.material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: ROUGHNESS, metalness: 0 });
    this.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, groundUniforms, { uBump: { value: BUMP } });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vGround;\nvarying float vLandY;\nvarying vec3 vLandN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xz;\nvLandY = position.y;\nvLandN = normal;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec2 vGround;\n${GROUND_PARS}\n${BUMP_PARS}\n${LAND_COLORS}`)
        .replace('#include <map_fragment>', GROUND_FRAGMENT)
        .replace('#include <roughnessmap_fragment>',
          'float roughnessFactor = roughness + (groundGrit - 0.5) * 0.12 - groundDirt * 0.05;')
        .replace('#include <normal_fragment_maps>',
          'normal = groundBump(-vViewPosition, normal, groundHeight * uBump, faceDirection);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += groundGlow;');
    };
    this.mesh = null; // made by setLand
  }

  // A run's land: heights is bakeLand's sample grid, heightAt the terrain's own function for the
  // steps past the world.
  setLand(heights, heightAt) {
    if (this.mesh) {
      this.mesh.geometry.dispose();
      this.scene.remove(this.mesh);
    }
    this.mesh = new THREE.Mesh(landGeometry(heights, heightAt), this.material);
    this.mesh.name = 'terrain';
    this.mesh.receiveShadow = true;
    this.mesh.renderOrder = 1; // after the props, so the pixels they cover skip the ground shader
    this.scene.add(this.mesh);
  }
}

// The mesh's coordinates along either axis: every MESH_STEP over the world, then widening steps to REACH.
export function landAxis() {
  const inner = [];
  for (let k = 0; k <= 2 * WORLD_HALF / MESH_STEP; k++) inner.push(-WORLD_HALF + k * MESH_STEP);
  const skirt = [];
  for (let v = WORLD_HALF, step = MESH_STEP * SKIRT_GROWTH; v < REACH; step *= SKIRT_GROWTH) skirt.push((v = Math.min(v + step, REACH)));
  return [...skirt.map((v) => -v).reverse(), ...inner, ...skirt];
}

// The ground mesh's own surface over the world, from bakeLand's heights: heightAt is the height (m) at
// (x, z) on the triangles landGeometry draws there, drapeAt the surface a drop floats on (the land, or
// the lake over it). The view stands everything on these, so a model meets the ground drawn under it
// even where the land's heightAt bends sharply between two vertices (a crag's edge). Past the world
// the skirt's triangles grow; nothing stands there, so these keep to the texels out to EXTENT.
export function landSurface(heights) {
  const last = TEXELS - 1;
  const heightAt = (x, z) => {
    const u = clamp((x + EXTENT) / STEP, 0, last), v = clamp((z + EXTENT) / STEP, 0, last);
    const col = Math.min(Math.floor(u), last - 1), row = Math.min(Math.floor(v), last - 1);
    const fx = u - col, fz = v - row;
    const a = row * TEXELS + col;
    const hb = heights[a + 1], hc = heights[a + TEXELS];
    // landGeometry's two triangles a c b and b c d meet along b–c, where fx + fz = 1
    if (fx + fz <= 1) return heights[a] + (hb - heights[a]) * fx + (hc - heights[a]) * fz;
    const hd = heights[a + TEXELS + 1];
    return hd + (hc - hd) * (1 - fx) + (hb - hd) * (1 - fz);
  };
  return { heightAt, drapeAt: (x, z) => Math.max(heightAt(x, z), TERRAIN.water) };
}

export function landGeometry(heights, heightAt) {
  const axis = landAxis();
  const n = axis.length;
  const positions = new Float32Array(n * n * 3);
  for (let row = 0; row < n; row++) {
    const z = axis[row];
    for (let col = 0; col < n; col++) {
      const x = axis[col];
      const k = (row * n + col) * 3;
      positions[k] = x;
      positions[k + 1] = Math.abs(x) <= WORLD_HALF && Math.abs(z) <= WORLD_HALF
        ? heights[Math.round((z + EXTENT) / STEP) * TEXELS + Math.round((x + EXTENT) / STEP)]
        : heightAt(x, z);
      positions[k + 2] = z;
    }
  }
  const index = new Uint32Array((n - 1) * (n - 1) * 6);
  let o = 0;
  for (let row = 0; row < n - 1; row++) {
    for (let col = 0; col < n - 1; col++) {
      const a = row * n + col, b = a + 1, c = a + n, d = c + 1;
      index.set([a, c, b, b, c, d], o); // counter-clockwise seen from above
      o += 6;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

// R: dryness, G: bare dirt, B: brightness; each tiles.
function maskTexture() {
  return canvasTexture('ground-mask', TEXTURE_SIZE, (ctx, size) => {
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const i = (y * size + x) * 4;
        img.data[i] = stretch(fbm(u * 4, v * 4, { octaves: 3, seed: 11, period: 4 }));
        img.data[i + 1] = stretch(fbm(u * 4, v * 4, { octaves: 4, seed: 17, period: 4 }));
        img.data[i + 2] = stretch(fbm(u * 8, v * 8, { octaves: 3, seed: 23, period: 8 }));
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, { color: false });
}

// R: dabs, G: grass ticks on mid-grey, B: grit.
function detailTexture() {
  return canvasTexture('ground-detail', TEXTURE_SIZE, (ctx, size) => {
    const ticks = tickLayer(size);
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const i = (y * size + x) * 4;
        img.data[i] = stretch(fbm(u * 8, v * 8, { octaves: 4, seed: 41, period: 8 }));
        img.data[i + 1] = ticks[i];
        img.data[i + 2] = stretch(fbm(u * 64, v * 64, { octaves: 2, seed: 43, period: 64 }));
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, { color: false });
}

// Grass ticks, dark and light, the way a storybook painter suggests a meadow: tapered strokes that
// lean the same way (toward -Z, up the screen at the default yaw), some fanned in threes from one
// root. A tick that crosses an edge is drawn again on the far side so the tile wraps.
function tickLayer(size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgb(128, 128, 128)';
  ctx.fillRect(0, 0, size, size);
  const rng = createRng(53);
  const wraps = (c, reach) => (c < reach ? [0, size] : c > size - reach ? [0, -size] : [0]);
  for (let s = 0; s < TICKS; s++) {
    const x = rng.next() * size, y = rng.next() * size;
    const grey = rng.chance(0.55) ? rng.int(40, 95) : rng.int(185, 240);
    ctx.fillStyle = `rgba(${grey}, ${grey}, ${grey}, ${rng.range(0.4, 0.85).toFixed(2)})`;
    const blades = rng.chance(0.3) ? 3 : 1;
    for (let b = 0; b < blades; b++) {
      // Canvas +y is world -Z once the texture is flipped onto the ground.
      const angle = Math.PI / 2 + rng.range(-0.45, 0.45) + (b - (blades - 1) / 2) * 0.55;
      const length = rng.range(4, 9);
      const half = rng.range(0.6, 1.1); // half the width at the root
      const dx = Math.cos(angle), dy = Math.sin(angle);
      for (const ox of wraps(x, length)) {
        for (const oy of wraps(y, length)) {
          ctx.beginPath();
          ctx.moveTo(x + ox - dy * half, y + oy + dx * half);
          ctx.lineTo(x + ox + dy * half, y + oy - dx * half);
          ctx.lineTo(x + ox + dx * length, y + oy + dy * length);
          ctx.fill();
        }
      }
    }
  }
  return ctx.getImageData(0, 0, size, size).data;
}
