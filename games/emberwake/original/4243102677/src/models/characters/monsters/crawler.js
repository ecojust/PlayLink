// 影爬虫 crawler and its split-off young: low shadow hound/insect hybrids with a spiky back,
// clusters of glowing eyes on top of the head and six skittering legs (tripod gait).
// Actions: attack (lunge bite), leap (pounce), hit, die, spawn.
import { MONSTERS } from '../../../config/content.js';
import { PALETTE } from '../../kit.js';
import { CharacterModel, lazyTemplate } from '../character.js';
import { rigTemplate } from '../rig.js';
import { part, sphere, limb, horn, spike, ico } from '../parts.js';
import { MONSTER_LOOK } from '../looks.js';
import { keys, smooth } from '../anim.js';

const LEGS = [ // name, side (+1 = left/+X), tripod group; hip and knee are the leg's bone names
  ['FL', 1, 0], ['ML', 1, 1], ['BL', 1, 0],
  ['FR', -1, 1], ['MR', -1, 0], ['BR', -1, 1],
].map(([name, side, group]) => ({ name, side, group, hip: `hip${name}`, knee: `knee${name}` }));

const COLORS = {
  body: 0x241d2e,
  belly: 0x15111b,
  spike: 0x0f0c14,
  leg: 0x19141f,
  bone: 0xcfc3a6,
};

// d: dimensions of one variant. Legs are { F|M|B: [hip, knee, foot] } for the left side.
function build(d) {
  const spec = {
    root: [null, 0, 0, 0],
    body: ['root', 0, d.bodyY, 0],
    head: ['body', 0, d.head[1], d.head[2] - d.headR * 0.9],
    jaw: ['head', 0, d.head[1] - d.headR * 0.45, d.head[2] - d.headR * 0.4],
    tail: ['body', 0, d.tail[0][1], d.tail[0][2]],
    tail2: ['tail', 0, d.tail[1][1], d.tail[1][2]],
  };
  for (const leg of LEGS) {
    const [hip, knee] = d.legs[leg.name[0]];
    spec[leg.hip] = ['body', hip[0] * leg.side, hip[1], hip[2]];
    spec[leg.knee] = [leg.hip, knee[0] * leg.side, knee[1], knee[2]];
  }
  const rig = rigTemplate(spec);
  const P = [];
  const add = (geometry, bone, color, extra = {}) => P.push(part(geometry, { bone, color, tile: 'chitin', rough: 0.6, ...extra }));

  // Torso: a hunched chest and a heavy insect abdomen.
  for (const [r, at, s] of d.torso) add(sphere(r, at, s, [0, 0, 0], 9, 7), 'body', COLORS.body, { jitter: r * 0.12, seed: at[2] * 10 + 3, mottle: 0.2 });
  add(sphere(d.torso[0][0] * 0.8, [0, d.bodyY - d.torso[0][0] * 0.35, 0], [1, 0.5, 1.6]), 'body', COLORS.belly, { tile: 'hide' });

  // Head with a clutch of glowing eyes on top.
  const [hx, hy, hz] = d.head;
  add(sphere(d.headR, [hx, hy, hz], [1.1, 0.78, 1.25], [0.1, 0, 0], 9, 7), 'head', COLORS.body, { jitter: d.headR * 0.1, seed: 5 });
  for (const [x, y, z, r] of d.eyes) add(sphere(r, [x, y, z], 1, [0, 0, 0], 6, 4), 'head', PALETTE.eye, { eye: 1, tile: 'flat', rough: 0.3 });
  for (const s of [1, -1]) add(spike([s * d.headR * 0.4, hy - d.headR * 0.3, hz + d.headR * 0.95], [s * d.headR * 0.35, hy - d.headR * 0.95, hz + d.headR * 1.05], d.headR * 0.13, 4), 'head', COLORS.bone, { tile: 'bone' });

  // Jaw with a crooked row of teeth and hooked mandibles.
  const jy = hy - d.headR * 0.55, jz = hz + d.headR * 0.35;
  add(sphere(d.headR * 0.78, [0, jy, jz], [1, 0.42, 1.3], [0, 0, 0], 8, 5), 'jaw', COLORS.belly, { tile: 'hide' });
  for (let i = 0; i < d.teeth; i++) {
    const a = (i / (d.teeth - 1) - 0.5) * 2.2;
    const tx = Math.sin(a) * d.headR * 0.62, tz = jz + Math.cos(a) * d.headR * 0.85;
    add(spike([tx, jy + d.headR * 0.12, tz], [tx * 0.9, jy + d.headR * (0.42 + (i % 2) * 0.18), tz + 0.01], d.headR * 0.07, 4), 'jaw', COLORS.bone, { tile: 'bone' });
  }
  for (const s of [1, -1]) {
    add(horn([[s * d.headR * 0.7, jy, jz], [s * d.headR * 0.95, jy + 0.01, jz + d.headR * 0.8], [s * d.headR * 0.35, jy + 0.02, jz + d.headR * 1.35]], d.headR * 0.16), 'jaw', COLORS.bone, { tile: 'bone' });
  }

  // Spiky back ridge: uneven lengths, leaning back, a little off-centre.
  d.spikes.forEach(([x, z, len, lean], i) => {
    const base = [x, d.spineY(z), z];
    add(horn([base, [x * 1.3, base[1] + len * 0.55, z - len * 0.25 * lean], [x * 1.8, base[1] + len, z - len * 0.7 * lean]], len * 0.2), 'body', COLORS.spike, { rough: 0.45, seed: i });
  });

  // Tail: a whip ending in a hooked barb.
  const [t0, t1, t2] = d.tail;
  add(horn([t0, [0, (t0[1] + t1[1]) / 2 + 0.02, (t0[2] + t1[2]) / 2], t1], d.tailR, 5, 4), 'tail', COLORS.body);
  add(horn([t1, [0, t1[1] + 0.02, (t1[2] + t2[2]) / 2], t2], d.tailR * 0.7, 5, 4), 'tail2', COLORS.spike);

  // Six spindly legs: thigh up to a high knee, then a needle shin down to the ground.
  for (const leg of LEGS) {
    const [hip, knee, foot] = d.legs[leg.name[0]].map(([x, y, z]) => [x * leg.side, y, z]);
    add(limb(hip, knee, d.legR, d.legR * 0.8, 5), leg.hip, COLORS.leg, { tile: 'chitin' });
    add(ico(d.legR * 1.15, knee), leg.hip, COLORS.spike);
    add(limb(knee, foot, d.legR * 0.8, d.legR * 0.15, 5), leg.knee, COLORS.leg, { tile: 'chitin' });
  }
  return { rig, parts: P, height: d.height, radius: d.radius, contact: 0.2 };
}

const CRAWLER = {
  height: 0.7, radius: MONSTERS.crawler.radius, bodyY: 0.36,
  torso: [[0.17, [0, 0.4, 0.12], [1.05, 0.95, 1.1]], [0.19, [0, 0.35, -0.2], [1, 0.82, 1.3]]],
  head: [0, 0.43, 0.36], headR: 0.12,
  eyes: [[0.055, 0.5, 0.41, 0.04], [-0.06, 0.505, 0.4, 0.036], [0.105, 0.475, 0.35, 0.022], [-0.02, 0.52, 0.33, 0.02], [-0.1, 0.47, 0.37, 0.018]],
  teeth: 7,
  spikes: [[0.02, 0.2, 0.16, 1], [-0.03, 0.1, 0.22, 1.2], [0.04, -0.02, 0.19, 1], [-0.02, -0.13, 0.24, 1.3], [0.03, -0.25, 0.17, 1.1], [-0.02, -0.34, 0.12, 1], [0.12, -0.06, 0.1, 0.6]],
  spineY: (z) => 0.47 - Math.abs(z + 0.03) * 0.28,
  tail: [[0, 0.34, -0.4], [0, 0.35, -0.6], [0, 0.46, -0.74]], tailR: 0.045,
  legs: {
    F: [[0.12, 0.37, 0.16], [0.3, 0.5, 0.3], [0.36, 0.0, 0.42]],
    M: [[0.15, 0.34, -0.02], [0.37, 0.46, -0.02], [0.47, 0.0, -0.06]],
    B: [[0.12, 0.32, -0.22], [0.32, 0.44, -0.34], [0.4, 0.0, -0.48]],
  },
  legR: 0.03,
};

// The young: round belly, oversized head and eyes, stubby spikes and legs.
const MINI = {
  height: 0.45, radius: MONSTERS.crawler_mini.radius, bodyY: 0.22,
  torso: [[0.14, [0, 0.23, -0.04], [1.1, 0.95, 1.15]]],
  head: [0, 0.27, 0.15], headR: 0.115,
  eyes: [[0.05, 0.355, 0.2, 0.042], [-0.052, 0.35, 0.19, 0.036], [0.095, 0.32, 0.14, 0.02]],
  teeth: 5,
  spikes: [[0.02, 0.0, 0.1, 1], [-0.02, -0.1, 0.13, 1.2], [0.02, -0.19, 0.09, 1]],
  spineY: (z) => 0.34 - Math.abs(z + 0.05) * 0.3,
  tail: [[0, 0.2, -0.18], [0, 0.21, -0.28], [0, 0.26, -0.34]], tailR: 0.035,
  legs: {
    F: [[0.09, 0.22, 0.06], [0.19, 0.3, 0.14], [0.23, 0.0, 0.2]],
    M: [[0.11, 0.2, -0.04], [0.23, 0.28, -0.04], [0.29, 0.0, -0.06]],
    B: [[0.09, 0.19, -0.13], [0.2, 0.27, -0.2], [0.25, 0.0, -0.28]],
  },
  legR: 0.024,
};

const templates = { crawler: lazyTemplate(() => build(CRAWLER)), crawler_mini: lazyTemplate(() => build(MINI)) };

export class Crawler extends CharacterModel {
  constructor(opts, variant = 'crawler') {
    super(templates[variant](), {
      ...opts,
      look: MONSTER_LOOK,
      gait: variant === 'crawler' ? [3.2, 5.6] : [3.8, 6.4],
      actions: { attack: 0.45, leap: 0.7 },
      strikes: { attack: 0.55 }, // the lunge and the jaw snap peak
    });
  }

  pose() {
    const b = this.bones, t = this.clock, w = smooth(this.move * 2.5);
    const p = this.phase;

    // Skitter: tripod gait, each leg swings forward/back around the hip and lifts while swinging.
    for (const leg of LEGS) {
      const q = p + leg.group * Math.PI, side = leg.side;
      const hip = b[leg.hip];
      hip.rotation.y = -side * Math.sin(q) * 0.42 * w;
      hip.rotation.z = side * (Math.max(0, Math.cos(q)) * 0.45 * w + Math.sin(t * 1.7 + side) * 0.03);
    }
    b.body.position.y += Math.abs(Math.cos(p)) * 0.025 * w + Math.sin(t * 2.4) * 0.008;
    b.body.rotation.z = Math.sin(p) * 0.05 * w;
    b.body.rotation.x = 0.08 * w;
    b.head.rotation.y = Math.sin(t * 0.6) * 0.35 * (1 - w) + Math.sin(p) * 0.08 * w;
    b.head.rotation.x = Math.sin(t * 1.3) * 0.06 - 0.06 * w;
    b.jaw.rotation.x = 0.1 + Math.max(0, Math.sin(t * 7)) * 0.08 * (1 - w);
    b.tail.rotation.y = Math.sin(t * 2.1) * 0.35;
    b.tail.rotation.x = 0.1 + 0.15 * w;
    b.tail2.rotation.y = Math.sin(t * 2.1 - 0.9) * 0.45;

    const attack = this.progress('attack');
    if (attack >= 0) {
      const lunge = keys(attack, [[0, 0], [0.35, -1], [0.55, 1.2], [1, 0]]);
      b.body.position.z += lunge * 0.09;
      b.body.rotation.x += lunge * 0.22;
      b.head.rotation.x += lunge * 0.18;
      b.jaw.rotation.x += keys(attack, [[0, 0], [0.3, 0.75], [0.48, 0.8], [0.56, 0], [1, 0]]);
      b.hipFL.rotation.z += Math.max(0, -lunge) * 0.6;
      b.hipFR.rotation.z -= Math.max(0, -lunge) * 0.6;
    }

    const leap = this.progress('leap');
    if (leap >= 0) {
      const crouch = keys(leap, [[0, 0], [0.22, 1], [0.32, -0.4], [0.75, -0.2], [0.85, 0.7], [1, 0]]);
      const air = leap > 0.25 && leap < 0.8 ? Math.sin(((leap - 0.25) / 0.55) * Math.PI) : 0;
      this.body.position.y += air * this.height * 0.75;
      b.body.position.y -= crouch * 0.07;
      b.body.rotation.x += keys(leap, [[0, 0], [0.22, 0.15], [0.35, -0.35], [0.7, 0.3], [0.85, 0.1], [1, 0]]);
      b.jaw.rotation.x += air * 0.7;
      for (const { hip, knee, side } of LEGS) {
        b[hip].rotation.z += side * (air * 0.5 - crouch * 0.25);
        b[knee].rotation.z -= side * air * 0.9;
      }
    }

    const hit = this.hitAmount;
    if (hit > 0) {
      b.body.rotation.x -= hit * 0.35;
      b.body.position.z -= hit * 0.05;
      b.head.rotation.x -= hit * 0.3;
      b.jaw.rotation.x += hit * 0.4;
    }

    if (this.progress('spawn') >= 0) {
      for (const { hip, side } of LEGS) b[hip].rotation.z += side * Math.sin(this.time * 22 + side * 2) * 0.35;
    }

    const die = this.dieT;
    if (die >= 0) {
      // Flip onto the back and curl the legs up like a dead insect.
      const k = smooth(die / 0.45);
      b.root.rotation.z = k * 2.4;
      b.root.position.y = Math.sin(Math.min(1, die / 0.45) * Math.PI) * 0.15 + k * 0.28;
      for (const { hip, knee, side } of LEGS) {
        b[hip].rotation.z += side * k * 0.5 + Math.sin(this.time * 30 + side) * 0.2 * (1 - k);
        b[knee].rotation.z -= side * k * 1.4;
      }
      b.jaw.rotation.x += k * 0.6;
    }
  }
}
