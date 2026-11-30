// What flies with a projectile: flames licking back from its head, a hot core, an orb with a glowing
// rim, halos, sparks shed behind it, and tails (streak, fire, smoke) stretched back along −Z. Camera-facing
// quads (fx.js) of one shared material; the projectile's heading alone streams them, there is no history.
//
//   const geometry = new FxBuilder().ribbon([0, 0, 0], 1.4, (v) => 0.2 * (1 - v), TRAIL.tail, { param: 6 }).build();
//   root.add(trailMesh(geometry));
//
// Ribbons read vParam as the speed (m/s) their noise scrolls back at, sparks as their phase, halos as
// their pulse phase; vOpacity is how much smoke (or a dark orb) hides what is behind.
import { fxMaterial, fxMesh, lookDefines } from './fx.js';

export const TRAIL = { streak: 0, flame: 1, core: 2, tail: 3, smoke: 4, orb: 5, halo: 6, spark: 7 };

const SHADE = /* glsl */ `
  ${lookDefines(TRAIL)}
  const vec3 SMOKE = vec3(0.045, 0.04, 0.04);

  // A sprite corner in the projectile's screen frame: x toward its back, y across.
  vec2 streamed(vec2 q) {
    return vec2(dot(q, vBack), dot(q, vec2(-vBack.y, vBack.x)));
  }
  // Heat of a flame: a round head toward the front and a tongue licking back, flickering; seen
  // end-on (heading at the camera) it closes up into a ball.
  float flameHeat(vec2 q) {
    vec2 f = streamed(q);
    float centre = -0.4 * vSideOn;
    float reach = mix(0.45, 1.0, vSideOn);
    float r = 0.5 + 0.03 * sin(uTime * 19.0 + uSeed);
    float t = clamp((f.x - centre) / (reach - centre), 0.0, 1.0);
    float d = f.x < centre
      ? length(vec2(f.x - centre, f.y)) / r
      : length(vec2(f.y / (r * pow(1.0 - t, 0.75) + 1e-3), t));
    float n = fxFbm(vec2(f.y * 2.6, f.x * 2.2 - uTime * 7.0) + uSeed);
    return 1.0 - d + (n - 0.5) * (0.3 + 0.7 * t);
  }
  vec3 fireAt(float heat) {
    return fxFire(clamp(heat, 0.0, 1.0)) * smoothstep(0.0, 0.2, heat);
  }
  // Flames hide a little of what is behind them, so they keep their colour against a bright day.
  float fireCover(float heat) {
    return 0.45 * smoothstep(0.0, 0.25, heat);
  }

  vec4 shade() {
    vec2 q = vQuad;
    if (IS(LOOK_FLAME)) {
      float heat = flameHeat(q);
      return vec4(fireAt(heat) * vTint, fireCover(heat));
    }
    if (IS(LOOK_CORE)) {
      float r = length(q);
      float n = fxFbm(fxTurn(uTime * 1.7 + uSeed) * q * 2.4 + uSeed);
      return vec4(fireAt((1.0 - r) * (1.25 + (n - 0.5) * 0.9)) * vTint, 0.0);
    }
    if (IS(LOOK_ORB)) {
      float r = length(q);
      float swirl = fxFbm(fxTurn(uTime * 2.3 + uSeed) * q * 3.0 + uSeed);
      float edge = r - 0.56 - 0.07 * (swirl - 0.5);
      float inside = 1.0 - smoothstep(-0.03, 0.02, edge);
      float rim = exp(-pow(edge / 0.06, 2.0));
      float halo = smoothstep(-0.02, 0.05, edge) * exp(-pow(max(edge, 0.0) / 0.2, 2.0));
      vec3 light = vTint * (rim * (0.6 + 0.8 * swirl) + halo * 0.22 + inside * swirl * swirl * 0.05);
      return vec4(light, inside * vOpacity);
    }
    if (IS(LOOK_HALO)) return vec4(vTint * fxDisc(q, 2.2) * (0.75 + 0.25 * sin(uTime * 5.0 + uSeed + vParam * 6.2832)), 0.0);
    if (IS(LOOK_SPARK)) {
      float cool = 1.0 - vAge;
      float twinkle = 0.6 + 0.4 * sin(uTime * 23.0 + vParam * 40.0 + uSeed);
      vec2 a = abs(q);
      float star = max(0.0, 1.0 - a.x * 6.0) * (1.0 - a.y) + max(0.0, 1.0 - a.y * 6.0) * (1.0 - a.x);
      return vec4(vTint * (fxDisc(q, 3.0) + 0.4 * star * star) * cool * cool * twinkle, 0.0);
    }

    // Ribbons: q.x across (-1..1), q.y from the head (0) to the end (1); vSize.y is the length in metres.
    float v = q.y;
    float side = smoothstep(0.05, 0.3, vSideOn);
    float n = fxFbm(vec2(q.x * 1.7, (v * vSize.y - uTime * vParam) * 1.3) + uSeed);
    if (IS(LOOK_STREAK)) {
      return vec4(vTint * (1.0 - q.x * q.x) * pow(1.0 - v, 1.5) * smoothstep(0.0, 0.1, v) * side * (0.7 + 0.3 * n), 0.0);
    }
    float edge = 1.0 - abs(q.x) + (n - 0.5) * 0.9 * v;
    float body = smoothstep(0.0, 0.35, edge) * smoothstep(0.0, 0.15, v * vSize.y) * side; // head fades in over 15 cm
    if (IS(LOOK_TAIL)) {
      // white-hot only at the head, cooling through orange to red, then smoke curling off the end
      float heat = pow(1.0 - v, 1.6) * (0.45 + 0.7 * n) * body;
      float smoke = body * smoothstep(0.1, 0.55, v) * pow(1.0 - v, 0.7) * smoothstep(0.25, 0.65, n) * vOpacity;
      return vec4(fireAt(heat * 1.15) * vTint * (1.0 - smoke) + SMOKE * smoke, max(smoke, 0.7 * fireCover(heat)));
    }
    // smoke: dark wisps, lit by what trails them near the head
    float wisp = body * pow(1.0 - v, 0.8) * smoothstep(0.2, 0.6, n);
    return vec4(vTint * wisp * pow(1.0 - v, 2.0) + SMOKE * wisp * vOpacity, wisp * vOpacity);
  }
`;

let material = null;

export function trailMesh(geometry) {
  material ??= fxMaterial(SHADE);
  return fxMesh(geometry, material);
}
