// The main post-process (§5.2), in linear HDR: depth-edge ink outlines, the night light field
// (world XZ rebuilt from depth), gloom past the world edge, time-of-day grading, vignette and the
// fx.flash tint. Bloom, tone mapping, paper and grain follow in later passes.
import * as THREE from 'three';
import { PALETTE } from '../../models/kit.js';
import { LIGHT_FIELD_PARS } from './lightfield.js';

export function createCompositeUniforms(field) {
  return {
    ...field,
    tColor: { value: null },
    tDepth: { value: null },
    uProjInv: { value: new THREE.Matrix4() },
    uViewInv: { value: new THREE.Matrix4() },
    uDepthA: { value: 1 }, // far / (far - near): raw depth where 1/z would reach 0
    uTexel: { value: new THREE.Vector2(1, 1) },
    uOutlineStep: { value: 1 }, // outline width in buffer pixels
    uOutlines: { value: 1 },
    uInk: { value: new THREE.Color(PALETTE.ink) },
    uFill: { value: 0.9 }, // fake light for sources no PointLight covers
    uAmbient: { value: new THREE.Vector3(1, 1, 1) }, // an albedo-1 surface in the sky light alone
    uWarmth: { value: 0.25 },
    uExposure: { value: 1 },
    uSaturation: { value: 1 },
    uContrast: { value: 1 },
    uShadowTint: { value: new THREE.Vector3(1, 1, 1) },
    uHighTint: { value: new THREE.Vector3(1, 1, 1) },
    uVignette: { value: 0.3 },
    uFlashColor: { value: new THREE.Color(0, 0, 0) },
    uFlash: { value: 0 },
  };
}

export const compositeVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const compositeFragmentShader = /* glsl */ `
  uniform sampler2D tColor;
  uniform sampler2D tDepth;
  uniform mat4 uProjInv;
  uniform mat4 uViewInv;
  uniform float uDepthA;
  uniform vec2 uTexel;
  uniform float uOutlineStep;
  uniform float uOutlines;
  uniform vec3 uInk;
  uniform float uFill;
  uniform vec3 uAmbient;
  uniform float uWarmth;
  uniform float uExposure;
  uniform float uSaturation;
  uniform float uContrast;
  uniform vec3 uShadowTint;
  uniform vec3 uHighTint;
  uniform float uVignette;
  uniform vec3 uFlashColor;
  uniform float uFlash;
  varying vec2 vUv;
  ${LIGHT_FIELD_PARS}

  const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

  void main() {
    vec3 c = texture2D(tColor, vUv).rgb;
    float depth = texture2D(tDepth, vUv).x;
    vec4 view = uProjInv * vec4(vec3(vUv, depth) * 2.0 - 1.0, 1.0);
    view.xyz /= view.w;
    vec3 world = (uViewInv * vec4(view.xyz, 1.0)).xyz;

    // Ink: the Laplacian of raw depth is zero on planes and positive on the near side of a
    // silhouette; dividing by (A - depth), which is proportional to 1/z, makes it a relative jump.
    if (uOutlines > 0.5) {
      vec2 o = uTexel * uOutlineStep;
      float lap = texture2D(tDepth, vUv + vec2(o.x, 0.0)).x + texture2D(tDepth, vUv - vec2(o.x, 0.0)).x
        + texture2D(tDepth, vUv + vec2(0.0, o.y)).x + texture2D(tDepth, vUv - vec2(0.0, o.y)).x - 4.0 * depth;
      float rel = lap / max(uDepthA - depth, 1e-7);
      float edge = smoothstep(0.02, 0.06, rel) * (1.0 - smoothstep(35.0, 80.0, -view.z));
      c = mix(c, uInk, edge * 0.85);
    }

    // Night: the lights warm what they reach and sources without a PointLight get a fake fill;
    // away from them only the moonlight is left, near-black and tinted.
    if (uNight > 0.001) {
      LightSample s = sampleLights(world.xz);
      vec3 albedo = min(c / uAmbient, vec3(1.0)); // per channel, so a tinted moon doesn't tint the fill
      vec3 fill = albedo * (s.warm - s.pointLit) * uFill;
      vec3 lit = c * mix(uOutsideTint, vec3(1.0), s.cover) * (1.0 + s.warm * uWarmth) + fill;
      c = mix(c, lit, uNight);
    }

    // Gloom past the playable square.
    c *= mix(1.0, 0.25, smoothstep(95.0, 125.0, max(abs(world.x), abs(world.z))));

    // Grading: exposure, saturation, contrast around mid-grey, split toning.
    c *= uExposure;
    float l = dot(c, LUMA);
    c = max(mix(vec3(l), c, uSaturation), 0.0);
    c = pow(c / 0.18 + 1e-6, vec3(uContrast)) * 0.18;
    l = dot(c, LUMA);
    c *= mix(uShadowTint, uHighTint, smoothstep(0.0, 0.6, l));

    // Screen-shaped vignette.
    float r = length(vUv - 0.5) * 1.4142;
    c *= 1.0 - uVignette * smoothstep(0.35, 1.05, r);

    c += uFlashColor * uFlash;
    gl_FragColor = vec4(c, 1.0);
  }
`;
