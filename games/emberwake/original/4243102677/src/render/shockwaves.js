// Pooled additive shockwaves for the bigger bursts: rings that sweep across the ground and domes
// that swell up from it, both lying on the land (landDrape), both glowing at their Fresnel edge. Like the particles, each one is a
// timed instance record evaluated entirely on the GPU.
import * as THREE from 'three';
import { InstanceRing } from './instance-ring.js';
import { effectMesh, FOG_FADE_PARS, ORDER } from './effect-layer.js';
import { LAND_PARS } from './land.js';

const STRIDE = 12; // x z t0 _ | life from to width | r g b _
const RING_SEGMENTS = 24; // a ring's quad drapes over the land in this many strips each way

const TIMING = /* glsl */ `
  uniform float uTime;
  attribute vec4 aWave; // x, z, spawn time
  attribute vec4 aSpan; // life, start radius, end radius, band width
  attribute vec4 aColor;
  varying vec3 vColor;
  #include <fog_pars_vertex>
  ${LAND_PARS}

  // Radius eased out, brightness fading as it grows; false once the wave is over.
  bool wave(out float radius, out float fade) {
    float u = (uTime - aWave.z) / aSpan.x;
    if (u < 0.0 || u >= 1.0) return false;
    float e = 1.0 - (1.0 - u) * (1.0 - u);
    radius = mix(aSpan.y, aSpan.z, e);
    fade = smoothstep(0.0, 0.04, u) * pow(1.0 - u, 1.5);
    return true;
  }
`;

const ringVertex = /* glsl */ `
  ${TIMING}
  varying vec2 vLocal;
  varying float vRadius;
  varying float vWidth;
  void main() {
    float radius, fade;
    if (!wave(radius, fade)) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float extent = radius + aSpan.w;
    vLocal = position.xz * extent;
    vRadius = radius;
    vWidth = aSpan.w;
    vColor = aColor.rgb * fade;
    vec2 p = aWave.xy + vLocal;
    vec4 mvPosition = viewMatrix * vec4(p.x, landDrape(p) + 0.06, p.y, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const ringFragment = /* glsl */ `
  varying vec3 vColor;
  varying vec2 vLocal;
  varying float vRadius;
  varying float vWidth;
  ${FOG_FADE_PARS}
  void main() {
    float r = length(vLocal);
    float x = (r - vRadius) / vWidth;
    float band = exp(-x * x * 4.0);
    float fill = (1.0 - smoothstep(0.0, vRadius, r)) * 0.12 + smoothstep(0.3, 1.0, r / vRadius) * 0.1;
    gl_FragColor = vec4(vColor * (band + fill * step(r, vRadius)) * fogFade(), 1.0);
  }
`;

const domeVertex = /* glsl */ `
  ${TIMING}
  varying vec3 vNormalW;
  varying vec3 vToEye;
  void main() {
    float radius, fade;
    if (!wave(radius, fade)) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    vec3 world = vec3(aWave.x, landDrape(aWave.xy), aWave.y) + position * radius;
    vNormalW = normal;
    vToEye = cameraPosition - world;
    vColor = aColor.rgb * fade;
    vec4 mvPosition = viewMatrix * vec4(world, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const domeFragment = /* glsl */ `
  varying vec3 vColor;
  varying vec3 vNormalW;
  varying vec3 vToEye;
  ${FOG_FADE_PARS}
  void main() {
    float facing = abs(dot(normalize(vNormalW), normalize(vToEye)));
    float rim = pow(1.0 - facing, 2.0) * 0.9 + 0.08;
    gl_FragColor = vec4(vColor * rim * fogFade(), 1.0);
  }
`;

class WavePool {
  constructor(name, capacity, base, shared, vertexShader, fragmentShader) {
    this.ring = new InstanceRing(capacity, STRIDE);
    for (let i = 0; i < capacity; i++) {
      this.ring.data[i * STRIDE + 2] = -1e9; // every slot starts long over
      this.ring.data[i * STRIDE + 4] = 1;
    }
    const geometry = new THREE.InstancedBufferGeometry().copy(base);
    geometry.setAttribute('aWave', this.ring.attribute(4, 0));
    geometry.setAttribute('aSpan', this.ring.attribute(4, 4));
    geometry.setAttribute('aColor', this.ring.attribute(4, 8));
    geometry.instanceCount = capacity;
    this.mesh = effectMesh(geometry, { name, uniforms: shared, vertexShader, fragmentShader, order: ORDER.glow });
  }

  // color: a THREE.Color, already scaled into HDR.
  spawn(x, z, t0, life, from, to, width, color) {
    const d = this.ring.data;
    const o = this.ring.next();
    d[o] = x;
    d[o + 1] = z;
    d[o + 2] = t0;
    d[o + 4] = life;
    d[o + 5] = from;
    d[o + 6] = to;
    d[o + 7] = width;
    d[o + 8] = color.r;
    d[o + 9] = color.g;
    d[o + 10] = color.b;
  }

  flush() {
    this.ring.flush();
  }
}

// land: the land uniforms (land.js), which the waves lie on.
export function createRingPool(capacity, shared, land) {
  const quad = new THREE.PlaneGeometry(2, 2, RING_SEGMENTS, RING_SEGMENTS).rotateX(-Math.PI / 2);
  return new WavePool('ShockRings', capacity, quad, { ...shared, ...land }, ringVertex, ringFragment);
}

export function createDomePool(capacity, shared, land) {
  const dome = new THREE.SphereGeometry(1, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  return new WavePool('ShockDomes', capacity, dome, { ...shared, ...land }, domeVertex, domeFragment);
}
