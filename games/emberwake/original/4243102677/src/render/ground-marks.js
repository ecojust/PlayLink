// Marks painted on the ground for the overlays: glowing rings (selection, hover, ranges) and the
// build cells (green where a footprint fits, red where it doesn't, each with a fine border so the
// footprint reads as a little grid). Both are instanced quads draped just above the land (or the
// water), fine enough to follow its slopes. They divide the night tint back out so they keep their
// colours in the moonlight.
import * as THREE from 'three';
import { LIGHT_FIELD_PARS } from './shaders/lightfield.js';
import { LAND_PARS } from './land.js';
import { effectMesh, FOG_FADE_PARS, ORDER } from './effect-layer.js';

const RING_CAPACITY = 32;
const CELL_CAPACITY = 256;
const RING_STRIDE = 8; // x z radius opacity | r g b grow
const CELL_STRIDE = 4; // x z size valid
const RING_MARGIN = 0.5; // meters of quad past the radius, for the halo
const RING_SEGMENTS = 24; // a ring's quad drapes over the land in this many strips each way
const CELL_SEGMENTS = 2;

const ringVertex = /* glsl */ `
  attribute vec4 aRing; // x, z, radius, opacity
  attribute vec4 aRingColor; // linear rgb, grow-in 0..1
  varying vec2 vLocal;
  varying vec2 vWorld;
  varying float vRadius;
  varying vec4 vColor;
  #include <fog_pars_vertex>
  ${LAND_PARS}
  void main() {
    float grow = aRingColor.a;
    vRadius = aRing.z * mix(0.85, 1.0, grow);
    vLocal = position.xz * (vRadius + ${RING_MARGIN.toFixed(2)});
    vWorld = aRing.xy + vLocal;
    vColor = vec4(aRingColor.rgb, aRing.w * grow);
    vec4 mvPosition = viewMatrix * vec4(vWorld.x, landDrape(vWorld) + 0.03, vWorld.y, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const ringFragment = /* glsl */ `
  uniform float uTime;
  varying vec2 vLocal;
  varying vec2 vWorld;
  varying float vRadius;
  varying vec4 vColor;
  ${LIGHT_FIELD_PARS}
  ${FOG_FADE_PARS}
  void main() {
    float d = length(vLocal) - vRadius;
    float aa = fwidth(d);
    float line = 1.0 - smoothstep(0.04, 0.04 + max(aa, 0.02) * 1.5, abs(d));
    float halo = exp(-d * d / 0.08) * 0.35;
    float inner = d < 0.0 ? exp(d / 0.9) * 0.2 : 0.0;
    float breathe = 0.92 + 0.08 * sin(uTime * 2.4);
    vec3 c = vColor.rgb * (line + halo + inner) * vColor.a * breathe / nightTint(vWorld);
    gl_FragColor = vec4(c * fogFade(), 1.0);
  }
`;

const cellVertex = /* glsl */ `
  attribute vec4 aCell; // x, z, size, valid
  varying vec2 vLocal;
  varying vec2 vWorld;
  varying float vValid;
  #include <fog_pars_vertex>
  ${LAND_PARS}
  void main() {
    vLocal = position.xz;
    vWorld = aCell.xy + position.xz * aCell.z * 0.5;
    vValid = aCell.w;
    vec4 mvPosition = viewMatrix * vec4(vWorld.x, landDrape(vWorld) + 0.035, vWorld.y, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const cellFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uValid;
  uniform vec3 uInvalid;
  varying vec2 vLocal;
  varying vec2 vWorld;
  varying float vValid;
  ${LIGHT_FIELD_PARS}
  ${FOG_FADE_PARS}
  void main() {
    vec2 a = abs(vLocal);
    float edge = max(a.x, a.y);
    float px = fwidth(edge);
    float border = smoothstep(0.87 - px, 0.9, edge) * (1.0 - smoothstep(0.98, 0.98 + px, edge));
    float corner = step(0.62, min(a.x, a.y));
    bool valid = vValid > 0.5;
    float alpha = 0.16 + border * (0.5 + 0.35 * corner);
    // Invalid cells get diagonal hatching.
    if (!valid) alpha += 0.14 * step(0.55, fract((vWorld.x + vWorld.y) * 1.25));
    alpha *= 0.9 + 0.1 * sin(uTime * 4.0);
    vec3 c = (valid ? uValid : uInvalid) / nightTint(vWorld);
    gl_FragColor = vec4(c, alpha * fogFade());
  }
`;

// A quad of segments² strips per instance, fed from one interleaved buffer that is refilled every
// frame; attributes: [name, offset] pairs of vec4s. options (name, shaders, uniforms, blending) go to
// effectMesh.
function markMesh(capacity, stride, segments, attributes, options) {
  const geometry = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2, segments, segments).rotateX(-Math.PI / 2));
  const data = new Float32Array(capacity * stride);
  const buffer = new THREE.InstancedInterleavedBuffer(data, stride).setUsage(THREE.DynamicDrawUsage);
  for (const [attribute, offset] of attributes) geometry.setAttribute(attribute, new THREE.InterleavedBufferAttribute(buffer, 4, offset));
  geometry.instanceCount = 0;
  const mesh = effectMesh(geometry, { ...options, order: ORDER.marks });
  mesh.visible = false;
  return { mesh, data, buffer, count: 0 };
}

export class GroundMarks {
  // shared: { uTime }; field: the light-field uniforms.
  constructor(scene, shared, field) {
    this.rings = markMesh(RING_CAPACITY, RING_STRIDE, RING_SEGMENTS, [['aRing', 0], ['aRingColor', 4]], {
      name: 'GroundRings',
      uniforms: { ...shared, ...field },
      vertexShader: ringVertex,
      fragmentShader: ringFragment,
    });
    this.cells = markMesh(CELL_CAPACITY, CELL_STRIDE, CELL_SEGMENTS, [['aCell', 0]], {
      name: 'BuildCells',
      uniforms: {
        ...shared,
        ...field,
        uValid: { value: new THREE.Color(0x6fdc6f) },
        uInvalid: { value: new THREE.Color(0xe05a4a) },
      },
      vertexShader: cellVertex,
      fragmentShader: cellFragment,
      blending: THREE.NormalBlending,
    });
    this.parts = [this.rings, this.cells];
    scene.add(this.rings.mesh, this.cells.mesh);
  }

  clear() {
    this.rings.count = 0;
    this.cells.count = 0;
  }

  // color: a linear THREE.Color; grow: 0..1 grow-in progress.
  addRing(x, z, radius, color, opacity, grow) {
    const r = this.rings;
    if (r.count === RING_CAPACITY) throw new Error(`More than ${RING_CAPACITY} ground rings in one frame`);
    const o = r.count * RING_STRIDE;
    r.data[o] = x;
    r.data[o + 1] = z;
    r.data[o + 2] = radius;
    r.data[o + 3] = opacity;
    r.data[o + 4] = color.r;
    r.data[o + 5] = color.g;
    r.data[o + 6] = color.b;
    r.data[o + 7] = grow;
    r.count++;
  }

  addCell(x, z, size, valid) {
    const c = this.cells;
    if (c.count === CELL_CAPACITY) throw new Error(`More than ${CELL_CAPACITY} build cells in one frame`);
    const o = c.count * CELL_STRIDE;
    c.data[o] = x;
    c.data[o + 1] = z;
    c.data[o + 2] = size;
    c.data[o + 3] = valid ? 1 : 0;
    c.count++;
  }

  commit() {
    for (const part of this.parts) {
      part.mesh.visible = part.count > 0;
      part.mesh.geometry.instanceCount = part.count;
      if (part.count === 0) continue;
      part.buffer.addUpdateRange(0, part.count * part.buffer.stride);
      part.buffer.needsUpdate = true;
    }
  }
}
