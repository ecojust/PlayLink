// Equipment drops (§5.3): a sword (weapon), a chest plate (armor) or an amulet (trinket), trimmed in
// the colour of its rarity. Rare and better set glowing gems in that colour (HDR, whitened so blue and
// violet still reach the bloom), epic and legendary glowing trims too; around them an aura grows from a
// faint halo (rare) to a brighter one with twinkling glints (epic) to turning rays and a ring (legendary).
// Geometry is built once per slot × rarity and shared.
import * as THREE from 'three';
import { RARITIES } from '../../config/content.js';
import { place } from '../kit.js';
import { Builder, boxBetween, cached, chamferBox, log, ring } from '../structures/builder.js';
import { LAYER } from '../structures/surface.js';
import { FxBuilder } from './fx.js';
import { GLOW } from './glow.js';
import { lump, scaleUv } from './shapes.js';
import { LEATHER, TWINE, hot } from './styles.js';

const TAU = Math.PI * 2;
const BRONZE = 0xa8743c;
// Per rarity: accent glow (× the accent colour) and how far that colour is pushed toward white.
const GLOW_BY_RARITY = [0, 0, 2, 2.6, 3.2];
const WHITEN = [0, 0, 0.12, 0.15, 0.12];

function styles(rarity) {
  const color = new THREE.Color(RARITIES[rarity].color);
  const glow = GLOW_BY_RARITY[rarity];
  const accent = { color: glow ? hot(color, WHITEN[rarity]) : color, layer: LAYER.plain, rough: 0.15, metal: 0.1, glow };
  return {
    color,
    accent,
    trim: { color: new THREE.Color(BRONZE).lerp(color, 0.55), layer: LAYER.iron, rough: 0.35, metal: 0.5 },
    // Epic and legendary trims glow along with their gems.
    glowingTrim: rarity >= 3 ? { ...accent, glow: glow * 0.6 } : null,
  };
}

// ---- weapon: a broad-bladed sword, lying flat ----

const STEEL_RIDGE = new THREE.Color(0x7d858e), STEEL_EDGE = new THREE.Color(0xe2e6ea);

// A diamond-section blade standing on y = 0: straight, narrowing a little, then an ogive point.
function blade(length, halfWidth, halfThickness) {
  const g = new THREE.CylinderGeometry(1, 1, 1, 4, 10, true).translate(0, 0.5, 0).toNonIndexed();
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const f = pos.getY(i);
    const k = (1 - 0.25 * f) * (f < 0.8 ? 1 : Math.sqrt((1 - f) / 0.2));
    pos.setXYZ(i, pos.getX(i) * halfWidth * k, f * length, pos.getZ(i) * halfThickness * k);
  }
  g.computeVertexNormals();
  return g;
}

function sword(s, rarity) {
  const b = new Builder();
  const guardY = 0.19, bladeLength = 0.47;
  b.add(place(lump(0.032, { seed: 3, rough: 0.06, segments: [10, 8] }), [0, 0.03, 0]), s.trim);
  b.add(place(log(0.018, 0.13, { top: 0.016, segments: 8 }), [0, 0.05, 0]), LEATHER);
  for (const y of [0.08, 0.115, 0.15]) b.add(place(ring(0.019, 0.004, { tubular: 10, radial: 4 }), [0, y, 0]), TWINE);
  b.add(place(chamferBox(0.23, 0.034, 0.044, 0.012), [0, guardY, 0]), s.trim);
  for (const side of [-1, 1]) {
    b.add(place(lump(0.024, { seed: 5 + side, rough: 0.06, segments: [8, 6] }), [side * 0.118, guardY + 0.006, 0]), s.trim);
  }
  b.add(place(blade(bladeLength, 0.047, 0.011), [0, guardY + 0.015, 0]), {
    color: 0xb4bac0, layer: LAYER.plain, rough: 0.28, metal: 0.55,
    paint: (c, p) => c.copy(Math.abs(p.x) > 1e-4 ? STEEL_EDGE : STEEL_RIDGE),
  });
  if (s.glowingTrim) {
    const y0 = guardY + 0.05, y1 = guardY + 0.015 + bladeLength * 0.72;
    const ridge = (y) => 0.011 * (1 - (0.25 * (y - guardY - 0.015)) / bladeLength) + 0.0012;
    for (const side of [-1, 1]) b.add(boxBetween([0, y0, side * ridge(y0)], [0, y1, side * ridge(y1)], 0.01, 0.003, 0.001), s.glowingTrim);
  }
  if (rarity >= 2) {
    for (const side of [-1, 1]) b.add(place(new THREE.IcosahedronGeometry(0.02, 0).scale(1, 1, 0.55), [0, guardY, side * 0.022]), s.accent);
  }
  // Lay it down, blade toward −Z, one face up and turned a little to catch the light, centred.
  return b.build({ ground: false }).rotateX(-Math.PI / 2).rotateZ(0.25).translate(0, 0.04, 0.34);
}

// ---- armor: a cuirass with pauldrons, standing and leaning back ----

function cuirass(s) {
  const b = new Builder();
  const depth = 0.62; // front-to-back squash of the lathe
  const profile = [[0, 0], [0.13, 0], [0.148, 0.035], [0.172, 0.12], [0.19, 0.2], [0.182, 0.258], [0.155, 0.298], [0.1, 0.322], [0.086, 0.33], [0, 0.33]];
  const radiusAt = (y) => {
    for (let k = 1; k < profile.length; k++) {
      const [x0, y0] = profile[k - 1], [x1, y1] = profile[k];
      if (y <= y1) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
    }
    return 0;
  };
  const plate = { color: new THREE.Color(0xaeb3b8).lerp(s.color, 0.25), layer: LAYER.iron, rough: 0.34, metal: 0.5 };
  const shell = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 20).scale(1, 1, depth);
  b.add(scaleUv(shell, 3, 1), {
    ...plate,
    // Darker in the hollows under the chest and toward the waist.
    paint: (c, p, n) => c.multiplyScalar(0.72 + 0.28 * Math.max(0, n.y * 0.5 + 0.5) + 0.12 * Math.min(1, p.y / 0.2)),
  });
  const trims = s.glowingTrim ?? s.trim;
  // Ridge down the front of the chest.
  const ridge = [];
  for (let y = 0.02; y <= 0.3; y += 0.035) ridge.push(new THREE.Vector3(0, y, radiusAt(y) * depth + 0.003));
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ridge), 16, 0.008, 5, false), trims);
  // Collar and waist bands.
  b.add(place(ring(0.094, 0.013, { tubular: 18, radial: 5 }), [0, 0.323, 0], [0, 0, 0], [1, 1, depth + 0.1]), trims);
  b.add(place(ring(0.132, 0.017, { tubular: 20, radial: 5 }), [0, 0.022, 0], [0, 0, 0], [1, 1, depth + 0.04]), LEATHER);
  b.add(place(chamferBox(0.045, 0.036, 0.016, 0.006), [0, 0.022, 0.13 * depth + 0.016]), s.trim);
  // Pauldrons: domed plates over the shoulders, rimmed.
  for (const side of [-1, 1]) {
    const dome = new THREE.SphereGeometry(0.085, 14, 7, 0, TAU, 0, Math.PI / 2).scale(1, 0.75, 0.9);
    b.add(place(dome, [side * 0.15, 0.262, 0], [0, 0, -side * 0.55]), plate);
    b.add(place(ring(0.083, 0.009, { tubular: 16, radial: 4 }).scale(1, 1, 0.9), [side * 0.15, 0.262, 0], [0, 0, -side * 0.55]), trims);
  }
  if (s.accent.glow) b.add(place(new THREE.IcosahedronGeometry(0.026, 0).scale(1, 1.2, 0.6), [0, 0.2, 0.19 * depth + 0.012]), s.accent);
  return b.build({ ground: false }).rotateX(-0.35).translate(0, 0.06, 0.04);
}

// ---- trinket: a teardrop gem in a bronze frame on a cord loop, lying tilted ----

// Point on a teardrop outline: the point at the top (y = 1), round at the bottom (y = −1).
const teardrop = (t) => [Math.sin(t) * Math.sin(t / 2), Math.cos(t)];

function amulet(s) {
  const b = new Builder();
  const h = 0.095; // frame half-height
  const frame = [];
  for (let k = 0; k < 40; k++) {
    const [x, y] = teardrop((k / 40) * TAU);
    frame.push(new THREE.Vector3(x * h * 1.02, y * h, 0));
  }
  const bronze = { color: new THREE.Color(BRONZE).lerp(s.color, 0.3), layer: LAYER.iron, rough: 0.35, metal: 0.5 };
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(frame, true), 60, 0.011, 6, true), bronze);
  // The gem: a faceted ball squeezed into the teardrop, domed front and back.
  const gem = new THREE.IcosahedronGeometry(1, 1);
  const pos = gem.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), k = Math.sqrt((1 - y) / 2);
    pos.setXYZ(i, pos.getX(i) * k * h * 1.05, y * h * 0.86, pos.getZ(i) * k * 0.045);
  }
  gem.computeVertexNormals();
  // The gem is most of the amulet, so it glows softer than the small gems on a sword or plate.
  b.add(place(gem, [0, -0.004, 0]), { ...s.accent, rough: 0.1, glow: s.accent.glow * 0.55 });
  b.add(place(ring(0.015, 0.006, { tubular: 10, radial: 4 }), [0, h + 0.016, 0], [0, 0, Math.PI / 2]), bronze);
  // Cord: a slack loop threaded through the bail.
  const cord = [];
  const R = 0.085;
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * TAU;
    const wobble = 1 + 0.06 * Math.sin(a * 3 + 0.7);
    cord.push(new THREE.Vector3(Math.sin(a) * R * wobble, h + 0.018 + R * (1 - Math.cos(a)) * wobble, 0.006 * Math.sin(a * 5)));
  }
  b.add(scaleUv(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cord, true), 72, 0.007, 5, true), 32, 1), {
    ...LEATHER, color: 0x5a3f28, layer: LAYER.rope,
  });
  // Lying on its back, raised 0.6 rad toward the viewer, gem centred on the spin axis.
  return b.build({ ground: false }).rotateX(-(Math.PI / 2 - 0.6)).translate(0, 0.09, 0.06);
}

// ---- aura ----

const AURA = { weapon: { y: 0.06, size: 0.44 }, armor: { y: 0.2, size: 0.38 }, trinket: { y: 0.1, size: 0.32 } };
const GLINTS = [[0.2, 0.14, 0.1], [-0.18, 0.05, -0.12], [0.06, 0.22, -0.2], [-0.1, 0.18, 0.2]];

function aura(slot, rarity, color) {
  if (rarity < 2) return null;
  const { y, size } = AURA[slot];
  const at = [0, y, 0];
  const tint = (k) => color.toArray().map((v) => v * k);
  const fx = new FxBuilder().sprite(at, size, size, GLOW.halo, { color: tint([0, 0, 0.45, 0.65, 0.85][rarity]) });
  if (rarity === 4) {
    fx.sprite(at, size * 1.5, size * 1.5, GLOW.rays, { color: tint(1.1) });
    fx.sprite(at, size * 1.05, size * 1.05, GLOW.ring, { color: tint(0.6) });
  }
  if (rarity >= 3) {
    const spark = hot(color, 0.5).multiplyScalar(3).toArray();
    GLINTS.slice(0, rarity === 4 ? 4 : 2).forEach(([dx, dy, dz], k) => {
      fx.sprite([dx, y + dy, dz], 0.07, 0.07, GLOW.glint, { color: spark, param: k / 4 });
    });
  }
  return fx.build();
}

const SHAPES = { weapon: sword, armor: cuirass, trinket: amulet };

export const equipmentGeometry = cached((slot, rarity) => {
  const s = styles(rarity);
  return { solid: SHAPES[slot](s, rarity), glow: aura(slot, rarity, s.color) };
});
