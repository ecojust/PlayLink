// The Rift Trial's models (§4.11). The altar: a cracked obelisk on a stepped plinth, the crack between its
// two pieces packed with violet-hot obsidian, and a halo hanging in the crack that setDone(true) puts
// out for the rest of the day (two draws). The barrier: an open violet cylinder TRIAL.radius wide on a
// glowing ground ring; drape(ground) lays its foot on the land around the altar, play('open') raises it,
// play('close', { onDone }) lets it sink (two draws).
import * as THREE from 'three';
import { createRng } from '../../core/rng.js';
import { smoothstep } from '../../core/math.js';
import { ModelBase } from '../kit.js';
import { Builder, cached } from '../structures/builder.js';
import { sharedPropMaterial, tickSharedTime } from '../structures/materials.js';
import { stone, dressed } from '../structures/stonework.js';
import { LAYER } from '../structures/surface.js';
import { ORDER } from '../../render/effect-layer.js';
import { TRIAL } from '../../config/balance.js';
import { Envelope } from './curves.js';
import { FxBuilder, instanceUniforms, premultipliedMaterial } from './fx.js';
import { GLOW, glowMesh } from './glow.js';

const VIOLET = new THREE.Color(0x8f5bff);
const CRACK = 1.62; // height of the crack between the obelisk's two pieces

// Stone warming violet toward the crack.
const nearCrack = (p) => 1 - smoothstep(0.05, 0.4, Math.abs(p.y - CRACK));
const scorched = { paint: (c, p) => c.lerp(VIOLET, 0.45 * nearCrack(p)), glow: (p) => 0.9 * nearCrack(p) };
const OBSIDIAN = { color: 0x1c1726, layer: LAYER.plain, rough: 0.25, metal: 0.25, paint: (c) => c.lerp(VIOLET, 0.75), glow: 2.8 };

const altarGeometry = cached(() => {
  const rng = createRng(41);
  const b = new Builder();
  stone(b, rng, { x: 0, y: 0.11, w: 2, h: 0.22, d: 2, style: dressed(rng, 0.25) });
  stone(b, rng, { x: 0, y: 0.32, w: 1.45, h: 0.2, d: 1.45, style: dressed(rng, 0.1) });
  stone(b, rng, { x: 0, y: 0.42 + (CRACK - 0.48) / 2, w: 0.66, h: CRACK - 0.48, d: 0.66, style: scorched });
  b.add(new THREE.BoxGeometry(0.5, 0.12, 0.5).rotateY(0.4).translate(0, CRACK, 0), OBSIDIAN);
  // The top piece above the crack, knocked askew about it by whatever broke it.
  const top = new Builder();
  stone(top, rng, { x: 0, y: CRACK + 0.06 + 0.55, w: 0.58, h: 1.1, d: 0.58, style: scorched, rot: 0 });
  for (const g of top.parts) b.parts.push(g.translate(0, -CRACK, 0).rotateZ(0.12).rotateX(-0.06).translate(0.05, CRACK, 0));
  // Four low stones at the plinth's corners, their tops rune-lit.
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    stone(b, rng, { x: Math.sin(a) * 0.86, y: 0.44, z: Math.cos(a) * 0.86, w: 0.24, h: 0.44, d: 0.24, style: { glow: (p) => 1.4 * smoothstep(0.58, 0.66, p.y), paint: (c, p) => c.lerp(VIOLET, smoothstep(0.58, 0.66, p.y)) } });
  }
  return b.build();
});

const haloGeometry = cached(() => new FxBuilder()
  .sprite([0, CRACK, 0], 0.9, 0.9, GLOW.halo, { color: [0.35, 0.12, 1.1] })
  .sprite([0, CRACK + 0.05, 0], 0.5, 0.5, GLOW.rays, { color: [0.6, 0.3, 1.6] })
  .sprite([0.25, CRACK + 0.3, 0.1], 0.07, 0.07, GLOW.glint, { color: [2.4, 1.8, 4], param: 0.3 })
  .sprite([-0.2, CRACK - 0.25, -0.1], 0.06, 0.06, GLOW.glint, { color: [2.4, 1.8, 4], param: 0.75 })
  .build());

export class AltarModel extends ModelBase {
  constructor() {
    super({ height: 2.8, radius: TRIAL.stone });
    const body = new THREE.Mesh(altarGeometry(), sharedPropMaterial());
    body.castShadow = true;
    body.receiveShadow = true;
    this.halo = glowMesh(haloGeometry());
    this.root.add(body, this.halo);
  }

  update(dt) {
    super.update(dt);
    tickSharedTime();
  }

  setDone(done) {
    this.halo.visible = !done;
  }
}

// ---- the barrier ----

const WALL = { height: 6, rise: 0.8, sink: 0.6 };

const wallVertex = /* glsl */ `
  attribute float aFoot; // the land under this point of the ring, relative to the altar (drape)
  varying float vUp;     // 0 at the foot … 1 at the top
  varying float vAround; // 0 … 1 around the ring
  #include <fog_pars_vertex>
  void main() {
    vUp = position.y / ${WALL.height.toFixed(1)};
    vAround = atan(position.z, position.x) / 6.2831853 + 0.5;
    vec4 mvPosition = modelViewMatrix * vec4(position.x, position.y + aFoot, position.z, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const WALL_PARS = /* glsl */ `
  uniform float uRise;
  varying float vUp;
  varying float vAround;
`;

const wallShade = /* glsl */ `
  const vec3 EDGE = vec3(0.5, 0.18, 1.35);
  vec4 shade() {
    float top = uRise;
    if (vUp > top) return vec4(0.0);
    float veil = 0.18 + 0.5 * smoothstep(0.35, 0.8, fxFbm(vec2(vAround * 60.0, vUp * 4.0 - uTime * 0.7)));
    float foot = exp(-vUp * 9.0) * 1.6; // bright where it meets the ground
    float head = smoothstep(top - 0.08, top, vUp) * 1.2; // the climbing lip
    float fade = pow(1.0 - vUp, 1.5);
    vec3 light = EDGE * (veil * fade + foot + head);
    return vec4(0.55 * light, 0.12 * fade * uRise);
  }
`;

let wallMaterial = null;

function wallParts() {
  wallMaterial ??= premultipliedMaterial({ vertexShader: wallVertex, pars: WALL_PARS, shade: wallShade, uniforms: { uRise: { value: 0 } } });
  wallMaterial.side = THREE.DoubleSide;
  // Each barrier drapes its own foot, so each has its own geometry.
  const geometry = new THREE.CylinderGeometry(TRIAL.radius, TRIAL.radius, WALL.height, 96, 1, true).translate(0, WALL.height / 2, 0);
  geometry.setAttribute('aFoot', new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count), 1));
  return { geometry, material: wallMaterial };
}

export class BarrierModel extends ModelBase {
  constructor() {
    super({ height: WALL.height, radius: TRIAL.radius });
    this.envelope = new Envelope();
    const { geometry, material } = wallParts();
    this.wall = instanceUniforms(new THREE.Mesh(geometry, material), { uRise: 0 });
    this.wall.userData.ownsGeometry = true;
    this.wall.renderOrder = ORDER.glow;
    this.root.add(this.wall);
    this.update(0);
  }

  update(dt) {
    super.update(dt);
    tickSharedTime();
    const level = this.envelope.step(dt);
    this.wall.userData.uniforms.uRise = level;
    this.wall.visible = level > 0;
  }

  // Lays the wall's foot on the land: ground(dx, dz) is the surface that far from the altar, relative to
  // the altar's own height. The wall is as tall everywhere, so it climbs and dips with the land.
  drape(ground) {
    const { position, aFoot } = this.wall.geometry.attributes;
    for (let k = 0; k < position.count; k++) aFoot.setX(k, ground(position.getX(k), position.getZ(k)));
    aFoot.needsUpdate = true;
  }

  play(name, { onDone } = {}) {
    if (name === 'open') this.envelope.play(1, WALL.rise, onDone);
    else if (name === 'close') this.envelope.play(0, WALL.sink, onDone);
    else onDone?.();
  }
}
