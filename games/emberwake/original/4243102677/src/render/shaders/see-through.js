// See-through: what stands between the camera and the point it follows dissolves, so a canopy or a
// tower never hides the player. The hole is a circle around the focus as the camera sees it, sized
// in metres at the focus's depth, so it keeps its size on the ground at every zoom. Only fragments in
// front of the focus and above head height go, so trunks, grass and whatever stands behind the player
// stay whole. The hole's rim dissolves along a noise glued to the geometry, so it reads as gaps in
// the leaves rather than a cut circle. A discard keeps the material opaque (no sorting), and shadows
// come from the separate depth materials, so a tree still casts its full shadow while it is cut. The
// engine moves the focus every frame; one uniforms object is shared by reference by every material
// that takes the cut.
import * as THREE from 'three';

export function createSeeThroughUniforms() {
  return { uSeeFocus: { value: new THREE.Vector3() } };
}

// Puts the cut on top of the material's own onBeforeCompile patch.
export function withSeeThrough(material, uniforms) {
  const own = material.onBeforeCompile;
  material.onBeforeCompile = function (shader, renderer) {
    own.call(this, shader, renderer);
    shader.uniforms.uSeeFocus = uniforms.uSeeFocus;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${SEE_VARYINGS}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${SEE_VERTEX}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${SEE_VARYINGS}\n${SEE_PARS}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${SEE_CUT}`);
  };
  // The program cache keys on this: the same own patch with the cut is the same program.
  const key = `${own}|see-through`;
  material.customProgramCacheKey = () => key;
  return material;
}

const SEE_VARYINGS = /* glsl */ `
varying vec3 vSeeWorld;
varying vec3 vSeeLocal; // the unbent geometry position, which the rim noise is glued to
`;

const SEE_VERTEX = /* glsl */ `
{
  vec4 seeWorld = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  seeWorld = instanceMatrix * seeWorld;
  #endif
  vSeeWorld = (modelMatrix * seeWorld).xyz;
  vSeeLocal = position;
}
`;

const SEE_PARS = /* glsl */ `
uniform vec3 uSeeFocus;
const float SEE_INNER = 1.1; // m off the view ray at the focus's depth: fully open inside
const float SEE_OUTER = 1.8; // whole from here out
const float SEE_GRAIN = 3.5; // rim noise cells per metre

float seeHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1) * 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

// Value noise in [0, 1).
float seeNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(seeHash(i), seeHash(i + vec3(1, 0, 0)), f.x), mix(seeHash(i + vec3(0, 1, 0)), seeHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(seeHash(i + vec3(0, 0, 1)), seeHash(i + vec3(1, 0, 1)), f.x), mix(seeHash(i + vec3(0, 1, 1)), seeHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
`;

const SEE_CUT = /* glsl */ `
{
  vec3 ray = uSeeFocus - cameraPosition;
  vec3 rel = vSeeWorld - cameraPosition;
  float along = dot(rel, ray) / dot(ray, ray); // 0 at the camera, 1 at the focus's depth
  float ahead = (1.0 - along) * length(ray); // metres in front of the focus
  float off = length(rel - ray * along) / max(along, 1e-3);
  float cut = (1.0 - smoothstep(SEE_INNER, SEE_OUTER, off))
    * smoothstep(0.3, 1.0, ahead)
    * smoothstep(1.2, 1.8, vSeeWorld.y);
  if (cut > 0.0 && cut > seeNoise(vSeeLocal * SEE_GRAIN)) discard;
}
`;
