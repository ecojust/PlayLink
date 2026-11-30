// Resource and consumable pickups (§5.3): each kind one merged geometry, built once and shared, resting
// on y = 0 around the spin axis. From the game camera a pickup is 15–20 px across, so each is a bold
// silhouette in its inventory icon's colours; the surface layers carry the close-up texture.
import * as THREE from 'three';
import { clamp, smoothstep } from '../../core/math.js';
import { createRng } from '../../core/rng.js';
import { jitter, place, valueNoise } from '../kit.js';
import { Builder, chamferBox, log, logBetween, ring, smoothSeams, tip, vary } from '../structures/builder.js';
import { LAYER } from '../structures/surface.js';
import { FxBuilder } from './fx.js';
import { GLOW } from './glow.js';
import { band, boneParts, chunk, leaf, lump, scaleUv } from './shapes.js';
import { BONE, LEATHER, TWINE, facets } from './styles.js';

const TAU = Math.PI * 2;
const _v = new THREE.Vector3();

// Three logs, two below and one on top, lashed together near both ends.
function wood() {
  const b = new Builder();
  const rand = createRng(7);
  const bark = { color: 0x6e4b33, layer: LAYER.bark, rough: 0.9 };
  const grain = { color: 0xcfa874, layer: LAYER.endgrain, rough: 0.8 };
  const r = 0.078;
  const axes = [[r, 0.082], [r, -0.082], [r + 0.138, 0.004]]; // [y, z] of each log
  axes.forEach(([y, z], i) => {
    const length = 0.5 + rand.range(-0.04, 0.03);
    const g = log(r * rand.range(0.94, 1.03), length, { segments: 10, rows: 4, around: 0.25, along: 0.45 });
    g.translate(0, -length / 2, 0).rotateY(rand.range(0, TAU));
    smoothSeams(jitter(g, 0.006, 30 + i, 7));
    g.rotateZ(-Math.PI / 2).rotateY(rand.range(-0.05, 0.05)).translate(rand.range(-0.03, 0.03), y, z);
    b.add(g, { ...bark, color: vary(bark.color, rand, 0.1) }, { ...grain, color: vary(grain.color, rand, 0.06) });
  });
  for (const x of [-0.13, 0.12]) b.add(band(axes, r * 1.03, 0.011).translate(x, 0, 0), TWINE);
  return b.build({ ground: false });
}

// Three quarried blocks, chipped and flat-faceted.
function stone() {
  const b = new Builder();
  const rand = createRng(5);
  const blocks = [
    [[0.22, 0.15, 0.18], [-0.07, 0.075, 0.05], [0.04, 0.35, -0.05]],
    [[0.19, 0.14, 0.16], [0.11, 0.07, -0.05], [-0.05, -0.55, 0.04]],
    [[0.17, 0.13, 0.15], [0.01, 0.19, -0.005], [0.22, 1.2, 0.28]],
  ];
  blocks.forEach(([[w, h, d], at, rot], i) => {
    const g = chamferBox(w, h, d, 0.032, { density: 3.5, offset: [rand.next(), rand.next()] });
    jitter(g, 0.013, 40 + i, 11);
    b.add(place(g, at, rot), { color: vary(0x9a9ea4, rand, 0.07), layer: LAYER.stone, rough: 0.85, paint: facets });
  });
  return b.build({ ground: false });
}

// Green cord drying to straw in patches; each strand starts from its own shade of green.
const STRAW = new THREE.Color(0xae9a58);
const GRASS = {
  color: 0x6b7b34, layer: LAYER.rope, rough: 0.9,
  paint: (c, p) => c.lerp(STRAW, smoothstep(0.3, 0.75, valueNoise(p.x * 14 + p.y * 9, p.z * 14, 6))),
};

// A hank of grass cord: strands twisted round each other into a thick loop, bound twice with twine,
// loose blades sticking out all round.
function fiber() {
  const b = new Builder();
  const R = 0.12, squash = 0.82, twist = 5, strands = 5, spread = 0.03;
  const rand = createRng(3);
  const centre = (a) => new THREE.Vector3(Math.cos(a) * R, 0.055, Math.sin(a) * R * squash);
  for (let k = 0; k < strands; k++) {
    const points = [];
    for (let i = 0; i < 160; i++) {
      const a = (i / 160) * TAU, phi = (k / strands) * TAU + twist * a;
      const out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a) * squash).normalize();
      const r = spread * (1 + 0.25 * Math.sin(a * 3 + k));
      points.push(centre(a).addScaledVector(out, Math.cos(phi) * r).add(_v.set(0, Math.sin(phi) * r * 0.8, 0)));
    }
    const strand = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 240, 0.017, 6, true);
    b.add(scaleUv(strand, 30, 1), { ...GRASS, color: vary(GRASS.color, rand, 0.08) });
  }
  for (const a of [0.35, Math.PI + 0.35]) {
    const at = centre(a);
    const tie = new THREE.TorusGeometry(spread + 0.02, 0.009, 5, 14).rotateY(Math.atan2(-Math.sin(a), Math.cos(a) * squash));
    b.add(scaleUv(tie.translate(at.x, at.y, at.z), 3, 1), TWINE);
  }
  for (let k = 0; k < 9; k++) {
    const a = rand.range(0, TAU), at = centre(a);
    const blade = tip(0.008, rand.range(0.09, 0.15), { segments: 3 }).scale(1, 1, 0.35);
    const outward = rand.chance(0.6) ? 1 : -1;
    b.add(place(blade, [at.x, at.y + 0.01, at.z], [rand.range(-0.4, 0.4), -a, -outward * rand.range(0.7, 1.3)]), {
      color: rand.chance(0.5) ? 0x7d8a3c : 0xb4a05e, layer: LAYER.plain, rough: 0.8,
    });
  }
  return b.build({ ground: false });
}

const FLINT_DARK = new THREE.Color(0x4b5566), FLINT_MID = new THREE.Color(0x808b9b), FLINT_PALE = new THREE.Color(0xdad4c6);

// A knapped leaf-shaped blade: flat-faceted scars in blue-grey, pale where the edge is thin,
// tilted to catch the light.
function flint() {
  const g = new THREE.SphereGeometry(1, 14, 7).rotateZ(Math.PI / 2).toNonIndexed();
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = -pos.getX(i); // −1 at the base … 1 at the point
    const taper = (1 - 0.3 * x - 0.1 * x * x) * Math.max(0, 1 - x * x) ** 0.4;
    pos.setXYZ(i, x * 0.21, pos.getY(i) * 0.04 * taper, pos.getZ(i) * 0.1 * taper);
  }
  jitter(g, 0.008, 17, 18);
  const thin = (p) => 1 - smoothstep(0.004, 0.016, Math.abs(p.y));
  const geometry = new Builder().add(g, {
    color: 0x4b5566, layer: LAYER.stone, rough: 0.35,
    paint: (c, p, n) => c.copy(FLINT_DARK).lerp(FLINT_MID, valueNoise(n.x * 3.1 + 5, n.z * 3.3 + n.y * 1.9, 8))
      .lerp(FLINT_PALE, thin(p)),
  }).build({ ground: false });
  return geometry.rotateX(0.55).translate(0, 0.07, 0);
}

// A lumpy nugget and two crumbs: deep folds dark, the bulges catching the light.
function gold() {
  const b = new Builder();
  const lumps = [
    [0.12, [0, 0.085, 0], [1.25, 0.75, 1]],
    [0.055, [0.1, 0.035, 0.12], [1.1, 0.75, 1]],
    [0.04, [-0.08, 0.026, -0.13], [1, 0.7, 1.2]],
  ];
  lumps.forEach(([r, at, scale], i) => {
    const g = new THREE.SphereGeometry(r, 20, 14).scale(...scale);
    jitter(g, r * 0.3, 50 + i * 3, 1.6 / r);
    jitter(g, r * 0.08, 57 + i, 6 / r);
    smoothSeams(g);
    const centre = new THREE.Vector3(...at), stretch = new THREE.Vector3(...scale);
    const bulge = (p) => _v.copy(p).sub(centre).divide(stretch).length() / r;
    b.add(place(g, at), {
      color: 0xf6c84c, layer: LAYER.iron, rough: 0.3, metal: 0.3,
      paint: (c, p) => c.multiplyScalar(0.6 + 0.7 * smoothstep(0.62, 1.05, bulge(p))),
    });
  });
  return b.build({ ground: false });
}

const glint = (at, size, color) => new FxBuilder().sprite(at, size, size, GLOW.glint, { color }).build();

// A six-sided crystal standing on its root, `length` tall.
function crystal(radius, length, seed) {
  const profile = [[0, -0.03], [radius * 0.85, -0.01], [radius, length * 0.14], [radius * 0.9, length * 0.7], [0, length]];
  const g = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 6).toNonIndexed();
  return jitter(g, radius * 0.1, seed, 2 / radius);
}

const SPRIG = [
  [0.062, 0.36, 0.1, 0, [0, 0.02, 0]],
  [0.046, 0.25, 0.48, 1.2, [0.05, 0.02, 0.04]],
  [0.04, 0.22, 0.58, 2.9, [-0.05, 0.02, 0.02]],
  [0.036, 0.17, 0.72, 4.3, [-0.02, 0.02, -0.06]],
  [0.03, 0.13, 0.82, 5.5, [0.05, 0.02, -0.05]],
];

// Crystals fanning out of a dark rock, `color` at the root going `tipColor` toward the tips; `glow`
// scales how brightly they shine (0 = not at all). Nightshard, glowstone and frost crystal.
function crystalSprig({ rock, color, tipColor, glow, rough = 0.2 }) {
  const b = new Builder();
  const base = chunk(0.12, { detail: 1, seed: 4, rough: 0.2, scale: [1.15, 0.42, 1.05] });
  b.add(place(base, [0, 0.03, 0]), { color: rock, layer: LAYER.stone, rough: 0.7 });
  const tip = new THREE.Color(tipColor);
  SPRIG.forEach(([radius, length, lean, yaw, at], i) => {
    const g = crystal(radius, length, 60 + i).rotateX(lean).rotateY(yaw).translate(...at);
    const root = new THREE.Vector3(...at);
    const dir = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(lean, yaw, 0, 'YXZ'));
    const along = (p) => clamp(_v.copy(p).sub(root).dot(dir) / length, 0, 1);
    b.add(g, {
      color, layer: LAYER.plain, rough,
      paint: (c, p) => c.lerp(tip, 0.3 * smoothstep(0.5, 1, along(p))),
      glow: (p) => glow * (0.45 + 1.5 * smoothstep(0.25, 1, along(p))),
    });
  });
  return b.build({ ground: false });
}

const shard = () => crystalSprig({ rock: 0x35303e, color: 0x8f5bff, tipColor: 0xffffff, glow: 1 });
const glowstone = () => crystalSprig({ rock: 0x4a4436, color: 0xc8b048, tipColor: 0xfff4b0, glow: 0.5, rough: 0.3 });
const frostCrystal = () => crystalSprig({ rock: 0x3e4a56, color: 0x7cb4d8, tipColor: 0xf0faff, glow: 0, rough: 0.1 });

const RUST = new THREE.Color(0x9a4a24), IRON_ROCK = new THREE.Color(0x5e554e);

// Two lumps of ore: grey-brown rock blotched and streaked with rust.
function ironOre() {
  const b = new Builder();
  for (const [r, at, seed] of [[0.12, [-0.03, 0.08, 0.02], 21], [0.08, [0.12, 0.055, -0.06], 22]]) {
    b.add(place(chunk(r, { detail: 1, seed, rough: 0.25, scale: [1.2, 0.75, 1] }), at), {
      color: 0x5e554e, layer: LAYER.stone, rough: 0.8, paint: (c, p) => c.copy(IRON_ROCK)
        .lerp(RUST, smoothstep(0.45, 0.7, valueNoise(p.x * 26 + p.y * 11, p.z * 26, seed))),
    });
  }
  return b.build({ ground: false });
}

const GLASS_BLACK = new THREE.Color(0x0e0c12), GLASS_SHEEN = new THREE.Color(0x5a4880);

// A shard of black volcanic glass, struck flat on its faces, violet where they face the sky.
function obsidian() {
  const g = chunk(0.13, { detail: 0, seed: 31, rough: 0.3, scale: [1.3, 0.8, 0.9] });
  return new Builder().add(place(g, [0, 0.09, 0], [0.2, 0.4, 0.3]), {
    color: 0x0e0c12, layer: LAYER.plain, rough: 0.12,
    paint: (c, p, n) => facets(c.copy(GLASS_BLACK).lerp(GLASS_SHEEN, 0.6 * smoothstep(0.4, 0.95, n.y)), p, n),
  }).build({ ground: false });
}

// A pitted lump of pale blue metal, dark in its pits (gold's nugget, rougher).
function starmetal() {
  const r = 0.11, at = [0, 0.085, 0], scale = [1.2, 0.8, 1];
  const g = new THREE.SphereGeometry(r, 20, 14).scale(...scale);
  jitter(g, r * 0.25, 41, 1.8 / r);
  jitter(g, r * 0.1, 43, 7 / r);
  smoothSeams(g);
  const centre = new THREE.Vector3(...at), stretch = new THREE.Vector3(...scale);
  const bulge = (p) => _v.copy(p).sub(centre).divide(stretch).length() / r;
  return new Builder().add(place(g, at), {
    color: 0xc4d2ff, layer: LAYER.iron, rough: 0.35, metal: 0.4,
    paint: (c, p) => c.multiplyScalar(0.5 + 0.7 * smoothstep(0.7, 1.05, bulge(p))),
  }).build({ ground: false });
}

const shardGlow = () => new FxBuilder()
  .sprite([0, 0.16, 0], 0.36, 0.36, GLOW.halo, { color: [0.3, 0.12, 1.0] })
  .sprite([0.02, 0.37, 0.03], 0.07, 0.07, GLOW.glint, { color: [2.4, 1.8, 4], param: 0.2 })
  .sprite([-0.1, 0.2, 0.08], 0.05, 0.05, GLOW.glint, { color: [2.4, 1.8, 4], param: 0.65 })
  .build();

const BONE_STYLE = { ...BONE, color: 0xddd2b8 };

// Two bones crossed.
function bone() {
  const b = new Builder();
  for (const [yaw, y, seed] of [[0.62, 0.036, 1], [-0.62, 0.084, 5]]) {
    for (const g of boneParts(0.46, 0.026, (g) => g.rotateY(yaw).translate(0, y, 0), seed)) b.add(g, BONE_STYLE);
  }
  return b.build({ ground: false });
}

// A sprig of glossy red berries on a twig, two leaves at its tip.
function berry() {
  const b = new Builder();
  const twig = { color: 0x4a3322, layer: LAYER.bark, rough: 0.85 };
  b.add(logBetween([-0.2, 0.15, -0.03], [0.04, 0.16, 0], 0.012, { top: 0.01, segments: 5 }), twig);
  b.add(logBetween([0.04, 0.16, 0], [0.19, 0.13, 0.04], 0.01, { top: 0.006, segments: 5 }), twig);
  const berries = [
    [0.02, 0.05, 0.0, 0.05], [0.095, 0.048, 0.04, 0.046], [0.085, 0.05, -0.048, 0.047], [-0.055, 0.047, 0.045, 0.045],
    [-0.05, 0.05, -0.042, 0.046], [0.03, 0.118, 0.035, 0.043], [0.035, 0.11, -0.038, 0.044], [-0.025, 0.12, 0.0, 0.042],
    [0.105, 0.105, 0.0, 0.04],
  ];
  const rand = createRng(9);
  berries.forEach(([x, y, z, r], i) => {
    b.add(place(lump(r, { seed: 70 + i, rough: 0.05, segments: [12, 9] }), [x, y, z]), {
      color: vary(rand.chance(0.5) ? 0xb81d2c : 0xcc2c38, rand, 0.1), layer: LAYER.plain, rough: 0.22,
      paint: (c, p, n) => c.multiplyScalar(0.65 + 0.35 * smoothstep(-0.6, 0.8, n.y)),
    });
    if (y > 0.1) b.add(logBetween([x * 0.6, 0.16, z * 0.3], [x, y + r * 0.8, z], 0.004, { segments: 4 }), twig);
  });
  const green = new THREE.Color(0x4c7a2a), pale = new THREE.Color(0x86a84a);
  const leafStyle = {
    color: 0x4c7a2a, layer: LAYER.plain, rough: 0.55,
    paint: (c, p, n) => c.copy(green).lerp(pale, 0.35 * smoothstep(0.2, 1, n.y)),
  };
  b.add(place(leaf(0.18, 0.055), [0.17, 0.135, 0.03], [0.15, 0.55, -0.1]), leafStyle);
  b.add(place(leaf(0.15, 0.05), [0.17, 0.135, 0.03], [-0.2, -0.75, 0.05]), leafStyle);
  return b.build({ ground: false });
}

const CRUST = new THREE.Color(0x4b1d10), ROAST = new THREE.Color(0x9a4426), FAT = new THREE.Color(0xd0955e);

// A roast haunch on its bone: seared crust, a glistening top, the knuckle sticking out.
function meat() {
  const b = new Builder();
  const g = new THREE.SphereGeometry(0.11, 20, 14);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const k = 1 - 0.55 * smoothstep(-0.02, 0.11, x);
    pos.setXYZ(i, x * 1.5, pos.getY(i) * k * 0.92, pos.getZ(i) * k);
  }
  smoothSeams(jitter(g, 0.012, 9, 14));
  b.add(place(g, [-0.06, 0.1, 0]), {
    color: 0x9a4426, layer: LAYER.stone, rough: 0.42,
    paint: (c, p, n) => c.copy(CRUST).lerp(ROAST, smoothstep(0.25, 0.7, valueNoise(p.x * 22, p.z * 22 + p.y * 17, 12)))
      .lerp(FAT, 0.35 * smoothstep(0.55, 0.95, n.y) * valueNoise(p.x * 30 + 3, p.z * 30, 13)),
  });
  b.add(logBetween([0.07, 0.1, 0], [0.24, 0.105, 0], 0.021, { top: 0.018, segments: 8, open: true }), BONE_STYLE);
  for (const side of [-1, 1]) {
    b.add(place(lump(0.03, { seed: 80 + side, rough: 0.08, segments: [10, 7] }), [0.255, 0.105, side * 0.022]), BONE_STYLE);
  }
  return b.build({ ground: false });
}

const SALVE = new THREE.Color(0x86b04c), SALVE_DARK = new THREE.Color(0x4f7a2e), GLAZE = new THREE.Color(0x6e3a22);

// A clay pot of green salve, spilling over the lip, herb leaves stuck in it, a cloth band at the neck.
function salve() {
  const b = new Builder();
  const profile = [
    [0, 0], [0.075, 0], [0.095, 0.012], [0.118, 0.06], [0.122, 0.105], [0.11, 0.155], [0.092, 0.185],
    [0.09, 0.2], [0.104, 0.214], [0.106, 0.226], [0.094, 0.232], [0.085, 0.215],
  ];
  const glaze = (p) => smoothstep(0.116, 0.12, p.y) * (1 - smoothstep(0.15, 0.154, p.y));
  b.add(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 16), {
    color: 0xab663e, layer: LAYER.stone, rough: 0.78,
    paint: (c, p) => c.multiplyScalar(1 - 0.35 * glaze(p)).lerp(GLAZE, 0.5 * glaze(p)),
  });
  const surface = new THREE.SphereGeometry(0.088, 16, 6, 0, TAU, 0, Math.PI / 2).scale(1, 0.28, 1);
  b.add(place(surface, [0, 0.212, 0]), {
    color: 0x86b04c, layer: LAYER.plain, rough: 0.3,
    paint: (c, p) => c.copy(SALVE_DARK).lerp(SALVE, 0.5 + 0.5 * valueNoise(p.x * 40, p.z * 40, 14)),
  });
  for (const [a, drop] of [[0.6, 0.05], [2.4, 0.035], [4.4, 0.06]]) {
    const drip = lump(0.014, { seed: 90, rough: 0.05, segments: [8, 6], scale: [0.7, 1 + drop * 30, 1] });
    b.add(place(drip, [Math.cos(a) * 0.1, 0.215 - drop * 0.5, Math.sin(a) * 0.1], [0, -a, 0]), {
      color: 0x86b04c, layer: LAYER.plain, rough: 0.3,
    });
  }
  b.add(place(ring(0.094, 0.011, { tubular: 16, radial: 5 }), [0, 0.193, 0]), { color: 0xd8cbaa, layer: LAYER.cloth, rough: 0.9 });
  const herb = { color: 0x5a8a34, layer: LAYER.plain, rough: 0.55, paint: (c, p, n) => c.multiplyScalar(0.8 + 0.3 * n.y) };
  for (const [yaw, lift, len] of [[0.3, 1.05, 0.17], [2.6, 0.9, 0.15], [4.4, 1.2, 0.13]]) {
    b.add(place(leaf(len, 0.045, { droop: 0.15 }), [Math.cos(yaw) * 0.02, 0.215, -Math.sin(yaw) * 0.02], [0, yaw, lift]), herb);
  }
  return b.build({ ground: false });
}

// An unlit torch: a stick with an oily cloth-wrapped head, lashed twice, head raised.
function torch() {
  const b = new Builder();
  b.add(log(0.021, 0.44, { top: 0.018, segments: 7, rows: 3, around: 0.12, along: 0.3 }), {
    color: 0x7d5c3c, layer: LAYER.grain, rough: 0.75,
  });
  const head = log(0.042, 0.13, { top: 0.036, segments: 9, rows: 4, around: 0.1, along: 0.1 });
  smoothSeams(jitter(head, 0.005, 11, 30));
  const soot = new THREE.Color(0x1f1813);
  b.add(place(head, [0, 0.36, 0]), {
    ...LEATHER, color: 0x9a7a52,
    paint: (c, p) => c.lerp(soot, smoothstep(0.44, 0.5, p.y)),
  });
  for (const y of [0.375, 0.465]) b.add(place(ring(0.043, 0.006, { tubular: 12, radial: 4 }), [0, y, 0], [0.12, 0, 0]), TWINE);
  return b.build({ ground: false }).rotateZ(-1.22).translate(-0.2, 0.05, 0);
}

// kind -> { solid geometry, glow geometry | null }, built once on first use.
const BUILDERS = {
  wood: () => ({ solid: wood() }),
  stone: () => ({ solid: stone() }),
  fiber: () => ({ solid: fiber() }),
  flint: () => ({ solid: flint() }),
  gold: () => ({ solid: gold(), glow: glint([0.02, 0.19, 0.02], 0.08, [3.2, 2.5, 1.4]) }),
  shard: () => ({ solid: shard(), glow: shardGlow() }),
  bone: () => ({ solid: bone() }),
  berry: () => ({ solid: berry() }),
  meat: () => ({ solid: meat() }),
  salve: () => ({ solid: salve() }),
  torch: () => ({ solid: torch() }),
  iron_ore: () => ({ solid: ironOre() }),
  glowstone: () => ({ solid: glowstone() }),
  frost_crystal: () => ({ solid: frostCrystal() }),
  obsidian: () => ({ solid: obsidian() }),
  starmetal: () => ({ solid: starmetal(), glow: glint([0.03, 0.17, 0.02], 0.08, [1.6, 2.0, 3.2]) }),
};

export const PICKUP_KINDS = Object.keys(BUILDERS);

const built = new Map();
export function pickupGeometry(kind) {
  if (!built.has(kind)) built.set(kind, { glow: null, ...BUILDERS[kind]() });
  return built.get(kind);
}
