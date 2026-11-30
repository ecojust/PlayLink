// Loot beams: soft additive columns of light pulsing over dropped items, with a glow pooled on the
// ground at their foot. One instanced draw for all of them; the instance list grows as needed and
// a removed beam's slot is filled by the last one.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { effectMesh, FOG_FADE_PARS, ORDER } from './effect-layer.js';

const HEIGHT = 6;
const RADIUS = 0.35;
const GLOW_RADIUS = 1.1;
const HDR = 1.6;
const STRIDE = 8; // x z phase _ | r g b _

const vertexShader = /* glsl */ `
  uniform float uTime;
  attribute float aPart; // 0: column, 1: ground glow
  attribute vec4 aBeam; // x, z, phase, ground y
  attribute vec4 aColor;
  varying vec3 vColor;
  varying vec3 vLocal;
  varying vec3 vToEye;
  varying float vPart;
  #include <fog_pars_vertex>
  void main() {
    vec3 world = vec3(aBeam.x, aBeam.w, aBeam.y) + position;
    vLocal = position;
    vToEye = cameraPosition - world;
    vPart = aPart;
    vColor = aColor.rgb * (0.8 + 0.2 * sin(uTime * 3.0 + aBeam.z));
    vec4 mvPosition = viewMatrix * vec4(world, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  varying vec3 vColor;
  varying vec3 vLocal;
  varying vec3 vToEye;
  varying float vPart;
  ${FOG_FADE_PARS}
  void main() {
    float glow;
    if (vPart < 0.5) {
      // Bright down the middle of the column, soft at its silhouette; rising shimmer; fades upward.
      float facing = abs(dot(normalize(vLocal.xz), normalize(vToEye.xz)));
      float h = vLocal.y / ${HEIGHT.toFixed(1)};
      float shimmer = 0.85 + 0.15 * sin(h * 22.0 - uTime * 4.0);
      glow = pow(facing, 1.5) * smoothstep(0.0, 0.05, h) * pow(1.0 - h, 1.6) * shimmer;
    } else {
      glow = pow(max(1.0 - length(vLocal.xz) / ${GLOW_RADIUS.toFixed(2)}, 0.0), 2.0) * 0.7;
    }
    gl_FragColor = vec4(vColor * glow * fogFade(), 1.0);
  }
`;

function beamGeometry() {
  const column = new THREE.CylinderGeometry(RADIUS, RADIUS, HEIGHT, 16, 1, true).translate(0, HEIGHT / 2, 0);
  const glow = new THREE.PlaneGeometry(GLOW_RADIUS * 2, GLOW_RADIUS * 2).rotateX(-Math.PI / 2).translate(0, 0.05, 0);
  const parts = [column, glow].map((geometry, part) => {
    geometry.deleteAttribute('uv');
    geometry.deleteAttribute('normal');
    const flags = new Float32Array(geometry.attributes.position.count).fill(part);
    return geometry.setAttribute('aPart', new THREE.BufferAttribute(flags, 1));
  });
  return mergeGeometries(parts);
}

export class BeamPool {
  constructor(shared) {
    this.geometry = new THREE.InstancedBufferGeometry().copy(beamGeometry());
    this.handles = []; // handles[i] owns instance i
    this.allocate(32);
    this.mesh = effectMesh(this.geometry, { name: 'LootBeams', uniforms: shared, vertexShader, fragmentShader, order: ORDER.glow });
  }

  // (Re)creates the instance buffer with room for `capacity` beams, keeping the current ones.
  allocate(capacity) {
    const data = new Float32Array(capacity * STRIDE);
    if (this.data) data.set(this.data);
    this.data = data;
    this.buffer = new THREE.InstancedInterleavedBuffer(data, STRIDE).setUsage(THREE.DynamicDrawUsage);
    this.geometry.dispose(); // drops the old GPU buffers; new ones are made on the next draw
    this.geometry.setAttribute('aBeam', new THREE.InterleavedBufferAttribute(this.buffer, 4, 0));
    this.geometry.setAttribute('aColor', new THREE.InterleavedBufferAttribute(this.buffer, 4, 4));
    this.geometry.instanceCount = this.handles.length;
  }

  // A column standing on the ground at (x, y, z).
  add(x, y, z, colorHex) {
    if (this.handles.length * STRIDE === this.data.length) this.allocate(this.handles.length * 2);
    const handle = { index: this.handles.length, remove: () => this.remove(handle) };
    this.handles.push(handle);
    const o = handle.index * STRIDE;
    const color = new THREE.Color(colorHex).multiplyScalar(HDR);
    this.data.set([x, z, Math.random() * 6.28, y, color.r, color.g, color.b, 0], o);
    this.changed();
    return handle;
  }

  remove(handle) {
    const last = this.handles.pop();
    if (last !== handle) {
      this.data.copyWithin(handle.index * STRIDE, last.index * STRIDE, last.index * STRIDE + STRIDE);
      last.index = handle.index;
      this.handles[handle.index] = last;
    }
    this.changed();
  }

  changed() {
    this.geometry.instanceCount = this.handles.length;
    this.buffer.needsUpdate = true;
  }
}
