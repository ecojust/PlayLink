// Crowd: draws the characters in a handful of instanced draws instead of a few per character.
//   bodies: one draw per kind for every character that casts no shadow (the monsters). A character
//           keeps posing its own bones; at render the kind's batch packs each member in view into
//           a row of a float texture (material.js crowdMaterial reads it by gl_InstanceID): its
//           shade (writeShade), then the three top rows of each bone's skinning matrix. Shadow
//           casters (the player, heroes) keep their own SkinnedMesh, as a batch draws no shadows.
//   decals: every character's contact blob, and every elite's aura, in one draw each: a flat quad
//           placed by the Object3D the character moves (model.blob, model.aura).
// A character joins on construction (config.crowd) and leaves on dispose.
import * as THREE from 'three';
import { crowdMaterial, ELITE_EMBER, hdr, SHADE_TEXELS, writeShade } from './material.js';
import { effectMesh, FOG_FADE_PARS, ORDER } from '../../render/effect-layer.js';

const _clip = new THREE.Matrix4();
const _frustum = new THREE.Frustum();
const _sphere = new THREE.Sphere();
const _m = new THREE.Matrix4();

// Whether the renderer draws object when it renders scene: it and every ancestor up to the scene
// are visible.
function shown(object, scene) {
  for (let o = object; o !== null; o = o.parent) {
    if (!o.visible) return false;
    if (o === scene) return true;
  }
  return false;
}

// The top three rows of an affine matrix (column-major elements) as three texels at data[offset..].
function writeRows(data, offset, e) {
  for (let r = 0; r < 3; r++) {
    const o = offset + r * 4;
    data[o] = e[r];
    data[o + 1] = e[r + 4];
    data[o + 2] = e[r + 8];
    data[o + 3] = e[r + 12];
  }
}

// Members drawn as the instances of one mesh, each packed by pack() into a row of `width` texels
// of a float texture (uniform.value). The rows are packed in onBeforeRender, after the renderer has
// updated the world matrices, and upload when the draw binds the material, after that.
class Batch {
  constructor(mesh, width, uniform) {
    this.mesh = mesh;
    this.width = width;
    this.uniform = uniform;
    this.members = new Set();
    this.data = null;
    this.reserve(1);
    mesh.geometry.instanceCount = 0;
    mesh.frustumCulled = false; // pack() culls member by member
    mesh.visible = false;
    mesh.onBeforeRender = (renderer, scene, camera) => {
      const n = this.pack(scene, camera);
      mesh.geometry.instanceCount = n;
      if (n > 0) this.uniform.value.needsUpdate = true;
    };
  }

  // Rows grow by powers of two and never shrink.
  reserve(rows) {
    const height = Math.max(8, THREE.MathUtils.ceilPowerOfTwo(rows));
    if (this.data && height <= this.uniform.value.image.height) return;
    this.uniform.value?.dispose();
    this.data = new Float32Array(this.width * height * 4);
    this.uniform.value = new THREE.DataTexture(this.data, this.width, height, THREE.RGBAFormat, THREE.FloatType);
  }

  add(member) {
    this.members.add(member);
    this.reserve(this.members.size);
    this.mesh.visible = true;
  }

  remove(member) {
    this.members.delete(member);
    this.mesh.visible = this.members.size > 0;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.uniform.value.dispose();
  }
}

// One kind's bodies: the kind's merged geometry, drawn once per member in the camera's view.
class BodyBatch extends Batch {
  constructor(template, look) {
    // A copy, so disposing the batch leaves the template's own buffers alone.
    const geometry = new THREE.InstancedBufferGeometry().copy(template.geometry);
    const material = crowdMaterial(look, template.height);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'CrowdBodies';
    mesh.receiveShadow = true;
    super(mesh, SHADE_TEXELS + 3 * template.rig.inverses.length, material.userData.uniforms.uCrowd);
    this.template = template;
  }

  pack(scene, camera) {
    _clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_clip, camera.coordinateSystem, camera.reversedDepth);
    const { sphere, rig } = this.template, data = this.data;
    let n = 0;
    for (const model of this.members) {
      const body = model.body;
      if (!shown(body, scene) || !_frustum.intersectsSphere(_sphere.copy(sphere).applyMatrix4(body.matrixWorld))) continue;
      const o = n++ * this.width * 4;
      writeShade(data, o, model.shade);
      // The skinning matrix of an attached SkinnedMesh bound with an identity bind matrix.
      model.boneList.forEach((bone, i) => writeRows(data, o + (SHADE_TEXELS + 3 * i) * 4, _m.multiplyMatrices(bone.matrixWorld, rig.inverses[i]).elements));
    }
    return n;
  }
}

const decalVertex = /* glsl */ `
  uniform highp sampler2D uRows;
  varying vec2 vUv;
  #include <fog_pars_vertex>
  void main() {
    vec4 p = vec4(position, 1.0);
    vec3 world = vec3(
      dot(texelFetch(uRows, ivec2(0, gl_InstanceID), 0), p),
      dot(texelFetch(uRows, ivec2(1, gl_InstanceID), 0), p),
      dot(texelFetch(uRows, ivec2(2, gl_InstanceID), 0), p));
    vUv = uv;
    vec4 mvPosition = viewMatrix * vec4(world, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

// GLOW (additive): fades out in the fog rather than adding the fog's colour.
const decalFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uColor;
  varying vec2 vUv;
  ${FOG_FADE_PARS}
  void main() {
    vec4 t = texture2D(uMap, vUv);
    gl_FragColor = vec4(uColor * t.rgb, t.a);
    #ifdef GLOW
      gl_FragColor.rgb *= fogFade();
    #else
      #include <fog_fragment>
    #endif
  }
`;

// A textured unit quad on the ground per member Object3D, polygon-offset toward the camera by
// `offset` so it never fights the terrain.
class DecalLayer extends Batch {
  constructor({ name, map, color, blending, offset, order }) {
    const geometry = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
    const uniforms = { uRows: { value: null }, uMap: { value: map }, uColor: { value: color } };
    const defines = blending === THREE.AdditiveBlending ? { GLOW: '' } : {};
    const mesh = effectMesh(geometry, { name, uniforms, vertexShader: decalVertex, fragmentShader: decalFragment, order, blending, defines });
    Object.assign(mesh.material, { polygonOffset: true, polygonOffsetFactor: offset, polygonOffsetUnits: offset });
    super(mesh, 3, uniforms.uRows);
    this.map = map;
  }

  pack(scene) {
    let n = 0;
    for (const decal of this.members) if (shown(decal, scene)) writeRows(this.data, n++ * 12, decal.matrixWorld.elements);
    return n;
  }

  dispose() {
    super.dispose();
    this.map.dispose();
  }
}

export class Crowd {
  constructor(scene) {
    this.scene = scene;
    this.bodies = new Map(); // template -> BodyBatch
    this.blobs = new DecalLayer({
      name: 'CrowdBlobs',
      map: radialTexture('blob', [[0, 0.62], [0.45, 0.42], [1, 0]]),
      color: new THREE.Color(0x000000),
      blending: THREE.NormalBlending,
      offset: -2,
      order: ORDER.contact,
    });
    this.auras = new DecalLayer({
      name: 'CrowdAuras',
      map: ringTexture(),
      color: hdr(ELITE_EMBER, 2.2),
      blending: THREE.AdditiveBlending,
      offset: -3,
      order: ORDER.auras,
    });
    scene.add(this.blobs.mesh, this.auras.mesh);
  }

  // model: a CharacterModel (reads template, look, castShadow, body, boneList, shade, blob, aura).
  add(model) {
    if (!model.castShadow) {
      let batch = this.bodies.get(model.template);
      if (!batch) {
        batch = new BodyBatch(model.template, model.look);
        this.bodies.set(model.template, batch);
        this.scene.add(batch.mesh);
      }
      batch.add(model);
    }
    this.blobs.add(model.blob);
    if (model.aura) this.auras.add(model.aura);
  }

  remove(model) {
    if (!model.castShadow) this.bodies.get(model.template).remove(model);
    this.blobs.remove(model.blob);
    if (model.aura) this.auras.remove(model.aura);
  }

  dispose() {
    for (const batch of this.bodies.values()) batch.dispose();
    this.bodies.clear();
    this.blobs.dispose();
    this.auras.dispose();
  }
}

function radialTexture(key, stops) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, alpha] of stops) g.addColorStop(at, `rgba(255,255,255,${alpha})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.name = `characters:${key}`;
  return tex;
}

// A broken, hand-drawn ring: bright band with gaps and a few inward flicks.
function ringTexture() {
  const size = 128, c = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(c, c, c * 0.5, c, c, c);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.18)');
  g.addColorStop(0.8, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.9, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, c, a, a + 0.22);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.9;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * c * 0.8, c + Math.sin(a) * c * 0.8);
    ctx.lineTo(c + Math.cos(a + 0.12) * c * 0.6, c + Math.sin(a + 0.12) * c * 0.6);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.name = 'characters:aura';
  return tex;
}
