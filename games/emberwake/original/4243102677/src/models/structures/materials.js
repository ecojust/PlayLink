// Materials shared by every structure.
//
// structureMaterial(): vertex-coloured MeshStandardMaterial over the surface texture arrays,
// patched (onBeforeCompile) with per-vertex aSurface = (layer, roughness, metalness, glow),
// a world-space tint that keeps identical instances from repeating, moss patches on up-facing
// surfaces (per-vertex aMoss), and uDamage cracks + soot.
// All structure materials share one GPU program; the ember variant (glowing log cracks and
// coals driven by uGlow) is a second one, and the see-through cut (render/shaders/see-through.js,
// on the buildings tall enough to hide the player) a third. Instances share
// sharedStructureMaterial() until they need their own (hit flash or damage), see
// BuildingModel.ownMaterial().
//
// ghostMaterial(valid): the shared translucent placement preview (green / red).
import * as THREE from 'three';
import { withSeeThrough } from '../../render/shaders/see-through.js';
import { surfaceTextures } from './surface.js';

// Seconds since page load; every model using a shared animated material ticks it (idempotent).
export const sharedTime = { value: 0 };
export function tickSharedTime() {
  sharedTime.value = performance.now() / 1000;
}

const vertexPars = /* glsl */ `
attribute vec4 aSurface;
attribute float aMoss;
varying vec4 vSurface;
varying float vMoss;
varying vec2 vDetailUv;
varying vec3 vDamagePos;
varying vec3 vTintPos;
`;

const vertexMain = /* glsl */ `
vSurface = aSurface;
vMoss = aMoss;
vDetailUv = uv;
// Object space plus a per-instance offset: cracks stick to rotating parts but differ between buildings.
vDamagePos = position + vec3(modelMatrix[3].x, 0.0, modelMatrix[3].z) * 0.61;
vTintPos = (modelMatrix * vec4(position, 1.0)).xyz;
`;

const fragmentPars = /* glsl */ `
uniform sampler2DArray uAlbedo;
uniform sampler2DArray uNormal;
uniform float uDamage;
uniform float uTint;
#ifdef EW_EMBER
uniform vec3 uEmber;
uniform float uGlow;
uniform float uTime;
#endif
varying vec4 vSurface;
varying float vMoss;
varying vec2 vDetailUv;
varying vec3 vDamagePos;
varying vec3 vTintPos;

// Mixes the axes so value-noise slices on axis-aligned faces don't look blocky.
const mat3 EW_ROTATE = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64);
float ewHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float ewNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(ewHash(i), ewHash(i + vec3(1, 0, 0)), f.x), mix(ewHash(i + vec3(0, 1, 0)), ewHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(ewHash(i + vec3(0, 0, 1)), ewHash(i + vec3(1, 0, 1)), f.x), mix(ewHash(i + vec3(0, 1, 1)), ewHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
// Derivative tangent frame (as three's getTangentFrame) for the detail uv.
mat3 ewTangentFrame(vec3 eye, vec3 n, vec2 uv) {
  vec3 q0 = dFdx(eye), q1 = dFdy(eye);
  vec2 st0 = dFdx(uv), st1 = dFdy(uv);
  vec3 q1perp = cross(q1, n), q0perp = cross(n, q0);
  vec3 t = q1perp * st0.x + q0perp * st1.x;
  vec3 b = q1perp * st0.y + q0perp * st1.y;
  float det = max(dot(t, t), dot(b, b));
  float s = det == 0.0 ? 0.0 : inversesqrt(det);
  return mat3(t * s, b * s, n);
}
`;

const fragmentMap = /* glsl */ `
vec4 ewDetail = texture(uAlbedo, vec3(vDetailUv, vSurface.x));
diffuseColor.rgb *= ewDetail.rgb;
`;

const fragmentColor = /* glsl */ `
#include <color_fragment>
diffuseColor.rgb *= 1.0 + uTint * (ewNoise(vTintPos * 0.45) - 0.5);
float ewSoot = 0.0;
if (uDamage > 0.0) {
  vec3 q = vDamagePos * 2.3;
  float reveal = ewNoise(q * 0.4 + 7.1);
  float lines = abs(ewNoise(q + ewNoise(q * 0.7) * 1.7) - 0.5);
  float crack = (1.0 - smoothstep(0.012, 0.04, lines)) * smoothstep(reveal, reveal + 0.1, uDamage * 1.25);
  float sootNoise = ewNoise(q * 0.55 + 3.3) * 0.8 + ewNoise(q * 1.9) * 0.2;
  ewSoot = smoothstep(sootNoise - 0.1, sootNoise + 0.02, uDamage * 0.62);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.027, 0.025), ewSoot * 0.82);
  diffuseColor.rgb *= 1.0 - crack * 0.82;
}
`;

const fragmentRoughness = /* glsl */ `
#include <roughnessmap_fragment>
roughnessFactor = mix(clamp(vSurface.y + ewDetail.a * 0.08, 0.0, 1.0), 1.0, ewSoot);
`;

const fragmentMetalness = /* glsl */ `
#include <metalnessmap_fragment>
metalnessFactor = vSurface.z * (1.0 - ewSoot);
`;

const fragmentNormal = /* glsl */ `
vec3 ewMapN = texture(uNormal, vec3(vDetailUv, vSurface.x)).xyz * 2.0 - 1.0;
normal = normalize(ewTangentFrame(-vViewPosition, normal, vDetailUv) * ewMapN);
// Moss: world-space patches on up-facing surfaces, denser with vMoss; matte and soft (flattened detail).
if (vMoss > 0.0) {
  float ewUp = inverseTransformDirection(nonPerturbedNormal, viewMatrix).y;
  vec3 ewQ = EW_ROTATE * vTintPos;
  float ewPatch = ewNoise(ewQ * 2.1) * 0.55 + ewNoise(ewQ * 6.3) * 0.3 + ewNoise(ewQ * 17.0) * 0.15;
  float ewMoss = smoothstep(0.55, 0.63, ewPatch + (vMoss * smoothstep(0.25, 0.8, ewUp) - 0.6) * 0.6) * (1.0 - ewSoot);
  vec3 ewMossColor = mix(vec3(0.028, 0.036, 0.014), vec3(0.075, 0.092, 0.03), ewNoise(ewQ * 11.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, ewMossColor, ewMoss);
  roughnessFactor = mix(roughnessFactor, 1.0, ewMoss);
  normal = normalize(mix(normal, nonPerturbedNormal, ewMoss * 0.7));
}
`;

const fragmentEmissive = /* glsl */ `
#include <emissivemap_fragment>
#ifdef EW_EMBER
// Slow drifting patches: some cracks breathe bright while others fade to a dull red.
float ewPulse = 0.12 + 1.5 * smoothstep(0.3, 0.85, ewNoise(vDamagePos * 1.7 + vec3(0.0, -uTime * 0.45, uTime * 0.2)));
totalEmissiveRadiance += uEmber * (uGlow * vSurface.w * ewDetail.a * ewPulse);
#else
totalEmissiveRadiance += vColor.rgb * (vSurface.w * ewDetail.a);
#endif
`;

// Shared by every structure material; `this` is the material being compiled.
function patch(shader) {
  Object.assign(shader.uniforms, this.ewUniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${vertexPars}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertexMain}`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${fragmentPars}`)
    .replace('#include <map_fragment>', fragmentMap)
    .replace('#include <color_fragment>', fragmentColor)
    .replace('#include <roughnessmap_fragment>', fragmentRoughness)
    .replace('#include <metalnessmap_fragment>', fragmentMetalness)
    .replace('#include <normal_fragment_maps>', fragmentNormal)
    .replace('#include <emissivemap_fragment>', fragmentEmissive);
}

// tint: strength of the world-space brightness variation (0 for things that move, or it shimmers).
// ember: glowing crevices/coals in uEmber × uGlow (per instance), flickering with uTime.
// seeThrough: the engine's see-through uniforms, for the cut; without them it takes none.
export function structureMaterial({ tint = 0.2, ember = false, seeThrough = null } = {}) {
  const { albedo, normal } = surfaceTextures();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  material.ewUniforms = {
    uAlbedo: { value: albedo },
    uNormal: { value: normal },
    uDamage: { value: 0 },
    uTint: { value: tint },
  };
  if (ember) {
    material.defines.EW_EMBER = '';
    material.ewUniforms.uEmber = { value: new THREE.Color(0xff5c14).multiplyScalar(3.2) };
    material.ewUniforms.uGlow = { value: 1 };
    material.ewUniforms.uTime = { value: 0 };
  }
  material.onBeforeCompile = patch;
  return seeThrough ? withSeeThrough(material, seeThrough) : material;
}

const shared = new Map(); // see-through uniforms (null: no cut) -> material
let sharedProp = null;
// Buildings.
export function sharedStructureMaterial(seeThrough = null) {
  if (!shared.has(seeThrough)) shared.set(seeThrough, structureMaterial({ seeThrough }));
  return shared.get(seeThrough);
}
// Pickups and projectiles: same program, no world tint.
export function sharedPropMaterial() {
  sharedProp ??= structureMaterial({ tint: 0 });
  return sharedProp;
}

const ghostVertex = /* glsl */ `
varying vec3 vNormalView;
varying vec3 vView;
varying float vHeight;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormalView = normalize(normalMatrix * normal);
  vView = -mv.xyz;
  vHeight = (modelMatrix * vec4(position, 1.0)).y;
  gl_Position = projectionMatrix * mv;
}
`;

const ghostFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
varying vec3 vNormalView;
varying vec3 vView;
varying float vHeight;
void main() {
  float rim = 1.0 - abs(dot(normalize(vNormalView), normalize(vView)));
  float scan = smoothstep(0.75, 1.0, sin(vHeight * 9.0 - uTime * 2.4));
  float alpha = 0.16 + 0.5 * rim * rim + 0.14 * scan;
  gl_FragColor = vec4(uColor * (0.55 + 0.7 * rim + 0.4 * scan), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const ghosts = new Map();
export function ghostMaterial(valid) {
  let material = ghosts.get(valid);
  if (!material) {
    material = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(valid ? 0x6dffa2 : 0xff4a3a) }, uTime: sharedTime },
      vertexShader: ghostVertex,
      fragmentShader: ghostFragment,
      transparent: true,
      depthWrite: false,
    });
    ghosts.set(valid, material);
  }
  return material;
}
