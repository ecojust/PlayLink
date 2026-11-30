// Water (§5.2): the marsh's lakes as one flat mesh at TERRAIN.water, one draw. It covers every
// shallow or deep cell and the ring of cells around them; where the ground rises through it the depth
// test cuts the shoreline. Its shader reads the depth below each point from the land texture: the
// water clears toward the shore and darkens over the deep, foam gathers where it thins out, two
// scrolling noise layers ripple its normal for the sun's glints, and a fresnel term tints it toward the
// sky's colour (as albedo, so the night pass darkens it like the land). It blends
// over the ground but writes depth, so the night pass lights the lake's surface like the land.
import * as THREE from 'three';
import { TERRAIN } from '../config/balance.js';
import { SHALLOW, DEEP } from '../logic/terrain.js';
import { TILE, N, HALF } from '../logic/grid.js';
import { LAND_PARS } from './land.js';

// Declared here rather than taken from GROUND_PARS, which brings the ground's colour functions too.
const GROUND_TEXTURES = /* glsl */ `
  uniform sampler2D tGroundMask;
  ${LAND_PARS}
`;

const WATER_PARS = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSky;
  varying vec2 vWater;
  const mat2 WATER_ROT = mat2(0.8, 0.6, -0.6, 0.8);
  const vec3 WATER_SHALLOW = vec3(0.03, 0.14, 0.13);
  const vec3 WATER_DEEP = vec3(0.006, 0.04, 0.065);
  const vec3 FOAM = vec3(0.82, 0.88, 0.86);
  // The ripples' height at world point p.
  float ripple(vec2 p) {
    return texture2D(tGroundMask, p / 7.0 + uTime * vec2(0.021, 0.012)).b
      + texture2D(tGroundMask, WATER_ROT * p / 4.3 - uTime * vec2(0.014, 0.023)).b;
  }
`;

const WATER_COLOR = /* glsl */ `
  float wDepth = max(${TERRAIN.water.toFixed(2)} - landHeight(vWater), 0.0);
  float wNoise = texture2D(tGroundMask, WATER_ROT * vWater / 3.1 + uTime * 0.02).b;
  float wFar = smoothstep(0.0, 0.9, wDepth);
  // A band of foam at the edge, and fainter lines that wash in toward it.
  float wFoam = (1.0 - smoothstep(0.0, 0.06, wDepth + (wNoise - 0.5) * 0.06)) * 0.8;
  float wWash = smoothstep(0.55, 0.7, fract(wDepth * 2.5 - uTime * 0.25 + wNoise * 0.6)) * (1.0 - smoothstep(0.05, 0.3, wDepth)) * 0.3;
  wFoam = max(wFoam, wWash);
  // The sky mirrored at a grazing look, from the flat surface's normal.
  float wFresnel = pow(1.0 - clamp(dot(normalize(viewMatrix[1].xyz), normalize(vViewPosition)), 0.0, 1.0), 3.0);
  vec3 wColor = mix(mix(WATER_SHALLOW, WATER_DEEP, wFar), uSky * 0.4, 0.04 + 0.5 * wFresnel);
  diffuseColor.rgb = mix(wColor, FOAM, wFoam);
  diffuseColor.a = max(mix(0.62, 0.94, wFar), wFoam);
`;

const WATER_NORMAL = /* glsl */ `
  float wH = ripple(vWater);
  vec3 wN = normalize(vec3((wH - ripple(vWater + vec2(0.2, 0.0))) * 0.06, 0.2, (wH - ripple(vWater + vec2(0.0, 0.2))) * 0.06));
  normal = normalize((viewMatrix * vec4(wN, 0.0)).xyz);
`;

export class Water {
  // ground: the ground uniforms (their land and mask textures); shared: { uTime }; sky: the hemisphere
  // light's sky colour, which the surface mirrors.
  constructor(scene, ground, shared, sky) {
    this.scene = scene;
    this.material = new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0, transparent: true });
    this.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, ground, shared, { uSky: { value: sky } });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vWater;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWater = position.xz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${GROUND_TEXTURES}\n${WATER_PARS}`)
        .replace('#include <map_fragment>', WATER_COLOR)
        .replace('#include <normal_fragment_maps>', WATER_NORMAL);
    };
    this.mesh = null; // made by setLand
  }

  // A run's water, from the terrain's cell classes.
  setLand(cls) {
    if (this.mesh) {
      this.mesh.geometry.dispose();
      this.scene.remove(this.mesh);
    }
    this.mesh = new THREE.Mesh(waterGeometry(cls), this.material);
    this.mesh.name = 'water';
    this.mesh.receiveShadow = true;
    this.scene.add(this.mesh);
  }
}

// Whether cell (i, j) or one of its eight neighbours holds water.
export function wetCell(cls, i, j) {
  for (let di = -1; di <= 1; di++) {
    for (let dj = -1; dj <= 1; dj++) {
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= N || b >= N) continue;
      const k = cls[a * N + b];
      if (k === SHALLOW || k === DEEP) return true;
    }
  }
  return false;
}

// One quad at the water's surface per wet cell, sharing corners.
export function waterGeometry(cls) {
  const corner = new Map();
  const positions = [];
  const index = [];
  const vertex = (i, j) => {
    const key = i * (N + 1) + j;
    if (!corner.has(key)) {
      corner.set(key, positions.length / 3);
      positions.push(-HALF + i * TILE, TERRAIN.water, -HALF + j * TILE);
    }
    return corner.get(key);
  };
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      if (!wetCell(cls, i, j)) continue;
      const a = vertex(i, j), b = vertex(i + 1, j), c = vertex(i, j + 1), d = vertex(i + 1, j + 1);
      index.push(a, c, b, b, c, d); // counter-clockwise seen from above
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(positions.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  return geometry;
}
