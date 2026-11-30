// Bows held in the left hand (player, ranger, bone archer). The limbs ride the hand bone; the string
// is two halves on bowTop / bowBot bones at the tips, which drawString() aims at the drawing hand.
// Bind frame: the limbs run along ±Z from the grip and curve toward +Y (the archer's side, where
// the string is), so they stand upright once the arm points forward.
import * as THREE from 'three';
import { part, tube, limb } from './parts.js';
import { pivot } from './rig.js';
import { keys } from './anim.js';

// grip: model-space centre of the left fist in the bind pose; half: grip → tip; bend: string offset.
export function bowShape(grip, half, bend) {
  const [x, y, z] = grip;
  return { grip, half, bend, nock: [x, y + bend, z], top: [x, y + bend, z + half], bot: [x, y + bend, z - half] };
}

export function bowBones(shape) {
  return { bowTop: ['handL', ...shape.top], bowBot: ['handL', ...shape.bot] };
}

// style: { color, radius, tile, string, ...part spec extras for the limbs }
export function bowParts(shape, { color, radius, tile = 'wood', string = 0xe6dcc4, ...extra }) {
  const { grip: [x, y, z], half, bend } = shape;
  const curve = [
    [x, y + bend * 1.08, z - half], [x, y + bend * 0.4, z - half * 0.62], [x, y - 0.01, z],
    [x, y + bend * 0.4, z + half * 0.62], [x, y + bend * 1.08, z + half],
  ];
  return [
    part(tube(curve, (t) => radius * (0.45 + 0.55 * Math.sin(Math.PI * t)), { radial: 5, segments: 10 }), { bone: 'handL', color, tile, rough: 0.7, ...extra }),
    part(limb(shape.top, shape.nock, 0.007, 0.007, 3), { bone: 'bowTop', color: string }),
    part(limb(shape.bot, shape.nock, 0.007, 0.007, 3), { bone: 'bowBot', color: string }),
  ];
}

// The draw as an act() layer (humanoid.js) for a bow in the left hand: turn side-on, raise the bow,
// draw to the chin, loose. Pair it with drawString(…, drawPull(t)) for the string.
export const BOW_DRAW = {
  set: {
    armL: { x: [[0, -0.3], [0.2, -1.5], [0.8, -1.5], [1, -0.3]], z: [[0, 0.07], [0.2, 0.6], [0.8, 0.6], [1, 0.07]] },
    foreL: { x: [[0, -0.55], [0.2, -0.05], [0.8, -0.05], [1, -0.55]] },
    armR: { x: [[0, 0], [0.35, 0]], y: [[0.1, 0], [0.35, -0.4]], z: [[0, -0.07], [0.35, -1.45], [0.55, -1.45], [0.62, -1.6], [1, -0.07]] },
    foreR: { x: [[0, -0.12], [0.35, -1.9], [0.55, -1.9], [0.62, -1.4], [1, -0.12]] },
  },
  add: { chest: { y: [[0, 0], [0.2, -0.6], [0.8, -0.6], [1, 0]] } },
};

// String pull 0..1 through BOW_DRAW: nock, draw to the chin, hold, snap back on release.
export const drawPull = (t) => keys(t, [[0.12, 0], [0.36, 1], [0.55, 1], [0.58, 0]]);

const _hand = new THREE.Vector3();
const _inv = new THREE.Matrix4();
const _rest = new THREE.Vector3();
const _tip = new THREE.Vector3();
const _to = new THREE.Vector3();
const _from = new THREE.Vector3();

// Pulls the nock toward `hold` (a model-space bind point in the right hand): k = 0 rest … 1 at the hand.
// Call at the end of pose(): it reads the posed bone matrices.
export function drawString(bones, rig, shape, hold, k) {
  if (k <= 0) return;
  bones.root.updateMatrixWorld(true);
  const pr = pivot(rig, 'handR'), pl = pivot(rig, 'handL');
  // The right-hand point in the left hand's local frame (the shared parent transforms cancel out).
  _hand.set(hold[0] - pr[0], hold[1] - pr[1], hold[2] - pr[2]).applyMatrix4(bones.handR.matrixWorld);
  _hand.applyMatrix4(_inv.copy(bones.handL.matrixWorld).invert());
  _rest.set(shape.nock[0] - pl[0], shape.nock[1] - pl[1], shape.nock[2] - pl[2]);
  const target = _rest.lerp(_hand, k);
  for (const name of ['bowTop', 'bowBot']) {
    const bone = bones[name];
    _tip.copy(bone.position);
    _from.set(shape.nock[0] - pl[0], shape.nock[1] - pl[1], shape.nock[2] - pl[2]).sub(_tip);
    _to.copy(target).sub(_tip);
    const stretch = _to.length() / _from.length();
    bone.quaternion.setFromUnitVectors(_from.normalize(), _to.normalize());
    bone.scale.z = stretch; // the string half lies along the bone's local Z
  }
}
