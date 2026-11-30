// Pooled GPU particles: one instanced quad per particle in a ring buffer. A particle's whole life
// (motion with drag and gravity, flutter, spin, growth, fade) is fixed at spawn and evaluated in the
// vertex shader, so a burst costs one small buffer upload and nothing per frame after that.
// The additive pool holds glows and sparks; the normal pool holds smoke, chips, leaves and ink and is
// lit like a surface (sky light plus the fires) so it sinks into the dark at night. Nothing sinks
// below the land.
import * as THREE from 'three';
import { LIGHT_FIELD_PARS } from './shaders/lightfield.js';
import { LAND_PARS } from './land.js';
import { InstanceRing } from './instance-ring.js';
import { effectMesh, spriteGeometry, FOG_FADE_PARS, ORDER } from './effect-layer.js';

export const SHAPE = { dot: 0, spark: 1, chip: 2, ink: 3, leaf: 4, star: 5, smoke: 6, cross: 7 };

const STRIDE = 20; // floats per particle, see spawn()
const MIN_DRAG = 0.05; // keeps (1 - e^-kt) / k well-conditioned in float32
const GLOW_GAIN = 7; // fire light on particles, matched to what the PointLights give a surface

const vertexShader = /* glsl */ `
  uniform float uTime;
  attribute vec3 aPos;
  attribute vec3 aVel;
  attribute vec4 aTime; // spawn time, life, start size, end size
  attribute vec4 aColor; // linear rgb (above 1 glows), alpha
  attribute vec4 aPhys; // gravity, drag, spin, flutter
  attribute vec2 aShape; // shape id, random 0..1
  varying vec2 vUv;
  varying vec4 vColor;
  varying vec2 vShape;
  #include <fog_pars_vertex>
  ${LAND_PARS}
  #ifndef ADDITIVE
    uniform vec3 uLightLevel;
    ${LIGHT_FIELD_PARS}
  #endif

  void main() {
    float age = uTime - aTime.x;
    float u = age / aTime.y;
    if (u < 0.0 || u >= 1.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // dead: outside the clip volume
      return;
    }
    // Closed-form motion under linear drag k and gravity g.
    float k = aPhys.y;
    float f = (1.0 - exp(-k * age)) / k;
    vec3 p = aPos + aVel * f;
    p.y -= aPhys.x * (age - f) / k;
    vec3 v = aVel * exp(-k * age);
    v.y -= aPhys.x * f;
    float seed = aShape.y;
    p.xz += aPhys.w * vec2(sin(age * 3.1 + seed * 6.3), sin(age * 2.3 + seed * 4.1 + 1.6)) * min(age, 1.0);
    p.y = max(p.y, landHeight(p.xz) + 0.02);

    float size = mix(aTime.z, aTime.w, u);
    vec4 mvPosition = viewMatrix * vec4(p, 1.0);
    vec2 corner = position.xy;
    if (int(aShape.x + 0.5) == ${SHAPE.spark}) {
      // Sparks stretch along their motion on screen.
      vec2 sv = (mat3(viewMatrix) * v).xy;
      float speed = length(sv);
      vec2 along = speed > 1e-4 ? sv / speed : vec2(0.0, 1.0);
      mvPosition.xy += along * corner.y * (size + speed * 0.06) + vec2(-along.y, along.x) * corner.x * size * 0.4;
    } else {
      float a = aPhys.z * age + seed * 6.2832;
      mvPosition.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * corner * size;
    }
    gl_Position = projectionMatrix * mvPosition;
    vUv = corner * 2.0;
    vShape = aShape;
    float fade = smoothstep(0.0, 0.06, u) * (1.0 - smoothstep(0.55, 1.0, u));
    vColor = vec4(aColor.rgb, aColor.a * fade);
    #ifndef ADDITIVE
      // Sky light plus the part of the fires' light that the PointLights give real surfaces; the
      // night pass adds the rest, as it does for everything else.
      vec3 light = uLightLevel + sampleLights(p.xz).pointLit * ${GLOW_GAIN.toFixed(1)};
      vColor.rgb *= min(light, vec3(3.0));
    #endif
    #include <fog_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  varying vec4 vColor;
  varying vec2 vShape;
  ${FOG_FADE_PARS}

  void main() {
    vec2 q = vUv; // -1..1 across the quad
    float r = length(q);
    vec2 a = abs(q);
    float aa = fwidth(r) * 1.2;
    float ang = atan(q.y, q.x);
    float seed = vShape.y;
    int shape = int(vShape.x + 0.5);
    float m;
    float shade = 1.0;
    if (shape == ${SHAPE.dot}) {
      m = pow(max(1.0 - r * r, 0.0), 2.0);
    } else if (shape == ${SHAPE.spark}) {
      m = pow(max(1.0 - r * r, 0.0), 1.5);
    } else if (shape == ${SHAPE.chip}) {
      // A chunky flake, lit from the top left.
      m = 1.0 - smoothstep(-aa, aa, max(a.x * 0.9 + a.y * 0.35, a.y * 1.25) - 0.8);
      shade = 1.0 + 0.15 * (q.y - q.x);
    } else if (shape == ${SHAPE.ink}) {
      m = 1.0 - smoothstep(-aa, aa, r - 0.62 - 0.18 * sin(ang * 5.0 + seed * 40.0) - 0.08 * sin(ang * 9.0 + seed * 17.0));
    } else if (shape == ${SHAPE.leaf}) {
      // An almond with a darker midrib.
      m = 1.0 - smoothstep(-aa, aa, a.x - 0.42 * (1.0 - q.y * q.y));
      shade = 0.78 + 0.22 * smoothstep(0.0, 0.1, a.x);
    } else if (shape == ${SHAPE.star}) {
      // A four-point glint around a soft core.
      m = pow(max(1.0 - r, 0.0), 3.0) * 0.6 + max(1.0 - a.x * 7.0, 0.0) * (1.0 - a.y) + max(1.0 - a.y * 7.0, 0.0) * (1.0 - a.x);
    } else if (shape == ${SHAPE.smoke}) {
      m = smoothstep(1.0, 0.25, r + 0.08 * sin(ang * 4.0 + seed * 30.0)) * 0.9;
    } else {
      // Heal cross with a faint glow.
      m = 1.0 - smoothstep(-aa, aa, max(min(a.x, a.y) - 0.2, max(a.x, a.y) - 0.75));
      m += pow(max(1.0 - r, 0.0), 2.0) * 0.4;
    }
    vec4 c = vec4(vColor.rgb * shade, vColor.a * min(m, 1.0));
    if (c.a < 0.004) discard;
    #ifdef ADDITIVE
      c.rgb *= fogFade();
    #endif
    gl_FragColor = c;
    #ifndef ADDITIVE
      #include <fog_fragment>
    #endif
  }
`;

export class ParticlePool {
  // shared: uniforms common to the pools ({ uTime }). field (the light-field uniforms) and lightLevel
  // (the sky's ambient light, a Vector3) light the normal pool.
  constructor(capacity, { additive, shared, land, field, lightLevel }) {
    this.ring = new InstanceRing(capacity, STRIDE);
    for (let i = 0; i < capacity; i++) {
      this.ring.data[i * STRIDE + 6] = -1e9; // born long ago...
      this.ring.data[i * STRIDE + 7] = 1; // ...with a finite life, so every slot starts dead
    }

    const geometry = spriteGeometry();
    const { ring } = this;
    geometry.setAttribute('aPos', ring.attribute(3, 0));
    geometry.setAttribute('aVel', ring.attribute(3, 3));
    geometry.setAttribute('aTime', ring.attribute(4, 6));
    geometry.setAttribute('aColor', ring.attribute(4, 10));
    geometry.setAttribute('aPhys', ring.attribute(4, 14));
    geometry.setAttribute('aShape', ring.attribute(2, 18));
    geometry.instanceCount = capacity;

    this.mesh = effectMesh(geometry, {
      name: additive ? 'ParticlesAdditive' : 'Particles',
      uniforms: { ...shared, ...land, ...(additive ? {} : { ...field, uLightLevel: { value: lightLevel } }) },
      defines: additive ? { ADDITIVE: '' } : {},
      vertexShader,
      fragmentShader,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      order: additive ? ORDER.glow : ORDER.matter,
    });
  }

  // p: a scratch object with x y z, vx vy vz, t0 life size0 size1, r g b a, gravity drag spin
  // flutter, shape seed. The oldest particle is overwritten when the pool is full.
  spawn(p) {
    const d = this.ring.data;
    const o = this.ring.next();
    d[o] = p.x;
    d[o + 1] = p.y;
    d[o + 2] = p.z;
    d[o + 3] = p.vx;
    d[o + 4] = p.vy;
    d[o + 5] = p.vz;
    d[o + 6] = p.t0;
    d[o + 7] = p.life;
    d[o + 8] = p.size0;
    d[o + 9] = p.size1;
    d[o + 10] = p.r;
    d[o + 11] = p.g;
    d[o + 12] = p.b;
    d[o + 13] = p.a;
    d[o + 14] = p.gravity;
    d[o + 15] = Math.max(p.drag, MIN_DRAG);
    d[o + 16] = p.spin;
    d[o + 17] = p.flutter;
    d[o + 18] = p.shape;
    d[o + 19] = p.seed;
  }

  flush() {
    this.ring.flush();
  }
}
