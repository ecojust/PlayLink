// Camera-facing glow quads for props: flames, halos, tails and streaks, drawn by shared ShaderMaterials.
//
//   const b = new FxBuilder();
//   b.sprite([0, 0, 0.3], 0.2, 0.2, LOOK.core, { color: [3, 1.6, 0.5] }); // screen-aligned, around a point
//   b.ribbon([0, 0, 0], 1.5, (v) => 0.2 * (1 - v), LOOK.tail);           // back along −Z, turned to the camera
//   const mesh = fxMesh(b.build(), fxMaterial(SHADE));                   // SHADE defines vec4 shade()
//
// A look's shade() returns premultiplied colour: rgb adds light (linear HDR, so the bloom picks it up),
// alpha dims what is behind, so one material can both glow and smoke. It reads:
//   vQuad    sprite corner (-1..1, -1..1); ribbon (across -1..1, along 0 at the head … 1 at the end)
//   vSize    sprite half-size in metres; ribbon (half-width here, length) in metres
//   vLook    the look id given to sprite() / ribbon();  vTint  its colour;  vOpacity  its opacity;
//            vParam  its free parameter (a phase, a speed: whatever the look wants per primitive)
//   vAge     0..1 along a drifting sprite's run (0 elsewhere)
//   vBack    screen direction of the model's −Z (where tails and licks stream)
//   vSideOn  1 when the model's Z axis lies across the screen, 0 when it points at the camera
//   uTime    shared seconds;  uSeed  per mesh, so neighbours flicker out of step
// Per mesh only uSeed and uGrow (the share of every ribbon's length and drift drawn, for tails that
// stretch out after launch) differ: fxMesh keeps them in mesh.userData.uniforms (see instanceUniforms),
// so any number of meshes share one material.
import * as THREE from 'three';
import { FOG_FADE_PARS } from '../../render/effect-layer.js';
import { sharedTime } from '../structures/materials.js';

const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const _v = new THREE.Vector3();

export class FxBuilder {
  constructor() {
    this.position = [];
    this.quad = [];
    this.kind = [];
    this.color = [];
    this.drift = [];
    this.index = [];
    this.box = new THREE.Box3();
  }

  // A quad facing the screen around `at`, w × h half-size in metres. drift = [length, rate, spread]
  // streams it back along −Z over and over, `rate` runs a second from phase `param`, moving away from
  // the axis to (1 + spread) × its offset and shrinking as it goes: embers shed by a flying fireball.
  sprite(at, w, h, look, { color = [1, 1, 1], opacity = 0, param = 0, drift = [0, 0, 0] } = {}) {
    const base = this.position.length / 3;
    for (const corner of CORNERS) this.vertex(at, [...corner, w, h], [0, look, param], [...color, opacity], drift);
    this.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    const [x, y, z] = at, [length, , spread] = drift;
    this.bound([x, y, z], Math.hypot(w, h));
    this.bound([x * (1 + spread), y * (1 + spread), z - length], Math.hypot(w, h));
    return this;
  }

  // A strip from `at` back along −Z for `length`, turned about the Z axis to face the camera;
  // halfWidth(v) shapes it from the head (v = 0) to the end (v = 1).
  ribbon(at, length, halfWidth, look, { segments = 6, color = [1, 1, 1], opacity = 0, param = 0 } = {}) {
    const base = this.position.length / 3;
    let widest = 0;
    for (let k = 0; k <= segments; k++) {
      const v = k / segments, w = halfWidth(v);
      widest = Math.max(widest, w);
      for (const side of [-1, 1]) this.vertex(at, [side, v, w, length], [1, look, param], [...color, opacity]);
    }
    // The shader always turns side −1 a quarter turn anticlockwise of the heading on screen, so this
    // winding faces the camera from every view.
    for (let k = 0; k < segments; k++) {
      const a = base + k * 2;
      this.index.push(a, a + 3, a + 1, a, a + 2, a + 3);
    }
    const [x, y, z] = at;
    this.bound([x, y, z], widest);
    this.bound([x, y, z - length], widest);
    return this;
  }

  vertex(at, quad, kind, color, drift = [0, 0, 0]) {
    this.position.push(...at);
    this.quad.push(...quad);
    this.kind.push(...kind);
    this.color.push(...color);
    this.drift.push(...drift);
  }

  // The shader moves the corners, so bound what they can reach in any orientation (frustum culling).
  bound(centre, reach) {
    this.box.expandByPoint(_v.set(...centre).addScalar(reach)).expandByPoint(_v.set(...centre).addScalar(-reach));
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute('aQuad', new THREE.Float32BufferAttribute(this.quad, 4));
    g.setAttribute('aKind', new THREE.Float32BufferAttribute(this.kind, 3)); // mode, look, param
    g.setAttribute('aColor', new THREE.Float32BufferAttribute(this.color, 4));
    g.setAttribute('aDrift', new THREE.Float32BufferAttribute(this.drift, 3));
    g.setIndex(this.index);
    g.boundingBox = this.box.clone();
    g.boundingSphere = this.box.getBoundingSphere(new THREE.Sphere());
    return g;
  }
}

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uGrow;
  attribute vec4 aQuad;
  attribute vec3 aKind;
  attribute vec4 aColor;
  attribute vec3 aDrift;
  varying vec2 vQuad;
  varying vec2 vSize;
  varying float vLook;
  varying float vParam;
  varying vec3 vTint;
  varying float vOpacity;
  varying float vAge;
  varying vec2 vBack;
  varying float vSideOn;
  #include <fog_pars_vertex>
  void main() {
    vQuad = aQuad.xy;
    vSize = aQuad.zw;
    vLook = aKind.y;
    vParam = aKind.z;
    vTint = aColor.rgb;
    vOpacity = aColor.a;
    vec3 axis = normalize((modelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
    vSideOn = length(axis.xy);
    vBack = vSideOn > 1e-4 ? -axis.xy / vSideOn : vec2(0.0, -1.0);
    vec4 mv;
    if (aKind.x < 0.5) {
      vec3 p = position;
      vAge = aDrift.x > 0.0 ? fract(uTime * aDrift.y + aKind.z) : 0.0;
      p.xy *= 1.0 + aDrift.z * vAge;
      p.z -= aDrift.x * vAge * uGrow;
      mv = modelViewMatrix * vec4(p, 1.0);
      mv.xy += aQuad.xy * aQuad.zw * (1.0 - 0.6 * vAge);
    } else {
      vAge = 0.0;
      mv = modelViewMatrix * vec4(position - vec3(0.0, 0.0, aQuad.y * aQuad.w * uGrow), 1.0);
      vec3 side = cross(axis, normalize(-mv.xyz));
      float l = length(side);
      mv.xyz += (l > 1e-4 ? side / l : vec3(1.0, 0.0, 0.0)) * aQuad.x * aQuad.z;
    }
    gl_Position = projectionMatrix * mv;
    #ifdef USE_FOG
      vFogDepth = -mv.z;
    #endif
  }
`;

// Noise, colour and rotation helpers, which premultipliedMaterial puts in every fx shader.
const FX_FUNCTIONS = /* glsl */ `
  float fxHash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float fxNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(fxHash(i), fxHash(i + vec2(1.0, 0.0)), u.x), mix(fxHash(i + vec2(0.0, 1.0)), fxHash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fxFbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { s += a * fxNoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
    return s;
  }
  // Soft round falloff: 1 at the centre of a sprite, 0 at its edge.
  float fxDisc(vec2 q, float power) {
    return pow(max(1.0 - length(q), 0.0), power);
  }
  mat2 fxTurn(float a) {
    return mat2(cos(a), sin(a), -sin(a), cos(a));
  }
  // Fire by heat 0..1: dull red, orange, yellow, then white-hot (linear HDR; ACES brightens and
  // yellows everything, so orange sits near 1 and only the hottest part blooms white).
  vec3 fxFire(float h) {
    vec3 c = mix(vec3(0.3, 0.03, 0.005), vec3(1.05, 0.22, 0.03), smoothstep(0.0, 0.4, h));
    c = mix(c, vec3(1.7, 0.75, 0.14), smoothstep(0.35, 0.7, h));
    return mix(c, vec3(2.7, 2.0, 1.2), smoothstep(0.72, 1.0, h));
  }
`;

// What every fx look reads (see the top of this file).
const FX_PARS = /* glsl */ `
  varying vec2 vQuad;
  varying vec2 vSize;
  varying float vLook;
  varying float vParam;
  varying vec3 vTint;
  varying float vOpacity;
  varying float vAge;
  varying vec2 vBack;
  varying float vSideOn;
  #define IS(look) (abs(vLook - look) < 0.5)
`;

// A transparent, fogged ShaderMaterial that never writes depth and blends premultiplied: rgb adds
// light, alpha dims what is behind. `shade` is GLSL defining vec4 shade(), which may use uTime (shared
// seconds), uSeed, FX_FUNCTIONS and whatever `pars` declares; the result fades with the scene fog.
export function premultipliedMaterial({ vertexShader, pars, shade, uniforms = {} }) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uTime: sharedTime,
      uSeed: { value: 0 },
      ...uniforms,
    },
    vertexShader,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      ${pars}
      ${FOG_FADE_PARS}
      ${FX_FUNCTIONS}
      ${shade}
      void main() {
        vec4 c = shade() * fogFade();
        if (c.a < 0.002 && max(c.r, max(c.g, c.b)) < 0.002) discard;
        gl_FragColor = c;
      }
    `,
    transparent: true,
    depthWrite: false,
    fog: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
}

// A material for one family of fx looks: `shade` defines vec4 shade() (see the top of this file).
export const fxMaterial = (shade) =>
  premultipliedMaterial({ vertexShader, pars: FX_PARS, shade, uniforms: { uGrow: { value: 1 } } });

// GLSL constants for a look table, so JS and shader agree on the ids: { core: 0 } -> LOOK_CORE.
export const lookDefines = (looks) =>
  Object.entries(looks).map(([name, id]) => `#define LOOK_${name.toUpperCase()} ${id.toFixed(1)}`).join('\n');

// Per-mesh values for uniforms of a material that many meshes share, e.g. { uSeed: 3 }: written into
// the material just before the mesh draws. Change the entries of `values` to animate them.
export function instanceUniforms(mesh, values) {
  mesh.userData.uniforms = values;
  mesh.onBeforeRender = writeInstanceUniforms;
  return mesh;
}

function writeInstanceUniforms(renderer, scene, camera, geometry, material) {
  const values = this.userData.uniforms;
  for (const name in values) material.uniforms[name].value = values[name];
  material.uniformsNeedUpdate = true;
}

// Where the fx draw: with the model flames (flame.js), after the solid world.
export const FX_ORDER = 10;

// A mesh of a shared fx material with its own seed; set mesh.userData.uniforms.uGrow to shorten its
// ribbons.
export function fxMesh(geometry, material) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = FX_ORDER;
  return instanceUniforms(mesh, { uSeed: Math.random() * 64, uGrow: 1 });
}
