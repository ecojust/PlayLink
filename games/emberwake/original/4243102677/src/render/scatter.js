// Ground scatter (§5.2): grass tufts that sway in the wind, pebbles, fallen leaves, mushrooms and
// small flowers, and what grows or lies only in the lands: reeds along the marsh's shallows, snowy pine
// saplings and ice shards in the frost, basalt rocks over the ash and strewn through the crater. Some
// 17,000 instances in nine draw calls. Instances live in a square window that wraps around the view:
// each keeps its place modulo the window size, so what grows where is a pure function of the world
// position (deterministic, purely visual, never streamed). Density comes from the same layers the
// ground is painted with (the meadow's, the lands' biome weights and what covers them), everything
// stands on landHeight, nothing but reeds grows in water, nothing on the lava, and nothing within 8 m
// of the heart fire.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { jitter, place } from '../models/kit.js';
import { createRng } from '../core/rng.js';
import { GROUND_PARS } from './terrain.js';
import { TERRAIN } from '../config/balance.js';

const WINDOW = 88; // meters; covers the view at the widest zoom and any yaw
const TAU = Math.PI * 2;

const SCATTER_PARS = /* glsl */ `
  attribute vec4 aSeed; // x, z in [0, window), yaw, random
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aTint; // 0 keeps the vertex colour, 1 multiplies it by the instance colour
  attribute float aSway; // 0 at the root, 1 at the tip
  uniform float uTime;
  uniform vec2 uCenter;
  uniform float uWindow;
  uniform vec4 uDensity; // keep = x + y * dry + z * dirt + w * (patch - 0.5)
  uniform vec4 uBiome; //  + frost, crag, ember, marsh weights
  uniform vec4 uCover; //  + snow, rock, ash, wet mud (landCover)
  uniform float uDepth; //  m below the water's surface it still grows
  uniform float uCraterKeep; //  + this within the crater and just past its rim
  uniform vec3 uCrater; // x, z, radius
  ${GROUND_PARS}
  vec3 scatterRotate(vec3 v, float c, float s) {
    return vec3(v.x * c + v.z * s, v.y, v.z * c - v.x * s);
  }
`;

const PLACE = /* glsl */ `
  vec2 sBase = aSeed.xy + uWindow * floor((uCenter - aSeed.xy) / uWindow + 0.5);
  vec4 sLayers = groundLayers(sBase, 0.5);
  float sPatch = texture2D(tGroundMask, sBase / 13.0 + 0.61).b;
  vec4 sLandAt = texture2D(tLand, landUv(sBase)); // height, heat, forest, up-normal
  float sLand = sLandAt.r;
  vec4 sBiome = texture2D(tBiome, landUv(sBase));
  vec4 sCover = landCover(sBase, sLand, sLandAt.a, sPatch, sBiome);
  float sKeep = dot(uDensity, vec4(1.0, sLayers.x, sLayers.y, sPatch - 0.5)) - sLayers.z * 2.0
    + dot(uBiome, sBiome) + dot(uCover, sCover)
    + uCraterKeep * (1.0 - smoothstep(0.8, 1.4, length(sBase - uCrater.xy) / uCrater.z))
    - 4.0 * smoothstep(uDepth, uDepth + 0.1, ${TERRAIN.water.toFixed(2)} - sLand)
    - 4.0 * smoothstep(0.8, 0.9, sLandAt.g);
  float sGrow = clamp((sKeep - aSeed.w) * 6.0, 0.0, 1.0); // shrink away rather than pop
  vec2 sEdge = abs(sBase - uCenter) / uWindow;
  sGrow *= 1.0 - smoothstep(0.38, 0.5, max(sEdge.x, sEdge.y));
  sGrow *= smoothstep(8.0, 9.5, length(sBase));
  float sScale = aSize * sGrow;
  float sCos = cos(aSeed.z);
  float sSin = sin(aSeed.z);
`;

const TINT = /* glsl */ `
  vColor.rgb *= mix(vec3(1.0), aColor, aTint);
  #ifdef GROUND_TINT
    vColor.rgb *= groundColor(sLayers);
  #endif
`;

// A slow gust rolling across the field on top of a quicker flutter.
const MOVE = /* glsl */ `
  vec3 transformed = scatterRotate(position, sCos, sSin) * sScale;
  float sWind = sin(uTime * 1.7 + sBase.x * 0.35 + sBase.y * 0.22) * 0.6
    + sin(uTime * 0.63 + sBase.x * 0.07 - sBase.y * 0.05) * 0.8;
  transformed.xz += vec2(0.8, 0.45) * (sWind * aSway * aSway * sScale * 0.22) + sBase;
  transformed.y += sLand;
`;

// Flat and thin parts are two-sided but always lit as if they faced up, like the ground under them.
const NO_FLIP = /* glsl */ `
  float faceDirection = gl_FrontFacing ? 1.0 : -1.0;
  vec3 normal = normalize(vNormal);
  vec3 nonPerturbedNormal = normal;
`;

const GRASS_TINTS = [[1, 1, 1], [1.12, 1.05, 0.8], [0.92, 1.06, 0.92], [1.05, 0.98, 0.85]];
const REED_TINTS = [[1, 1, 1], [1.15, 1.08, 0.85], [0.9, 1.02, 0.95]];
const PINE_TINTS = [[1, 1, 1], [0.9, 1.05, 1], [1.08, 1.04, 0.95]];

// density: [base, dry, dirt, patch]; biome: [frost, crag, ember, marsh]; cover: [snow, rock, ash, wet].
const BARE = [-3, -3, -3, -1.5]; // the meadow's scatter shuns what the lands lay over it
const KINDS = [
  { count: 11000, size: [0.26, 0.46], density: [0.7, 0.1, -1.4, 0.9], biome: [-0.3, 0, -0.6, 0], cover: BARE, tints: GRASS_TINTS, build: grassTuft, side: THREE.DoubleSide, groundTint: true },
  { count: 900, size: [0.06, 0.18], density: [0.15, 0.1, 0.6, 0.3], biome: [0, 0.3, 0.2, 0], cover: [-1, 0.4, 0, -0.6], colors: [0x7d8288, 0x55595e, 0x8a8478, 0x6b645a], build: pebble, flatShading: true },
  { count: 1100, size: [0.8, 1.3], density: [0.2, 0, 0.1, 0.8], biome: [-1, -0.4, -1, 0], cover: BARE, colors: [0xb5652b, 0xc9a13b, 0x8a3b22, 0x6b5a2a], build: leafCluster, side: THREE.DoubleSide },
  { count: 260, size: [0.8, 1.4], density: [0.25, -0.4, -0.3, 0.9], biome: [-1, -0.4, -1, 0.2], cover: BARE, colors: [0x8e3b2a, 0xb5703a, 0xc9b28a], build: mushroomCluster },
  { count: 800, size: [0.8, 1.3], density: [0.1, 0.3, -1, 1.2], biome: [-1, -0.4, -1, 0], cover: BARE, colors: [0xe8d77a, 0xb9a6d9, 0xe8e2d0, 0xd9a0a0], build: flowerCluster, side: THREE.DoubleSide },
  { count: 1800, size: [1, 1.7], density: [-0.9, 0, 0, 0.8], biome: [0, 0, 0, 0.5], cover: [-3, -3, 0, 1.4], depth: 0.45, tints: REED_TINTS, build: reedClump, side: THREE.DoubleSide },
  { count: 360, size: [0.8, 2], density: [-0.95, 0, 0, 1], biome: [1.3, 0, 0, 0], cover: [0.1, -2, 0, -3], tints: PINE_TINTS, build: snowyPine, flatShading: true },
  { count: 420, size: [0.5, 1.4], density: [-1.1, 0, 0, 0.9], biome: [1, 0, 0, 0], cover: [0.4, 0.2, 0, -3], colors: [0xcfeaf5, 0xa9d4e8, 0xe4f3f8], build: iceShards, flatShading: true },
  { count: 800, size: [0.18, 0.75], density: [-1.05, 0, 0, 0.8], biome: [0, 0, 1.1, 0], cover: [-1, 0.2, 0, -2], crater: 1.6, colors: [0x2b2725, 0x3a3431, 0x4a423c, 0x241f1d], build: basalt, flatShading: true },
];

const _color = new THREE.Color();

export class Scatter {
  constructor(scene, groundUniforms) {
    this.uniforms = {
      uTime: { value: 0 },
      uCenter: { value: new THREE.Vector2() },
      uWindow: { value: WINDOW },
      uCrater: { value: new THREE.Vector3(1e4, 1e4, 1) }, // none until setLand
    };
    const rng = createRng(71);
    this.meshes = KINDS.map((kind) => {
      const mesh = new THREE.Mesh(instancedGeometry(kind, rng.fork()), this.material(kind, groundUniforms));
      mesh.frustumCulled = false; // placed in the vertex shader
      mesh.receiveShadow = true;
      mesh.userData.count = kind.count;
      scene.add(mesh);
      return mesh;
    });
  }

  material(kind, groundUniforms) {
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: kind.side ?? THREE.FrontSide, flatShading: !!kind.flatShading });
    if (kind.groundTint) material.defines = { GROUND_TINT: '' };
    const where = {
      uDensity: { value: new THREE.Vector4(...kind.density) },
      uBiome: { value: new THREE.Vector4(...kind.biome) },
      uCover: { value: new THREE.Vector4(...kind.cover) },
      uDepth: { value: kind.depth ?? 0 },
      uCraterKeep: { value: kind.crater ?? 0 },
    };
    const flat = kind.side === THREE.DoubleSide;
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, groundUniforms, this.uniforms, where);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${SCATTER_PARS}`)
        .replace('#include <uv_vertex>', `#include <uv_vertex>\n${PLACE}`)
        .replace('#include <color_vertex>', `#include <color_vertex>\n${TINT}`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = scatterRotate(normal, sCos, sSin);')
        .replace('#include <begin_vertex>', MOVE);
      if (flat) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', NO_FLIP);
    };
    return material;
  }

  // A run's land: where its crater lies.
  setLand(terrain) {
    const { x, z, radius } = terrain.crater;
    this.uniforms.uCrater.value.set(x, z, radius);
  }

  // f in 0..1 scales every kind's instance count (quality presets).
  setDensity(f) {
    for (const mesh of this.meshes) mesh.geometry.instanceCount = Math.round(mesh.userData.count * f);
  }

  // cx, cz: the centre of the window, a little ahead of the camera target.
  update(time, cx, cz) {
    this.uniforms.uTime.value = time;
    this.uniforms.uCenter.value.set(cx, cz);
  }
}

function instancedGeometry(kind, rng) {
  const geometry = new THREE.InstancedBufferGeometry().copy(kind.build(rng));
  const { count } = kind;
  const seeds = new Float32Array(count * 4);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    seeds[i * 4] = rng.next() * WINDOW;
    seeds[i * 4 + 1] = rng.next() * WINDOW;
    seeds[i * 4 + 2] = rng.next() * TAU;
    seeds[i * 4 + 3] = rng.next();
    if (kind.tints) colors.set(rng.pick(kind.tints), i * 3);
    else _color.setHex(rng.pick(kind.colors)).toArray(colors, i * 3);
    sizes[i] = rng.range(kind.size[0], kind.size[1]);
  }
  geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
  geometry.setAttribute('aColor', new THREE.InstancedBufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.InstancedBufferAttribute(sizes, 1));
  geometry.instanceCount = count;
  return geometry;
}

// Adds the per-vertex scatter attributes to a part, in place: vertex colour (white or given, shaded
// by height), whether the instance colour applies, and sway from the part's height.
function paint(geo, { color = 0xffffff, tint = 1, swayHeight = 0, shade = null }) {
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tints = new Float32Array(pos.count).fill(tint);
  const sway = new Float32Array(pos.count);
  _color.setHex(color);
  for (let i = 0; i < pos.count; i++) {
    const k = shade ? shade(pos.getY(i)) : 1;
    colors[i * 3] = _color.r * k;
    colors[i * 3 + 1] = _color.g * k;
    colors[i * 3 + 2] = _color.b * k;
    sway[i] = swayHeight ? Math.min(pos.getY(i) / swayHeight, 1) : 0;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aTint', new THREE.BufferAttribute(tints, 1));
  geo.setAttribute('aSway', new THREE.BufferAttribute(sway, 1));
  for (const name of Object.keys(geo.attributes)) {
    if (!['position', 'normal', 'color', 'aTint', 'aSway'].includes(name)) geo.deleteAttribute(name);
  }
  return geo;
}

// Faces up, so it shades like the ground beneath it.
function upNormals(geometry) {
  const n = geometry.attributes.position.count;
  const normals = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) normals[i * 3 + 1] = 1;
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return geometry;
}

// A flat-shaded stone with its corners shared: the faces come from the shader's derivatives, so the
// per-face vertex copies only cost vertex work.
function faceted(geometry) {
  for (const name of Object.keys(geometry.attributes)) if (name !== 'position') geometry.deleteAttribute(name);
  const merged = mergeVertices(geometry);
  merged.computeVertexNormals();
  return merged;
}

// Five curved blades leaning out from the centre; unit height (aSize is the height in meters). Dark
// at the root and bright, warmer tips, so each tuft reads as a stroke of sunlit grass.
function grassTuft(rng) {
  const positions = [];
  const index = [];
  for (let b = 0; b < 5; b++) {
    const phi = (b / 5) * TAU + rng.range(-0.4, 0.4);
    const lean = rng.range(0.2, 0.45);
    const height = rng.range(0.75, 1);
    const offset = rng.range(0.03, 0.1);
    const cx = Math.cos(phi), cz = Math.sin(phi);
    const wx = -cz * 0.1, wz = cx * 0.1; // half-width across the lean
    const at = (t, w) => {
      const bend = lean * t * t;
      positions.push(cx * (offset + bend) + wx * w, t * height, cz * (offset + bend) + wz * w);
    };
    const first = positions.length / 3;
    at(0, -1);
    at(0, 1);
    at(0.5, -0.7);
    at(0.5, 0.7);
    at(1, 0);
    index.push(first, first + 1, first + 2, first + 1, first + 3, first + 2, first + 2, first + 3, first + 4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  const tuft = paint(upNormals(geometry), { swayHeight: 1, shade: (y) => 0.55 + 0.85 * y });
  const colors = tuft.attributes.color;
  for (let i = 0; i < colors.count; i++) {
    const y = tuft.attributes.position.getY(i);
    colors.setX(i, colors.getX(i) * (1 + 0.12 * y));
    colors.setZ(i, colors.getZ(i) * (1 - 0.25 * y));
  }
  return tuft;
}

// A flattened, lumpy stone half sunk into the ground; unit radius.
function pebble() {
  const geometry = faceted(jitter(new THREE.IcosahedronGeometry(1, 0), 0.22, 7));
  place(geometry, [0, 0.2, 0], [0, 0, 0], [1, 0.55, 1]);
  return paint(geometry, { shade: (y) => 0.85 + 0.25 * y });
}

// Three overlapping leaves lying flat, a few millimetres apart so they never z-fight.
function leafCluster(rng) {
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const length = rng.range(0.12, 0.18);
    const width = rng.range(0.055, 0.08);
    const leaf = new THREE.BufferGeometry();
    leaf.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0, -length / 2, width / 2, 0, 0, 0, 0.012, length / 2, -width / 2, 0, 0,
    ], 3));
    leaf.setIndex([0, 1, 2, 0, 2, 3]);
    place(leaf, [rng.range(-0.12, 0.12), 0.015 + i * 0.004, rng.range(-0.12, 0.12)], [0, rng.next() * TAU, 0]);
    const shade = rng.range(0.8, 1.1);
    parts.push(paint(upNormals(leaf), { shade: () => shade }));
  }
  return mergeGeometries(parts);
}

// A big and a small toadstool: cream stems, caps in the instance colour, darker at the rim.
function mushroomCluster() {
  const parts = [];
  for (const [x, z, s, tilt] of [[0, 0, 1, 0.05], [0.08, 0.05, 0.6, 0.3]]) {
    const stem = paint(new THREE.CylinderGeometry(0.028, 0.036, 0.11, 6, 1, true), { color: 0xd8cdb0, tint: 0 });
    place(stem, [0, 0.055, 0]);
    const cap = paint(new THREE.SphereGeometry(0.075, 8, 4, 0, TAU, 0, Math.PI / 2), { shade: (y) => 0.7 + 4 * y });
    place(cap, [0, 0.1, 0], [0, 0, 0], [1, 0.62, 1]);
    for (const part of [stem, cap]) parts.push(place(place(part, [0, 0, 0], [tilt, 0, tilt * 0.5], s), [x, 0, z]));
  }
  return mergeGeometries(parts);
}

// Three stems with five-petal heads at different heights; petals in the instance colour.
function flowerCluster(rng) {
  const parts = [];
  const tallest = 0.28;
  for (let i = 0; i < 3; i++) {
    const h = rng.range(0.14, tallest);
    const x = rng.range(-0.12, 0.12), z = rng.range(-0.12, 0.12);
    const stem = place(new THREE.CylinderGeometry(0.006, 0.008, h, 3, 1, true), [x, h / 2, z]);
    parts.push(paint(stem, { color: 0x5f7a3a, tint: 0, swayHeight: tallest }));

    const positions = [x, h + 0.012, z];
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU;
      const r = k % 2 === 0 ? 0.045 : 0.018;
      positions.push(x + Math.cos(a) * r, h + (k % 2 === 0 ? 0.006 : 0), z + Math.sin(a) * r);
    }
    const index = [];
    for (let k = 0; k < 10; k++) index.push(0, 1 + k, 1 + ((k + 1) % 10));
    const head = new THREE.BufferGeometry();
    head.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    head.setIndex(index);
    const painted = paint(upNormals(head), { swayHeight: tallest });
    // The heart of the flower (vertex 0) is golden and keeps its colour.
    _color.setHex(0xe8c33a);
    painted.attributes.color.setXYZ(0, _color.r, _color.g, _color.b);
    painted.attributes.aTint.setX(0, 0);
    parts.push(painted);
  }
  return mergeGeometries(parts);
}

// Seven reeds, thin blades taller than the grass, every third tipped with a brown seed head; unit
// height.
function reedClump(rng) {
  const parts = [];
  for (let b = 0; b < 7; b++) {
    const h = rng.range(0.55, 1);
    const w = rng.range(0.012, 0.02);
    const blade = new THREE.BufferGeometry();
    blade.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, -w * 0.6, h * 0.6, 0, w * 0.6, h * 0.6, 0, 0, h, 0], 3));
    blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
    const reed = [paint(upNormals(blade), { color: 0x9aa55a, swayHeight: 1, shade: (y) => 0.6 + 0.8 * y })];
    if (b % 3 === 0) reed.push(paint(place(new THREE.CylinderGeometry(0.022, 0.018, 0.14, 4, 1, true), [0, h * 0.82, 0]), { color: 0x5a3a22, tint: 0, swayHeight: 1 }));
    parts.push(place(mergeGeometries(reed), [rng.range(-0.12, 0.12), 0, rng.range(-0.12, 0.12)], [rng.range(0.05, 0.25), rng.next() * TAU, 0]));
  }
  return mergeGeometries(parts);
}

// A young pine: a short trunk under three tiers of dark needles, white toward each tier's top where
// the snow lies; unit height.
function snowyPine() {
  const parts = [paint(place(new THREE.CylinderGeometry(0.035, 0.05, 0.2, 5, 1, true), [0, 0.1, 0]), { color: 0x4a3526, tint: 0 })];
  for (const [y, r, h] of [[0.15, 0.36, 0.45], [0.42, 0.27, 0.38], [0.66, 0.17, 0.34]]) {
    const tier = paint(place(new THREE.ConeGeometry(r, h, 7, 3, true), [0, y + h / 2, 0]), { color: 0x27402f, swayHeight: 4, shade: (py) => 0.7 + 0.5 * (py - y) / h });
    const pos = tier.attributes.position;
    _color.setHex(0xe6edf5);
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) < y + h * 0.6) continue;
      tier.attributes.color.setXYZ(i, _color.r, _color.g, _color.b);
      tier.attributes.aTint.setX(i, 0);
    }
    parts.push(tier);
  }
  return mergeGeometries(parts);
}

// Three to four ice crystals leaning out of the snow, long and faceted; unit height.
function iceShards(rng) {
  const parts = [];
  const n = rng.int(3, 4);
  for (let i = 0; i < n; i++) {
    const h = i === 0 ? 1 : rng.range(0.4, 0.75);
    const shard = faceted(jitter(new THREE.OctahedronGeometry(1, 0), 0.12, 3 + i));
    place(shard, [0, h * 0.42, 0], [0, rng.next() * TAU, 0], [rng.range(0.1, 0.16), h * 0.55, rng.range(0.08, 0.13)]);
    const a = rng.next() * TAU;
    const out = i === 0 ? 0 : 1;
    place(shard, [Math.cos(a) * 0.12 * out, 0, Math.sin(a) * 0.12 * out], [Math.cos(a) * 0.35 * out, 0, Math.sin(a) * 0.35 * out]);
    parts.push(paint(shard, { shade: (y) => 0.85 + 0.35 * y }));
  }
  return mergeGeometries(parts);
}

// A jagged block of cooled basalt, half sunk; unit radius.
function basalt() {
  const geometry = faceted(jitter(new THREE.DodecahedronGeometry(1, 0), 0.3, 13));
  place(geometry, [0, 0.15, 0], [0, 0, 0], [1, 0.7, 0.85]);
  return paint(geometry, { shade: (y) => 0.75 + 0.3 * y });
}
