// The one character body material: vertex-coloured MeshStandardMaterial over the detail atlas,
// patched (onBeforeCompile) with per-vertex roughness/metalness, HDR eye/accent glow, a fresnel rim
// for night readability, optional-part collapse, a noise dissolve and the hit flash.
// Two builds share the one patch:
//   characterMaterial: a shadow caster's own SkinnedMesh material; the per-instance values (the
//                      shade, see writeShade) ride in the uShade uniform
//   crowdMaterial:     a kind's instanced crowd batch (crowd.js, the CROWD define); every drawn
//                      instance reads its shade and bone matrices from a row of the uCrowd texture
//
// Per-vertex attributes (written by parts.js):
//   aSurface.xy = roughness, metalness   aGlow.x = eye weight, aGlow.y = accent weight
//   aOptional   = level at which a part shows: visible while the shade's optional ≥ aOptional (0 = always).
//                 1 for parts shown only while optional = 1 (e.g. the brute's bone plates); levels in
//                 between stage nested sets in one mesh (the ranger: nocked arrow 0.5, volley fan 1).
import * as THREE from 'three';
import { atlasTexture } from './atlas.js';

// Texels of per-instance shade before a crowd row's bone matrices (see writeShade).
export const SHADE_TEXELS = 3;

// The elites' ember: their eyes (character.js) and ground aura (crowd.js).
export const ELITE_EMBER = 0xff6a3a;

const vertexPars = /* glsl */ `
attribute vec2 aSurface;
attribute vec2 aGlow;
attribute float aOptional;
varying vec2 vSurface;
varying vec2 vGlow;
varying vec3 vBindPos;
flat varying vec4 vEye; // eye rgb, dissolve
flat varying vec3 vAccent;
flat varying vec3 vFlash;
#ifdef CROWD
  // A row per drawn instance: the shade, then rows 0..2 of each bone's skinning matrix.
  attribute vec4 skinIndex;
  uniform highp sampler2D uCrowd;
  vec4 crowdTexel(int i) { return texelFetch(uCrowd, ivec2(i, gl_InstanceID), 0); }
  vec4 shadeTexel(int i) { return crowdTexel(i); }
#else
  uniform vec4 uShade[${SHADE_TEXELS}];
  vec4 shadeTexel(int i) { return uShade[i]; }
#endif
`;

// Rigid parts ride one bone at full weight, so a crowd vertex takes its bone's matrix whole.
const crowdNormal = /* glsl */ `
#ifdef CROWD
  int crowdBone = ${SHADE_TEXELS} + 3 * int(skinIndex.x);
  mat4 crowdMatrix = transpose(mat4(crowdTexel(crowdBone), crowdTexel(crowdBone + 1), crowdTexel(crowdBone + 2), vec4(0.0, 0.0, 0.0, 1.0)));
  objectNormal = mat3(crowdMatrix) * objectNormal;
#endif
`;

const vertexBegin = /* glsl */ `
vSurface = aSurface;
vGlow = aGlow;
vBindPos = position;
vEye = shadeTexel(0);
vec4 shadeAccent = shadeTexel(1);
vAccent = shadeAccent.rgb;
vFlash = shadeTexel(2).rgb;
// Hidden optional parts collapse to one point: rigid parts are fully bound to one bone, so the triangles vanish.
if (aOptional > shadeAccent.a) transformed = vec3(0.0);
`;

// The crowd batch sits at the world origin, so the bone matrix takes the vertex straight to world space.
const crowdPosition = /* glsl */ `
#ifdef CROWD
  transformed = (crowdMatrix * vec4(transformed, 1.0)).xyz;
#endif
`;

const fragmentPars = /* glsl */ `
uniform vec3 uRimColor;
uniform vec3 uEdgeColor;
uniform float uHeight;
varying vec2 vSurface;
varying vec2 vGlow;
varying vec3 vBindPos;
flat varying vec4 vEye;
flat varying vec3 vAccent;
flat varying vec3 vFlash;

float dHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float dNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(dHash(i), dHash(i + vec3(1, 0, 0)), f.x), mix(dHash(i + vec3(0, 1, 0)), dHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(dHash(i + vec3(0, 0, 1)), dHash(i + vec3(1, 0, 1)), f.x), mix(dHash(i + vec3(0, 1, 1)), dHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
`;

// Discard below a noise threshold (top of the body goes first) and ink the edge band.
const fragmentDissolve = /* glsl */ `
float dissolveEdge = 0.0;
if (vEye.a > 0.0) {
  vec3 q = vBindPos / uHeight * 7.0;
  float n = dNoise(q) * 0.65 + dNoise(q * 2.7 + 4.1) * 0.35;
  float v = mix(n, 1.0 - clamp(vBindPos.y / uHeight, 0.0, 1.0), 0.4);
  float d = v - (vEye.a * 1.12 - 0.06);
  if (d < 0.0) discard;
  dissolveEdge = 1.0 - smoothstep(0.0, 0.1, d);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018, 0.014, 0.024), dissolveEdge);
}
`;

const fragmentEmissive = /* glsl */ `
totalEmissiveRadiance += vFlash + vGlow.x * vEye.rgb + vGlow.y * vAccent;
float rim = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
totalEmissiveRadiance += uRimColor * (rim * rim * rim);
totalEmissiveRadiance += uEdgeColor * (dissolveEdge * dissolveEdge * dissolveEdge);
`;

// Puts code after a three.js chunk include. A missing chunk throws rather than silently dropping
// the patch.
function after(source, chunk, code) {
  const include = `#include <${chunk}>`;
  if (!source.includes(include)) throw new Error(`character material: no ${include} to patch`);
  return source.replace(include, `${include}\n${code}`);
}

// Shared by every character material, so the program cache key (its source) is identical; the
// CROWD define splits the two builds.
function patchShader(shader) {
  Object.assign(shader.uniforms, this.userData.uniforms);
  let vertex = after(shader.vertexShader, 'common', vertexPars);
  vertex = after(vertex, 'skinnormal_vertex', crowdNormal);
  vertex = after(vertex, 'begin_vertex', vertexBegin);
  shader.vertexShader = after(vertex, 'skinning_vertex', crowdPosition);
  let fragment = after(shader.fragmentShader, 'common', fragmentPars);
  fragment = after(fragment, 'color_fragment', fragmentDissolve);
  fragment = after(fragment, 'roughnessmap_fragment', 'roughnessFactor *= vSurface.x;');
  fragment = after(fragment, 'metalnessmap_fragment', 'metalnessFactor *= vSurface.y;');
  shader.fragmentShader = after(fragment, 'emissivemap_fragment', fragmentEmissive);
}

export const hdr = (hex, intensity) => new THREE.Color(hex).multiplyScalar(intensity);

// Writes a character's shade as the SHADE_TEXELS texels the shader reads at out[offset..]:
//   eye rgb, dissolve | accent rgb, optional level | flash rgb (emissive × emissiveIntensity), 0
// shade: { eye, accent, emissive: THREE.Color, dissolve, optional, emissiveIntensity }
export function writeShade(out, offset, shade) {
  const { eye, accent, emissive } = shade, k = shade.emissiveIntensity;
  out[offset] = eye.r;
  out[offset + 1] = eye.g;
  out[offset + 2] = eye.b;
  out[offset + 3] = shade.dissolve;
  out[offset + 4] = accent.r;
  out[offset + 5] = accent.g;
  out[offset + 6] = accent.b;
  out[offset + 7] = shade.optional;
  out[offset + 8] = emissive.r * k;
  out[offset + 9] = emissive.g * k;
  out[offset + 10] = emissive.b * k;
  out[offset + 11] = 0;
}

// look: { rim, rimStrength, edge, edgeIntensity } (the eye and accent ride in the shade);
// height: the kind's template height, which scales the dissolve noise.
function bodyMaterial(look, height, uniforms) {
  const material = new THREE.MeshStandardMaterial({
    map: atlasTexture(),
    vertexColors: true,
    roughness: 1,
    metalness: 1,
  });
  material.userData.uniforms = {
    uRimColor: { value: hdr(look.rim, look.rimStrength) },
    uEdgeColor: { value: hdr(look.edge, look.edgeIntensity) },
    uHeight: { value: height },
    ...uniforms,
  };
  material.onBeforeCompile = patchShader;
  return material;
}

// userData.uniforms.uShade.value takes writeShade.
export function characterMaterial(look, height) {
  return bodyMaterial(look, height, { uShade: { value: new Float32Array(SHADE_TEXELS * 4) } });
}

// userData.uniforms.uCrowd.value takes the crowd's row texture.
export function crowdMaterial(look, height) {
  const material = bodyMaterial(look, height, { uCrowd: { value: null } });
  material.defines.CROWD = '';
  return material;
}
