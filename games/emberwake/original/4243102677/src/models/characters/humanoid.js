// Biped rig and the motion shared by the player, the heroes and humanoid monsters.
// Bind pose: standing, arms hanging, facing +Z; left is +X. Rotation conventions on these bones:
//   rotation.x > 0 swings a hanging limb backward and tilts the torso forward (−x raises an arm forward);
//   rotation.z > 0 swings the left arm outward (right arm outward is −z);
//   rotation.y > 0 turns the torso so the right shoulder comes forward.
import { lerp, smooth, keys } from './anim.js';

// d: { hip, spine, chest, neck, shoulder: [x, y, z?], elbow, wrist, leg: [x, y], knee, ankle } in metres.
// Right-side joints mirror the left ones. extra: more bones { name: [parent, x, y, z] }.
export function bipedSpec(d, extra = {}) {
  const spec = {
    root: [null, 0, 0, 0],
    hips: ['root', 0, d.hip, 0],
    spine: ['hips', 0, d.spine, 0],
    chest: ['spine', 0, d.chest, 0],
    head: ['chest', 0, d.neck, 0],
  };
  for (const [s, side] of [['L', 1], ['R', -1]]) {
    spec[`arm${s}`] = ['chest', d.shoulder[0] * side, d.shoulder[1], d.shoulder[2] ?? 0];
    spec[`fore${s}`] = [`arm${s}`, d.elbow[0] * side, d.elbow[1], d.elbow[2] ?? 0];
    spec[`hand${s}`] = [`fore${s}`, d.wrist[0] * side, d.wrist[1], d.wrist[2] ?? 0];
    spec[`leg${s}`] = ['hips', d.leg[0] * side, d.leg[1], 0];
    spec[`shin${s}`] = [`leg${s}`, d.knee[0] * side, d.knee[1], d.knee[2] ?? 0];
    spec[`foot${s}`] = [`shin${s}`, d.ankle[0] * side, d.ankle[1], 0];
  }
  return { ...spec, ...extra };
}

// Model-space joint points for authoring parts: j.shoulder(side), j.elbow(side), … side = 1 (left) | −1.
export function bipedJoints(d) {
  const at = (p) => (side) => [p[0] * side, p[1], p[2] ?? 0];
  return {
    shoulder: at(d.shoulder), elbow: at(d.elbow), wrist: at(d.wrist),
    leg: at(d.leg), knee: at(d.knee), ankle: at(d.ankle),
  };
}

// Locomotion weights from setMoving's 0..1: w fades the cycle in, run blends walk → run.
export function gaitWeights(move) {
  return { w: smooth(move * 3), run: smooth((move - 0.35) / 0.65) };
}

// Walk → run cycle. p: gait phase, w: 0..1 locomotion weight, run: 0..1, legLength: hip → ankle,
// armL / armR: 0..1 weight of each arm's swing (a carrying arm swings less; actions take arms over).
export function stride(b, p, w, run, legLength, armL = 1, armR = armL) {
  if (w <= 0.001) return;
  const s = Math.sin(p), c = Math.cos(p);
  const amp = lerp(0.42, 0.72, run) * w;
  const knee = lerp(0.75, 1.45, run) * w;
  b.legL.rotation.x += -s * amp;
  b.legR.rotation.x += s * amp;
  b.shinL.rotation.x += knee * Math.max(0, c) ** 1.4 + 0.1 * w;
  b.shinR.rotation.x += knee * Math.max(0, -c) ** 1.4 + 0.1 * w;
  b.footL.rotation.x -= (b.legL.rotation.x + b.shinL.rotation.x) * 0.75;
  b.footR.rotation.x -= (b.legR.rotation.x + b.shinR.rotation.x) * 0.75;
  // Planted foot: drop the hips as the legs spread, plus a small bounce.
  b.hips.position.y += -legLength * (1 - Math.cos(amp * s)) * 0.8 + (Math.abs(c) - 0.5) * lerp(0.02, 0.05, run) * w;
  b.hips.rotation.y += -s * 0.12 * w;
  b.chest.rotation.y += s * 0.22 * w;
  b.spine.rotation.x += lerp(0.05, 0.24, run) * w;
  b.head.rotation.x -= lerp(0.03, 0.16, run) * w;
  const arm = lerp(0.42, 0.95, run), bend = lerp(0.2, 1.1, run);
  const kL = w * armL, kR = w * armR;
  b.armL.rotation.x += s * arm * kL;
  b.armR.rotation.x += -s * arm * kR;
  b.foreL.rotation.x -= (bend + Math.max(0, -s) * 0.3) * kL;
  b.foreR.rotation.x -= (bend + Math.max(0, s) * 0.3) * kR;
  b.armL.rotation.z += 0.05 * run * kL;
  b.armR.rotation.z -= 0.05 * run * kR;
}

// Standing idle: breathing chest, drifting head, arms slightly off the body.
export function breathe(b, t, k = 1) {
  const br = Math.sin(t * 1.9);
  b.chest.rotation.x += br * 0.025 * k;
  b.head.rotation.x += Math.sin(t * 1.9 - 0.7) * 0.02 * k;
  b.head.rotation.y += Math.sin(t * 0.43) * 0.12 * k;
  b.armL.rotation.z += (0.07 + br * 0.015) * k;
  b.armR.rotation.z -= (0.07 + br * 0.015) * k;
  b.foreL.rotation.x -= 0.12 * k;
  b.foreR.rotation.x -= 0.12 * k;
}

// Moves a bone's rotation toward an absolute pose by k (0..1): how actions take over from the base pose.
export function toward(bone, x, y, z, k) {
  const r = bone.rotation;
  r.set(r.x + (x - r.x) * k, r.y + (y - r.y) * k, r.z + (z - r.z) * k);
}

// Hit recoil (k = 0..1): torso snaps back, arms fly out a little.
export function recoil(b, k) {
  if (k <= 0) return;
  b.spine.rotation.x -= 0.28 * k;
  b.head.rotation.x -= 0.22 * k;
  b.hips.position.z -= 0.05 * k;
  b.armL.rotation.z += 0.25 * k;
  b.armR.rotation.z -= 0.25 * k;
  b.armL.rotation.x -= 0.2 * k;
  b.armR.rotation.x -= 0.2 * k;
}

// How much shorter (hip to ankle) a leg is with the thigh swung forward by a and the shin leaning back
// from vertical by c (radians), measured on the rig's rest offsets.
function shortening(b, shin, foot, a, c) {
  return -b[shin].position.y * (1 - Math.cos(a)) - b[foot].position.y * (1 - Math.cos(c));
}

// Crouch (k = 0..1): hips sink by drop, knees forward, torso leans in. Used by spawn, gather, build.
// Each leg folds in its own proportions [thigh swing, shin lean] just far enough to shorten by the
// sink, soles flat, so the feet stay planted.
const CROUCH_LEGS = [['legL', 'shinL', 'footL', 1.0, 0.75], ['legR', 'shinR', 'footR', 0.75, 0.7]];
export function crouch(b, k, drop) {
  if (k <= 0) return;
  const sink = drop * k;
  b.hips.position.y -= sink;
  for (const [leg, shin, foot, swing, lean] of CROUCH_LEGS) {
    // Newton on the fold u from the small-angle estimate.
    const thigh = -b[shin].position.y, calf = -b[foot].position.y;
    let u = Math.sqrt((2 * sink) / (thigh * swing ** 2 + calf * lean ** 2));
    for (let i = 0; i < 3; i++) {
      const slope = thigh * swing * Math.sin(swing * u) + calf * lean * Math.sin(lean * u);
      u -= (shortening(b, shin, foot, swing * u, lean * u) - sink) / slope;
    }
    b[leg].rotation.x -= swing * u;
    b[shin].rotation.x += (swing + lean) * u;
    b[foot].rotation.x -= lean * u;
  }
  b.spine.rotation.x += 0.35 * k;
}

// Death collapse (t = 0..1): the knees buckle into a squat, then the body topples onto its right side.
// Each leg folds by [thigh swing forward, shin lean back from vertical] (radians): the right thigh
// swings a little less and its shin leans a little more, so both legs shorten alike all the way down.
// The hips sink as far as the legs shorten and the soles stay flat, so the feet stay on the ground.
const COLLAPSE_LEGS = [['legL', 'shinL', 'footL', 1.25, 0.85], ['legR', 'shinR', 'footR', 1.15, 0.95]];
const COLLAPSE_PIVOT = 0.2;
export function collapse(b, t) {
  const { kneel, fall } = collapseWeights(t);
  let sink = Infinity;
  for (const [leg, shin, foot, swing, lean] of COLLAPSE_LEGS) {
    const a = swing * kneel, c = lean * kneel;
    b[leg].rotation.x -= a;
    b[shin].rotation.x += a + c;
    b[foot].rotation.x -= c;
    sink = Math.min(sink, shortening(b, shin, foot, a, c));
  }
  b.hips.position.y -= sink;
  b.spine.rotation.x += 0.45 * kneel - 0.25 * fall;
  b.head.rotation.x += 0.35 * kneel;
  // The upper (left) arm drapes forward onto the ground instead of pointing at the sky.
  b.armL.rotation.x -= 0.5 * kneel + 0.6 * fall;
  b.armR.rotation.x -= 0.4 * kneel;
  b.armL.rotation.z -= 0.2 * fall;
  // Topple over the right knee: the pivot lies on the ground COLLAPSE_PIVOT m out to the right, so the body
  // comes to rest on its side instead of turning about the feet into the ground.
  const roll = 1.42 * fall;
  b.root.rotation.z += roll;
  b.root.position.x -= COLLAPSE_PIVOT * (1 - Math.cos(roll));
  b.root.position.y += COLLAPSE_PIVOT * Math.sin(roll);
}

// The collapse's two phases at t (0..1): kneel, the knees buckling into a squat, and fall, the topple.
export function collapseWeights(t) {
  return { kneel: smooth(t / 0.38), fall: smooth((t - 0.3) / 0.45) };
}

// Forward lunge (k = 0..1): weight onto the front (left) foot. Thrusts, throws, slashes.
export function lunge(b, k) {
  b.hips.position.z += 0.12 * k;
  b.hips.position.y -= 0.05 * k;
  b.legL.rotation.x -= 0.45 * k;
  b.legR.rotation.x += 0.3 * k;
  b.shinL.rotation.x += 0.35 * k;
  b.footL.rotation.x += 0.1 * k; // feet stay flat on the ground
  b.footR.rotation.x -= 0.3 * k;
  b.spine.rotation.x += 0.2 * k;
}

// Keyframed action layer. t = 0..1 progress, k = blend weight. def:
//   set:   { bone: { x|y|z: keys } } drives rotations toward keyframed angles (overrides the base pose by k)
//   add:   { bone: { x|y|z: keys } } adds keyframed offsets on top
//   extra: (b, t, k, model) for anything else
export function act(b, t, k, { set = {}, add = {}, extra }, model) {
  for (const name in set) {
    const r = b[name].rotation, s = set[name];
    toward(b[name], s.x ? keys(t, s.x) : r.x, s.y ? keys(t, s.y) : r.y, s.z ? keys(t, s.z) : r.z, k);
  }
  for (const name in add) {
    const r = b[name].rotation, a = add[name];
    if (a.x) r.x += keys(t, a.x) * k;
    if (a.y) r.y += keys(t, a.y) * k;
    if (a.z) r.z += keys(t, a.z) * k;
  }
  extra?.(b, t, k, model);
}
