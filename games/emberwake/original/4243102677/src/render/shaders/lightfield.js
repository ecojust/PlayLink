// The light field shared by every shader that needs to know where it is lit at night: the night
// pass, the ground overlays (which divide its tint back out to keep their colours) and lit particles.
// They all read it through sampleLights, the one pass over the lights. One uniforms object is
// created here and its { value } holders are shared by reference, so Lighting and Sky update it
// once per frame for all materials. Lava is a light too: the land's heat (land.js) lights and warms
// the ground along the fissures.
import * as THREE from 'three';
import { LAND_PARS, DARK_LIFT } from '../land.js';

export const MAX_LIGHTS = 32;
const LAVA_WARM = [0.8, 0.26, 0.06]; // linear rgb × intensity of the lava's glow at full heat

export function createFieldUniforms(land) {
  return {
    ...land,
    uLights: { value: new Float32Array(MAX_LIGHTS * 4) }, // x, z, radius, intensity (flicker applied)
    uLightColors: { value: new Float32Array(MAX_LIGHTS * 4) }, // linear rgb, share lit by a PointLight
    uLightCount: { value: 0 },
    uNight: { value: 0 }, // 0 by day, 1 at full night
    uOutsideTint: { value: new THREE.Vector3(1, 1, 1) }, // moonlight tint away from the lights
  };
}

export const LIGHT_FIELD_PARS = /* glsl */ `
  ${LAND_PARS}
  #define MAX_LIGHTS ${MAX_LIGHTS}
  uniform vec4 uLights[MAX_LIGHTS];
  uniform vec4 uLightColors[MAX_LIGHTS];
  uniform int uLightCount;
  uniform float uNight;
  uniform vec3 uOutsideTint;

  // The lights at world point p:
  //   cover: the union of the light discs, 1 inside 0.65 r and fading to 0 at exactly r;
  //   warm: each light's colour × intensity × (1 - d / r)², summed;
  //   pointLit: the share of warm that a PointLight really casts. The rest, warm - pointLit, is
  //   what the night pass fakes as fill.
  // Lava counts as a light with no PointLight: its heat covers and warms the ground near it.
  struct LightSample { float cover; vec3 warm; vec3 pointLit; };

  LightSample sampleLights(vec2 p) {
    float keep = 1.0; // the dark left between the discs
    vec3 warm = vec3(0.0);
    vec3 pointLit = vec3(0.0);
    for (int i = 0; i < MAX_LIGHTS; i++) {
      if (i >= uLightCount) break;
      vec4 l = uLights[i];
      float d = distance(p, l.xy);
      keep *= smoothstep(0.65 * l.z, l.z, d);
      float g = max(1.0 - d / l.z, 0.0);
      vec3 w = uLightColors[i].rgb * (l.w * g * g);
      warm += w;
      pointLit += w * uLightColors[i].a;
    }
    float heat = landHeat(p);
    keep *= 1.0 - smoothstep(${DARK_LIFT[0].toFixed(2)}, ${DARK_LIFT[1].toFixed(2)}, heat);
    warm += vec3(${LAVA_WARM.map((v) => v.toFixed(2)).join(', ')}) * (heat * heat);
    return LightSample(1.0 - keep, warm, pointLit);
  }

  // What the night pass multiplies the scene colour by at p, leaving out the lights' warm boost
  // and fill.
  vec3 nightTint(vec2 p) {
    return mix(vec3(1.0), mix(uOutsideTint, vec3(1.0), sampleLights(p).cover), uNight);
  }
`;
