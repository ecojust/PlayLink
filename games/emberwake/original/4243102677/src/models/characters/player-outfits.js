// The player's three looks, one per hero (PLAYER_HEROES), on the one body player.js builds: each outfit
// gives its extra bones (from the body's joints D), its hair and limb colours, what it wears over them
// (dress) and how that cloth moves (pose, after the gait and the actions).
//   emberguard    守火骑士: steel helm with a red crest, broad plate and pauldrons, a red cloak under a
//                 round shield slung on the back
//   nightstalker  夜行者: charcoal hood, a teal scarf over the mouth with tails behind, dark leather
//   flamecaller   薪火术士: an indigo robe to the ankles with ember hems, bell sleeves and a stole, a
//                 wide-brimmed hood
// Ember-hem parts glow through the player's accent channel, which the staff's head lights (player.js).
import * as THREE from 'three';
import { place } from '../kit.js';
import { sphere, box, limb, lathe, torus, plank, horn, sheet } from './parts.js';
import { lerp } from './anim.js';
import { profile, shell, tabardBones, hangTabards } from './heroes/robe.js';

const SKIN = { color: 0xf0d2b0, tile: 'skin', mottle: 0.06 };
const LEATHER = { color: 0x6b4428, tile: 'leather' };
const BOOT = { color: 0x2b1e17, tile: 'leather' };
const GOLD = { color: 0xc9962f, tile: 'metal', metal: 0.7, rough: 0.35 };
const EMBER = { color: 0xffb070, tile: 'flat', glow: 1 };

// A cap of radius r about `at` over the head, from the crown down to theta0, and its sides and back
// from theta0 to theta1 with the face left open (gap radians either side of +Z).
function capAndSides(r, at, theta0, theta1, gap, scale = [1, 1, 1]) {
  const cap = new THREE.SphereGeometry(r, 14, 5, 0, Math.PI * 2, 0, theta0);
  const sides = new THREE.SphereGeometry(r, 14, 5, Math.PI / 2 + gap, Math.PI * 2 - 2 * gap, theta0, theta1 - theta0);
  return [place(cap, at, [0, 0, 0], scale), place(sides, at, [0, 0, 0], scale)];
}

// A few locks of hair falling from under a hood onto the forehead.
function bangs(add, color, y, z) {
  for (const [x, dx] of [[-0.07, -0.02], [0, 0.01], [0.06, 0.025]]) {
    add(horn([[x, y + 0.03, z - 0.03], [x + dx * 0.5, y, z + 0.01], [x + dx, y - 0.045, z + 0.015]], 0.03, 5, 4), 'head', { color, tile: 'fur' });
  }
}

// ---- 守火骑士 ----

const STEEL = { color: 0x9aa3ad, tile: 'plate', metal: 0.55, rough: 0.38 };
const STEEL_DARK = { color: 0x69717b, tile: 'plate', metal: 0.5, rough: 0.45 };
const MAIL = { color: 0x7d848e, tile: 'metal', metal: 0.45, rough: 0.55 };
const RED = { color: 0x9c2a22, tile: 'cloth', rough: 0.9 };
const RED_DARK = { color: 0x7a1f1a, tile: 'cloth', rough: 0.9 };
const SHIELD = { color: 0x8a2b20, tile: 'wood', rough: 0.7 };

// Cloak: u = 0..1 left edge to right, v = 0..1 shoulders to calves.
function cloakPoint(u, v, grow = 0) {
  const s = Math.sqrt(v), spread = lerp(1.25, 1.1, v);
  const phi = lerp(spread, -spread, u);
  return [(0.17 + 0.17 * s + grow) * Math.sin(phi), lerp(1.25, 0.36, v), -(0.13 + 0.15 * s + grow) * Math.cos(phi)];
}
const cloak = (v0, v1, rows, grow) => sheet((u, v) => cloakPoint(u, lerp(v0, v1, v), grow), 8, rows);

// The shield leans out at the bottom, over the cloak: its face turns to AXIS.
const SHIELD_AT = [0, 1.07, -0.26];
const SHIELD_TILT = 0.28;
const AXIS = [0, Math.sin(SHIELD_TILT), -Math.cos(SHIELD_TILT)];
const along = (k) => SHIELD_AT.map((c, i) => c + AXIS[i] * k);

const emberguard = {
  bones: () => ({
    trail: ['chest', ...cloakPoint(0.5, 0)],
    trail2: ['trail', ...cloakPoint(0.5, 0.4)],
  }),
  hair: 0x3a2618,
  limbs: { sleeve: MAIL, cuff: STEEL, hand: STEEL_DARK, trousers: { color: 0x3a2e28, tile: 'leather' }, knee: STEEL, boot: STEEL_DARK, bootCuff: STEEL },
  dress(add) {
    // Helm: crown and cheek guards, a brow band, a nasal and a red crest front to back.
    const [crown, guards] = capAndSides(0.215, [0, 1.46, 0.005], 1.12, 2.05, 0.72);
    add(crown, 'head', STEEL);
    add(guards, 'head', STEEL);
    add(place(torus(0.214, 0.014, [0, 0, 0], [Math.PI / 2, 0, 0], 4, 18), [0, 1.556, 0.005]), 'head', STEEL_DARK);
    add(box([0.026, 0.07, 0.02], [0, 1.53, 0.21], [-0.12, 0, 0]), 'head', STEEL_DARK);
    add(horn([[0, 1.655, 0.13], [0, 1.715, 0.02], [0, 1.705, -0.12], [0, 1.63, -0.24]], 0.05, 6, 8), 'head', { ...RED, tile: 'fur' });

    // Torso: a broad breastplate over a mail waist and skirt, a red tabard, belt with a gold buckle.
    add(lathe([[0.15, 0.99], [0.176, 1.05], [0.186, 1.13], [0.178, 1.2], [0.135, 1.258], [0.066, 1.285]], [0, 0, 0], 12, [0, 0, 0], [1.08, 1, 0.82]), 'chest', STEEL);
    add(box([0.05, 0.05, 0.015], [0, 1.14, 0.155], [0, 0, Math.PI / 4]), 'chest', GOLD);
    add(lathe([[0.14, 0.82], [0.138, 0.9], [0.148, 0.97], [0.158, 1.02]], [0, 0, 0], 10, [0, 0, 0], [1.05, 1, 0.82]), 'spine', MAIL);
    add(lathe([[0.2, 0.6], [0.186, 0.66], [0.16, 0.75], [0.156, 0.84]], [0, 0, 0], 12, [0, 0, 0], [1.05, 1, 0.85]), 'hips', MAIL);
    add(plank([0, 0.84, 0.15], [0, 0.56, 0.19], 0.15, 0.014), 'hips', RED);
    add(place(torus(0.152, 0.022, [0, 0, 0], [Math.PI / 2, 0, 0], 4, 14), [0, 0.85, 0], [0, 0, 0], [1.05, 1, 0.86]), 'hips', LEATHER);
    add(box([0.055, 0.05, 0.02], [0, 0.85, 0.148]), 'hips', GOLD);

    // Pauldrons in two lames, and vambraces.
    for (const s of [1, -1]) {
      const L = s > 0 ? 'L' : 'R';
      add(sphere(0.1, [s * 0.195, 1.225, 0], [1.2, 0.72, 1.12], [0, 0, -s * 0.25], 10, 7), `arm${L}`, STEEL);
      add(sphere(0.088, [s * 0.215, 1.16, 0], [1.1, 0.6, 1.05], [0, 0, -s * 0.3], 10, 6), `arm${L}`, STEEL_DARK);
      add(limb([s * 0.2, 0.93, 0], [s * 0.21, 0.8, 0], 0.056, 0.06, 8), `fore${L}`, STEEL);
    }

    // Cloak: the lower panel swings on trail2 and overlaps the upper one; a darker hem.
    add(cloak(0, 0.45, 3, 0), 'trail', RED);
    add(cloak(0.4, 0.94, 4, 0.006), 'trail2', RED);
    add(cloak(0.94, 1, 1, 0.006), 'trail2', RED_DARK);

    // Round shield on the back: a domed wooden face, iron rim and cross bands, a boss.
    add(lathe([[0.001, 0], [0.18, 0], [0.19, 0.012], [0.186, 0.028], [0.12, 0.04], [0.001, 0.046]], SHIELD_AT, 14, [-Math.PI / 2 + SHIELD_TILT, 0, 0]), 'chest', SHIELD);
    add(torus(0.19, 0.016, along(0.016), [SHIELD_TILT, 0, 0], 5, 20), 'chest', STEEL_DARK);
    add(box([0.034, 0.34, 0.012], along(0.04), [SHIELD_TILT, 0, 0]), 'chest', STEEL_DARK);
    add(box([0.34, 0.034, 0.012], along(0.04), [SHIELD_TILT, 0, 0]), 'chest', STEEL_DARK);
    add(sphere(0.05, along(0.042), [1, 1, 0.6], [SHIELD_TILT, 0, 0]), 'chest', { ...STEEL, color: 0xb9a57a });
    add(plank([0.16, 1.24, 0.1], [-0.12, 0.93, -0.19], 0.035, 0.012), 'chest', LEATHER); // strap
  },
  // The cloak stirs at the shoulders (the shield rides over it) and streams back below.
  pose(b, { w, run, t, phase }) {
    b.trail.rotation.x += 0.08 * w + Math.sin(t * 1.3) * 0.02;
    b.trail2.rotation.x += (0.2 + 0.35 * run) * w + Math.sin(t * 1.3 - 0.9) * 0.05 + Math.sin(phase * 2 - 1) * 0.06 * w;
  },
};

// ---- 夜行者 ----

const HOOD = { color: 0x2b2f36, tile: 'cloth', rough: 0.95 };
const SCARF = { color: 0x2f6b66, tile: 'cloth', mottle: 0.2 };
const DARK_LEATHER = { color: 0x3a3036, tile: 'leather' };
const DARKER = { color: 0x282226, tile: 'leather' };
const STRAP = { color: 0x5a4030, tile: 'leather' };

const nightstalker = {
  bones: () => ({
    trail: ['chest', 0.04, 1.23, -0.09],
    trail2: ['trail', 0.075, 1.03, -0.165],
  }),
  hair: 0x1a1512,
  noNose: true, // under the scarf
  limbs: { sleeve: DARK_LEATHER, cuff: STRAP, hand: { color: 0x231d20, tile: 'leather' }, trousers: { color: 0x2a2629, tile: 'cloth' }, knee: { color: 0x2a2629, tile: 'cloth' }, boot: { color: 0x1e1714, tile: 'leather' }, bootCuff: STRAP },
  dress(add) {
    // Hood: crown, sides and back open at the face, a peak hanging behind, locks of hair in front.
    const [crown, sides] = capAndSides(0.222, [0, 1.462, -0.005], 1.0, 2.3, 0.82, [1, 1.02, 1.04]);
    add(crown, 'head', HOOD);
    add(sides, 'head', HOOD);
    add(horn([[0, 1.52, -0.17], [0, 1.42, -0.25], [0, 1.3, -0.24], [0, 1.2, -0.19]], 0.075, 7, 8), 'head', HOOD);
    bangs(add, nightstalker.hair, 1.575, 0.19);

    // Scarf: over the mouth and nose, wrapped at the neck, a knot, tails behind (trail bones).
    add(lathe(profile([[1.435, 0.2], [1.39, 0.205], [1.33, 0.19], [1.29, 0.16]]), [0, 0, 0.02], 12, [0, 0, 0], [1, 1, 0.97], [-1.9, 3.8]), 'head', SCARF);
    add(torus(0.108, 0.045, [0, 1.245, 0.005], [Math.PI / 2 + 0.12, 0, 0.05], 6, 12), 'chest', SCARF);
    add(sphere(0.045, [0.06, 1.215, -0.1]), 'chest', SCARF);
    add(plank([0.04, 1.235, -0.09], [0.075, 1.03, -0.165], 0.075, 0.02), 'trail', SCARF);
    add(plank([0.075, 1.03, -0.165], [0.095, 0.86, -0.2], 0.07, 0.02), 'trail2', SCARF);

    // Dark leather jerkin, a hood-cloth capelet, a bandolier with a pouch, a belt with two pouches.
    add(lathe([[0.135, 0.99], [0.158, 1.05], [0.166, 1.13], [0.158, 1.2], [0.12, 1.255], [0.06, 1.28]], [0, 0, 0], 12, [0, 0, 0], [1, 1, 0.8]), 'chest', DARK_LEATHER);
    add(lathe(profile([[1.3, 0.075], [1.27, 0.15], [1.2, 0.2], [1.13, 0.208]]), [0, 0, 0], 12, [0, 0, 0], [1, 1, 0.82]), 'chest', HOOD);
    add(lathe([[0.135, 0.82], [0.132, 0.9], [0.138, 0.97], [0.145, 1.02]], [0, 0, 0], 10, [0, 0, 0], [1, 1, 0.8]), 'spine', DARK_LEATHER);
    add(lathe([[0.185, 0.6], [0.172, 0.66], [0.152, 0.75], [0.15, 0.84]], [0, 0, 0], 10, [0, 0, 0], [1, 1, 0.85]), 'hips', DARKER);
    add(plank([-0.12, 0.99, 0.12], [0.1, 1.2, 0.125], 0.04, 0.012), 'chest', STRAP);
    add(box([0.05, 0.045, 0.025], [-0.02, 1.08, 0.14], [0, 0, 0.75]), 'chest', DARKER);
    add(place(torus(0.146, 0.02, [0, 0, 0], [Math.PI / 2, 0, 0], 4, 14), [0, 0.85, 0], [0, 0, 0], [1, 1, 0.84]), 'hips', STRAP);
    for (const x of [0.1, -0.12]) add(sphere(0.038, [x, 0.79, 0.115], [1, 1.1, 0.7]), 'hips', STRAP);

    // Bracers wrapped over the sleeves.
    for (const s of [1, -1]) add(limb([s * 0.2, 0.92, 0], [s * 0.208, 0.8, 0], 0.054, 0.056, 7), `fore${s > 0 ? 'L' : 'R'}`, STRAP);
  },
  // Scarf tails stream behind when moving and stir when standing.
  pose(b, { w, run, t }) {
    b.trail.rotation.x += (0.5 + 0.7 * run) * w + Math.sin(t * 9) * 0.12 * w + Math.sin(t * 1.3) * 0.05;
    b.trail2.rotation.x += 0.3 * w + Math.sin(t * 9 - 1) * 0.2 * w;
  },
};

// ---- 薪火术士 ----

const ROBE = { color: 0x333a66, tile: 'cloth', rough: 0.88 };
const ROBE_DARK = { color: 0x252a4a, tile: 'cloth', rough: 0.9 };
const STOLE = { color: 0xa9804c, tile: 'cloth', rough: 0.85 };
const FOLLOW = 0.75; // how far the lower robe follows the shins

// The robe from the waist to the ankles, [[y, radius], …] top down.
const ROBE_ROWS = [[0.86, 0.152], [0.78, 0.17], [0.65, 0.19], [0.5, 0.206], [0.35, 0.222], [0.19, 0.238]];

const flamecaller = {
  bones: (D) => ({
    ...tabardBones(D), apron2: ['apron', 0, D.knee[1], 0], tail2: ['tail', 0, D.knee[1], 0],
    skirtL: ['legL', D.knee[0], D.knee[1], 0], skirtR: ['legR', -D.knee[0], D.knee[1], 0],
  }),
  hair: 0x4a2c1c,
  limbs: { sleeve: ROBE, cuff: GOLD, hand: SKIN, trousers: ROBE_DARK, knee: ROBE_DARK, boot: BOOT, bootCuff: LEATHER },
  dress(add, j) {
    // Wide-brimmed hood: crown and sides open at the face, a brim drooping at the edge, a soft peak.
    const [crown, sides] = capAndSides(0.225, [0, 1.47, -0.01], 1.05, 2.1, 0.8, [1, 1.02, 1.04]);
    add(crown, 'head', ROBE);
    add(sides, 'head', ROBE);
    add(lathe(profile([[1.6, 0.2], [1.598, 0.27], [1.585, 0.33], [1.555, 0.37], [1.548, 0.372]]), [0, 0, 0.005], 18), 'head', ROBE_DARK);
    add(horn([[0, 1.66, -0.02], [0, 1.78, -0.06], [0, 1.83, -0.15], [0, 1.8, -0.24]], 0.11, 8, 8), 'head', ROBE);
    add(place(torus(0.2, 0.01, [0, 0, 0], [Math.PI / 2, 0, 0], 4, 18), [0, 1.603, 0.005]), 'head', EMBER);
    bangs(add, flamecaller.hair, 1.585, 0.18);

    // Robed torso, a stole down the front with ember tips, a sash with an ember in its knot.
    add(lathe([[0.138, 0.99], [0.158, 1.05], [0.166, 1.13], [0.158, 1.2], [0.12, 1.255], [0.06, 1.285]], [0, 0, 0], 12, [0, 0, 0], [1, 1, 0.8]), 'chest', ROBE);
    add(lathe([[0.14, 0.82], [0.136, 0.9], [0.14, 0.97], [0.146, 1.02]], [0, 0, 0], 10, [0, 0, 0], [1, 1, 0.82]), 'spine', ROBE);
    for (const s of [1, -1]) {
      add(plank([s * 0.07, 1.26, 0.07], [s * 0.06, 0.99, 0.13], 0.06, 0.014), 'chest', STOLE);
      add(plank([s * 0.06, 0.98, 0.14], [s * 0.065, 0.62, 0.195], 0.06, 0.014), 'apron', STOLE);
      add(box([0.062, 0.02, 0.016], [s * 0.065, 0.615, 0.196]), 'apron', EMBER);
    }
    add(place(torus(0.15, 0.024, [0, 0, 0], [Math.PI / 2, 0, 0], 4, 16), [0, 0.87, 0], [0, 0, 0], [1, 1, 0.86]), 'hips', STOLE);
    add(sphere(0.028, [0, 0.87, 0.142], [1, 1.3, 0.6]), 'hips', EMBER);

    // The robe hangs in rings about the hips' and the knees' lines, like the pyromancer's: side panels
    // on the thighs and the skirt bones, tabards front and back on their own pair of bones.
    for (const [L, half] of [['L', [0, Math.PI]], ['R', [Math.PI, Math.PI * 2]]]) {
      add(shell(ROBE_ROWS, half, [0.86, 0.42]), `leg${L}`, ROBE);
      add(shell(ROBE_ROWS, half, [0.47, 0.2], { grow: 0.006, vSeg: 2 }), `skirt${L}`, ROBE);
      add(shell(ROBE_ROWS, half, [0.225, 0.2], { grow: 0.009, vSeg: 1 }), `skirt${L}`, EMBER);
    }
    for (const [upper, lower, c] of [['apron', 'apron2', 0], ['tail', 'tail2', Math.PI]]) {
      add(shell(ROBE_ROWS, [c - 0.45, c + 0.45], [0.87, 0.42], { grow: 0.012, uSeg: 4 }), upper, ROBE_DARK);
      add(shell(ROBE_ROWS, [c - 0.47, c + 0.47], [0.47, 0.18], { grow: 0.02, uSeg: 4 }), lower, ROBE_DARK);
      add(shell(ROBE_ROWS, [c - 0.47, c + 0.47], [0.205, 0.178], { grow: 0.024, uSeg: 4, vSeg: 1 }), lower, EMBER);
    }

    // Bell sleeves flaring from the elbows, gold-cuffed; the cuff limb beneath is hidden.
    for (const s of [1, -1]) {
      const L = s > 0 ? 'L' : 'R', e = j.elbow(s), w = [s * 0.21, 0.765, 0];
      const centre = (v) => e.map((a, i) => lerp(a, w[i], lerp(-0.03, 1.02, v)));
      const bell = (v) => lerp(0.056, 0.095, v ** 1.6);
      add(sheet((u, v) => {
        const c = centre(v), r = bell(v), phi = u * Math.PI * 2;
        return [c[0] + r * Math.sin(phi), c[1], c[2] + r * Math.cos(phi)];
      }, 12, 3), `fore${L}`, ROBE);
      add(torus(bell(1), 0.01, centre(1), [Math.PI / 2, 0, 0], 4, 16), `fore${L}`, GOLD);
      add(sphere(0.078, [s * 0.18, 1.19, 0], [1.1, 0.75, 1.1], [0, 0, -s * 0.3], 10, 7), `arm${L}`, STOLE);
    }
  },
  // The robe follows the legs: the upper tabards as robe.js hangs them, the lower tabards the shin swung
  // furthest their way, the lower side panels their own shin, scaled by FOLLOW so the hem lags.
  pose(b) {
    hangTabards(b);
    const thighL = b.legL.rotation.x, thighR = b.legR.rotation.x;
    const shinL = FOLLOW * (thighL + b.shinL.rotation.x), shinR = FOLLOW * (thighR + b.shinR.rotation.x);
    b.apron2.rotation.x = Math.min(shinL, shinR) - b.apron.rotation.x;
    b.tail2.rotation.x = Math.max(shinL, shinR) - b.tail.rotation.x;
    b.skirtL.rotation.x = shinL - thighL;
    b.skirtR.rotation.x = shinR - thighR;
  },
};

export const OUTFITS = { emberguard, nightstalker, flamecaller };
