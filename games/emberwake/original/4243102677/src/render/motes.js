// Motes: what drifts in the air around the view. Each mote takes its part from the land under it:
// snowflakes falling through the frost, embers rising off the ash, mist lying low over the marsh, and
// elsewhere a firefly that comes out with the night and keeps clear of the heart fire. They live in a
// square window wrapped around the view (like the ground scatter) and hover over the land or the
// water, whichever is higher. One draw call; everything moves in the vertex shader. Premultiplied
// blending: fireflies and embers add light (alpha 0), snow and mist lie over what is behind them.
import * as THREE from 'three';
import { createRng } from '../core/rng.js';
import { TERRAIN } from '../config/balance.js';
import { LAND_PARS } from './land.js';
import { effectMesh, spriteGeometry, FOG_FADE_PARS, ORDER } from './effect-layer.js';

const COUNT = 420;
const WINDOW = 44; // meters
const FALL = 7; // m the snow falls and the embers rise through before they start over

const vertexShader = /* glsl */ `
  uniform float uTime;
  ${LAND_PARS}
  uniform vec2 uCenter;
  uniform float uNight;
  attribute vec4 aMote; // x, z in [0, window), phase, pace
  varying vec2 vUv;
  varying vec4 vColor; // premultiplied
  varying float vSoft; // falloff exponent
  #include <fog_pars_vertex>
  void main() {
    float t = uTime * aMote.w + aMote.z * 6.2832;
    vec2 wander = 1.6 * vec2(sin(t * 0.7) + 0.6 * sin(t * 0.31 + 1.7), cos(t * 0.53) + 0.6 * sin(t * 0.27 + 0.4));
    vec2 home = aMote.xy + ${WINDOW.toFixed(1)} * floor((uCenter - aMote.xy) / ${WINDOW.toFixed(1)} + 0.5);
    vec4 b = texture2D(tBiome, landUv(home)); // frost, crag, ember, marsh
    // The part: the land's weight against the mote's own die, frost first.
    float die = fract(aMote.z * 7.13);
    float snow = step(die, b.r);
    float ember = (1.0 - snow) * step(die, b.b * 0.6);
    float mist = (1.0 - snow) * (1.0 - ember) * step(die, b.a * 0.3);
    float fly = (1.0 - snow) * (1.0 - ember) * (1.0 - mist);
    float rise = fract(uTime * aMote.w * 0.16 + aMote.z);
    vec2 p = home + wander * (fly + mist * 0.6) + vec2(sin(t * 1.3), cos(t * 1.1)) * 0.35 * (snow + ember);
    vec2 edge = abs(p - uCenter) / ${WINDOW.toFixed(1)};
    float show = (1.0 - smoothstep(0.36, 0.5, max(edge.x, edge.y))) * smoothstep(8.0, 12.0, length(p));
    float blink = pow(0.5 + 0.5 * sin(uTime * (1.1 + aMote.w) + aMote.z * 40.0), 6.0);
    float travel = smoothstep(0.0, 0.1, rise) * (1.0 - smoothstep(0.75, 1.0, rise));
    show *= fly * blink * uNight + (snow + ember) * travel + mist * (1.0 - 0.8 * uNight);
    if (show < 0.002) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float floor0 = max(landHeight(p), ${TERRAIN.water.toFixed(2)});
    float y = fly * (0.5 + 0.9 * (0.5 + 0.5 * sin(t * 0.9 + 1.3)) + 0.25 * sin(t * 2.3))
      + snow * (1.0 - rise) * ${FALL.toFixed(1)} + ember * (0.2 + rise * ${(FALL * 0.6).toFixed(1)}) + mist * 1.8;
    vec4 mvPosition = viewMatrix * vec4(p.x, floor0 + y, p.y, 1.0);
    mvPosition.xy += position.xy * (fly * 0.2 + snow * 0.09 + ember * 0.07 + mist * 5.0);
    gl_Position = projectionMatrix * mvPosition;
    vUv = position.xy * 2.0;
    vColor = show * (fly * vec4(2.19, 3.2, 0.81, 0.0) + snow * vec4(0.85, 0.9, 0.95, 0.85)
      + ember * vec4(3.4, 1.1, 0.25, 0.0) + mist * vec4(0.02, 0.022, 0.024, 0.025));
    vSoft = fly * 3.0 + snow * 1.5 + ember * 2.0 + mist * 2.5;
    #include <fog_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  varying vec4 vColor;
  varying float vSoft;
  ${FOG_FADE_PARS}
  void main() {
    gl_FragColor = vColor * pow(max(1.0 - dot(vUv, vUv), 0.0), vSoft) * fogFade();
  }
`;

export class Motes {
  // shared: { uTime }; field: the light-field uniforms (for uNight); land: the land uniforms.
  constructor(shared, field, land) {
    const geometry = spriteGeometry();
    const rng = createRng(97);
    const motes = new Float32Array(COUNT * 4);
    for (let i = 0; i < COUNT; i++) motes.set([rng.next() * WINDOW, rng.next() * WINDOW, rng.next(), rng.range(0.6, 1.2)], i * 4);
    geometry.setAttribute('aMote', new THREE.InstancedBufferAttribute(motes, 4));
    geometry.instanceCount = COUNT;
    this.center = new THREE.Vector2();
    this.mesh = effectMesh(geometry, {
      name: 'Motes',
      uniforms: { ...shared, ...land, uNight: field.uNight, uCenter: { value: this.center } },
      vertexShader,
      fragmentShader,
      order: ORDER.glow,
      blending: THREE.CustomBlending,
    });
    Object.assign(this.mesh.material, { blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  }

  update(cx, cz) {
    this.center.set(cx, cz);
  }
}
