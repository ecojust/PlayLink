// Lava (§5.2): the ember rift's fissures as one ribbon mesh, one draw. Each fissure's line becomes a
// strip TERRAIN.lavaHalf wide either side (and a little more), three vertices across: the middle just
// above its groove's floor, the edges sunk under the banks, so the ground cuts the strip's border ragged
// and it never stands proud as a plank. Past either end of its line the strip closes in a round cap, as
// the lava cells and the groove do (both reach lavaHalf from the line, its ends included). Two noise layers
// drift along the flow into crust plates over molten orange, with hot seams where the crust breaks, a
// slow pulse, and the crust closing up toward the banks. The crust is lit like the ash around it; the
// molten part is emissive above 1, so bloom picks it up, and the night pass leaves it bright because the
// land texture's heat under it counts as light (shaders/lightfield.js).
import * as THREE from 'three';
import { TERRAIN } from '../config/balance.js';

const MARGIN = 0.2; // m the strip reaches past the lava's edge, under the banks
const LIFT = 0.12; // m above the groove's floor, mid-stream
const SINK = 0.15; // m the edges sit below the ground at the lava's border
const SAMPLE = 0.8; // m between the strip's cross-sections, at most

const LAVA_PARS = /* glsl */ `
  uniform sampler2D tGroundMask;
  uniform float uTime;
  varying vec2 vLava;
  float lCrust;
  vec3 lMolten;
`;

const LAVA_FRAGMENT = /* glsl */ `
  float lFlow = uTime * 0.35;
  vec2 lAt = vec2(vLava.x - lFlow, vLava.y * ${(TERRAIN.lavaHalf + MARGIN).toFixed(2)});
  float lNoise = texture2D(tGroundMask, lAt / 5.0).b * 0.6
    + texture2D(tGroundMask, mat2(0.8, 0.6, -0.6, 0.8) * vec2(lAt.x + lFlow * 0.4, lAt.y) / 2.3 + 0.3).b * 0.4;
  float lCrustAt = lNoise + smoothstep(0.45, 1.0, abs(vLava.y)) * 0.6;
  lCrust = smoothstep(0.62, 0.7, lCrustAt);
  float lPulse = 0.85 + 0.15 * sin(uTime * 1.3 + vLava.x * 0.4);
  lMolten = mix(vec3(1.7, 0.42, 0.06), vec3(3.2, 1.3, 0.3), smoothstep(0.4, 0.2, lNoise)) * lPulse * (1.0 - lCrust);
  lMolten += vec3(1.3, 0.3, 0.04) * (1.0 - smoothstep(0.0, 0.04, abs(lCrustAt - 0.66))) * lCrust;
  diffuseColor.rgb = mix(vec3(0.02, 0.01, 0.008), vec3(0.09, 0.075, 0.07), smoothstep(0.7, 1.0, lCrustAt));
`;

export class Lava {
  // ground: the ground uniforms (their mask texture); shared: { uTime }.
  constructor(scene, ground, shared) {
    this.scene = scene;
    this.material = new THREE.MeshLambertMaterial();
    this.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { tGroundMask: ground.tGroundMask }, shared);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 lava;\nvarying vec2 vLava;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLava = lava;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${LAVA_PARS}`)
        .replace('#include <map_fragment>', LAVA_FRAGMENT)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = lMolten;');
    };
    this.mesh = null; // made by setLand
  }

  // A run's lava, along the terrain's fissures, on the ground's surface heightAt.
  setLand(fissures, heightAt) {
    if (this.mesh) {
      this.mesh.geometry.dispose();
      this.scene.remove(this.mesh);
    }
    this.mesh = new THREE.Mesh(lavaGeometry(fissures, heightAt), this.material);
    this.mesh.name = 'lava';
    this.mesh.receiveShadow = true;
    this.scene.add(this.mesh);
  }
}

// The strips' vertices, three per cross-section; attribute lava is (meters along, -1..1 across).
export function lavaGeometry(fissures, heightAt) {
  const positions = [];
  const along = [];
  const index = [];
  const half = TERRAIN.lavaHalf + MARGIN;
  for (const pts of fissures) {
    const line = resample(capped(pts, half));
    const length = line.at(-1).s;
    const first = positions.length / 3;
    line.forEach(({ x, z, s, dx, dz }, k) => {
      const past = Math.max(half - s, s - (length - half), 0); // m beyond the fissure's own end
      const w = Math.sqrt(Math.max(half * half - past * past, 0));
      const y = heightAt(x, z) + LIFT;
      const lx = x - dz * w, lz = z + dx * w, rx = x + dz * w, rz = z - dx * w;
      positions.push(lx, Math.min(heightAt(lx, lz) - SINK, y), lz, x, y, z, rx, Math.min(heightAt(rx, rz) - SINK, y), rz);
      along.push(s, -1, s, 0, s, 1);
      if (k === 0) return;
      const a = first + (k - 1) * 3;
      index.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5);
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('lava', new THREE.Float32BufferAttribute(along, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

// A fissure's line (flat x, z pairs) run on by reach past either end, straight on from its end segment.
function capped(pts, reach) {
  const n = pts.length;
  const run = (x, z, fromX, fromZ) => {
    const len = Math.hypot(x - fromX, z - fromZ);
    return [x + ((x - fromX) / len) * reach, z + ((z - fromZ) / len) * reach];
  };
  return [...run(pts[0], pts[1], pts[2], pts[3]), ...pts, ...run(pts[n - 2], pts[n - 1], pts[n - 4], pts[n - 3])];
}

// A fissure's line (flat x, z pairs) as points at most SAMPLE apart, each with its distance s along the
// line and the unit direction (dx, dz) there, averaged over the segments either side.
function resample(pts) {
  const out = [];
  let s = 0;
  for (let k = 0; k + 3 < pts.length; k += 2) {
    const ax = pts[k], az = pts[k + 1], bx = pts[k + 2], bz = pts[k + 3];
    const len = Math.hypot(bx - ax, bz - az);
    const steps = Math.ceil(len / SAMPLE);
    for (let t = k === 0 ? 0 : 1; t <= steps; t++) {
      out.push({ x: ax + ((bx - ax) * t) / steps, z: az + ((bz - az) * t) / steps, s: s + (len * t) / steps, dx: (bx - ax) / len, dz: (bz - az) / len });
    }
    s += len;
  }
  const dirs = out.map(({ dx, dz }) => [dx, dz]);
  for (let k = 1; k < out.length - 1; k++) {
    const dx = dirs[k - 1][0] + dirs[k + 1][0], dz = dirs[k - 1][1] + dirs[k + 1][1];
    const len = Math.hypot(dx, dz);
    out[k].dx = dx / len;
    out[k].dz = dz / len;
  }
  return out;
}
