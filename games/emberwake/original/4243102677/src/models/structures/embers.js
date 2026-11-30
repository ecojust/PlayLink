// Fire pieces shared by the heartfire and the brazier: round logs, burning wood and a mound of coals,
// whose cracks and hot lumps glow in the ember material (glow is baked per vertex; uGlow scales it per
// instance). Positions are in the fire's frame: the coal bed's centre on y = 0.
import * as THREE from 'three';
import { clamp, smoothstep } from '../../core/math.js';
import { PALETTE, jitter } from '../kit.js';
import { log, smoothSeams, vary } from './builder.js';
import { bark } from './fittings.js';
import { LAYER } from './surface.js';

const TAU = Math.PI * 2;
const ASH = new THREE.Color(0x4a443e);
const CHAR = new THREE.Color(0x100c0a);
export const CHARRED_END = { color: 0x2a211b, layer: LAYER.endgrain, rough: 0.95, glow: 0.2 };
export const SOOT = new THREE.Color(0x15110e); // blackens the stone and iron round a fire
// A lump of pale ash or of black cinder, which may glow.
export const cinder = (rng, ash, glow = 0) => ({ color: vary(ash ? 0x4d4640 : 0x1d1815, rng, 0.1), layer: LAYER.coal, rough: 1, glow });

// How much a surface at p with normal n looks toward the fire's axis (0..1).
export const inwardness = (p, n) => clamp(-(n.x * p.x + n.z * p.z) / Math.max(Math.hypot(p.x, p.z), 1e-3), 0, 1);

// Burning wood: charred (at least `char`, 0..1), and glowing where it lies in the coals and on the
// lower faces that look into the fire; `scale` shrinks the heat bands for a smaller fire.
export function burning(rng, { scale = 1, char = 0.3 } = {}) {
  const heat = (p, n) => {
    const inCoals = 1 - smoothstep(0.12 * scale, 0.55 * scale, p.y);
    const low = 1 - smoothstep(0.3 * scale, 1.5 * scale, p.y);
    return clamp(inCoals * 0.7 + inwardness(p, n) * low * 0.8, 0, 1);
  };
  return { ...bark(rng, PALETTE.bark), paint: (c, p, n) => c.lerp(CHAR, char + (0.95 - char) * heat(p, n)), glow: heat };
}

// A slightly crooked log standing on y = 0.
export const roundLog = (radius, length, seed, top = radius * 0.85) =>
  smoothSeams(jitter(log(radius, length, { top, segments: 8, rows: 5 }), radius * 0.1, seed, 2.4));

// A log lying along the x axis, centred on the origin.
export function lyingLog(radius, length, seed) {
  const g = roundLog(radius, length, seed, radius * 0.92);
  g.translate(0, -length / 2, 0);
  return g.rotateZ(Math.PI / 2);
}

// A mound of ash and coal lumps on y = 0, `radius` across and `mound` high: grey ash at the rim,
// charcoal toward the middle, where the cracks and most lumps glow. `grain`: coal texture tiles per
// metre (6 × 6 lumps each).
export const moundHeight = (r, radius, mound) => mound * (1 - (r / radius) ** 2);

export function coalBed(b, rng, { radius, mound, lumps, size, seed, grain = 0.75 }) {
  const bed = new THREE.RingGeometry(0.02, radius, Math.round(14 + radius * 10), Math.max(3, Math.round(radius * 4.5))).rotateX(-Math.PI / 2);
  const pos = bed.attributes.position, uv = bed.attributes.uv;
  const height = (r) => moundHeight(r, radius, mound);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, height(Math.hypot(x, z)) + 0.015);
    uv.setXY(i, x * grain, z * grain);
  }
  jitter(bed, 0.02, seed, 3);
  const core = (p) => 1 - smoothstep(0.15 * radius, 0.8 * radius, Math.hypot(p.x, p.z));
  b.add(bed, {
    color: 0x1e1916, layer: LAYER.coal, rough: 1,
    paint: (c, p) => c.lerp(ASH, 0.75 * (1 - core(p))),
    glow: (p) => 0.85 * core(p) ** 1.5,
  });
  for (let n = 0; n < lumps; n++) {
    const r = Math.sqrt(rng.next()) * radius * 0.91;
    const a = rng.range(0, TAU);
    const s = rng.range(...size);
    const g = jitter(new THREE.IcosahedronGeometry(1, 0), 0.25, seed + 9 + n, 1.7);
    g.scale(s * rng.range(0.9, 1.4), s * rng.range(0.55, 0.8), s);
    g.rotateY(rng.range(0, TAU));
    g.translate(Math.sin(a) * r, height(r) + s * 0.25, Math.cos(a) * r);
    const ash = rng.chance(0.3 + 0.5 * smoothstep(0.37 * radius, 0.9 * radius, r));
    const glow = ash ? 0 : rng.range(0.3, 1) * (1 - smoothstep(0.18 * radius, 0.74 * radius, r));
    b.add(g, cinder(rng, ash, glow));
  }
}
