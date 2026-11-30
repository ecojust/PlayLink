// Wind sway on the GPU. Geometry carries aWind = (sway, flutter) weights in metres at a full gust:
// sway leans the whole plant downwind (canopies and grass tips), flutter is a fast leafy shiver.
// Every instance gets its own phase from its world position, so the CPU cost is one uniform per frame
// however many plants there are. The same patch goes on the shadow depth materials, so shadows sway too.
import * as THREE from 'three';

export function createWindUniforms() {
  return {
    uWindTime: { value: 0 },
    uWind: { value: new THREE.Vector3(0.8, 0.6, 1) }, // (dirX, dirZ, strength)
  };
}

export function withWind(material, uniforms) {
  material.userData.windUniforms = uniforms;
  material.onBeforeCompile = patchWind;
  return material;
}

// One shared function, so every wind material of a type shares one program (the cache key is its source).
function patchWind(shader) {
  Object.assign(shader.uniforms, this.userData.windUniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${WIND_PARS}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${WIND_BEND}`);
}

const WIND_PARS = /* glsl */ `
attribute vec2 aWind;
uniform float uWindTime;
uniform vec3 uWind;

// World-space offset for a vertex at world position p of a plant rooted at origin.
vec3 windOffset(vec3 origin, vec3 p) {
  vec2 dir = uWind.xy;
  float t = uWindTime;
  float along = dot(origin.xz, dir);
  float phase = dot(origin.xz, vec2(0.37, 0.23));
  // Gusts roll across the field downwind; each plant also rocks at its own phase.
  float gust = 0.6 + 0.4 * sin(t * 0.8 - along * 0.15) * sin(t * 0.31 - along * 0.07 + 1.7);
  float rock = sin(t * 1.7 + phase) * 0.35 + sin(t * 2.9 + phase * 1.9) * 0.15;
  vec2 lean = dir * (gust + rock) + vec2(-dir.y, dir.x) * sin(t * 1.3 + phase * 2.3) * 0.2;
  vec3 shiver = vec3(
    sin(t * 6.1 + p.x * 2.1 + p.y * 1.3),
    sin(t * 7.3 + p.z * 2.7) * 0.5,
    sin(t * 5.3 + p.z * 1.9 + p.y * 1.7 + 1.1)
  );
  return (vec3(lean.x, 0.0, lean.y) * aWind.x + shiver * aWind.y * gust) * uWind.z;
}
`;

const WIND_BEND = /* glsl */ `
#ifdef USE_INSTANCING
{
  mat3 windBasis = mat3(instanceMatrix);
  vec3 windPos = (instanceMatrix * vec4(transformed, 1.0)).xyz;
  transformed += inverse(windBasis) * windOffset(instanceMatrix[3].xyz, windPos) * length(windBasis[1]);
}
#endif
`;
