// Light around special loot: a soft halo, a slow ring, turning rays and twinkling glints. Camera-facing
// quads (fx.js) of one shared material; a pickup floats them with its solid mesh.
//
//   const geometry = new FxBuilder().sprite([0, 0.15, 0], 0.4, 0.4, GLOW.halo, { color }).build();
//   float.add(glowMesh(geometry));
import { fxMaterial, fxMesh, lookDefines } from './fx.js';

export const GLOW = { halo: 0, ring: 1, rays: 2, glint: 3 };

const SHADE = /* glsl */ `
  ${lookDefines(GLOW)}
  vec4 shade() {
    vec2 q = vQuad;
    float r = length(q);
    float breathe = 0.85 + 0.15 * sin(uTime * 2.1 + uSeed);
    if (IS(LOOK_HALO)) return vec4(vTint * fxDisc(q, 2.4) * breathe, 0.0);
    if (IS(LOOK_RING)) {
      float band = exp(-pow((r - 0.7) / 0.1, 2.0));
      float shimmer = 0.55 + 0.45 * fxNoise(vec2(atan(q.y, q.x) * 2.5 + uTime * 1.4, uSeed));
      return vec4(vTint * band * shimmer * breathe, 0.0);
    }
    if (IS(LOOK_RAYS)) {
      float a = atan(q.y, q.x) + uTime * 0.3 + uSeed;
      float rays = pow(abs(cos(a * 3.0)), 16.0) + 0.55 * pow(abs(cos(a * 3.0 + 1.05)), 40.0);
      return vec4(vTint * rays * fxDisc(q, 1.4) * smoothstep(0.1, 0.35, r) * breathe, 0.0);
    }
    // glint: a four-point star twinkling on its own phase (vParam, 0..1)
    float twinkle = pow(max(0.0, sin(uTime * 2.3 + vParam * 6.2832 + uSeed)), 5.0);
    vec2 a = abs(q);
    float star = max(0.0, 1.0 - a.x * 8.0) * (1.0 - a.y) + max(0.0, 1.0 - a.y * 8.0) * (1.0 - a.x);
    return vec4(vTint * (star * star + fxDisc(q, 4.0) * 0.8) * twinkle, 0.0);
  }
`;

let material = null;

export function glowMesh(geometry) {
  material ??= fxMaterial(SHADE);
  return fxMesh(geometry, material);
}
