// Bone templates for rigid skinning. The bind pose has identity rotations, so a bone is just
// a pivot in model space: local position = pivot − parent pivot, inverse = translate(−pivot).
// A template is built once per kind; every instance clones the bones and shares the inverses.
//
//   const rig = rigTemplate({ hips: [null, 0, 0.8, 0], spine: ['hips', 0, 1.0, 0] });
//   const { root, bones } = instantiateRig(rig);   // bones.spine.rotation.x = 0.2
import * as THREE from 'three';

// spec: { name: [parentName | null, x, y, z] } — pivots in model space.
export function rigTemplate(spec) {
  const made = {};
  let root = null;
  for (const [name, [parent, x, y, z]] of Object.entries(spec)) {
    const bone = new THREE.Bone();
    bone.name = name;
    made[name] = bone;
    if (parent === null) {
      if (root) throw new Error(`rigTemplate: two root bones (${root.name}, ${name})`);
      root = bone;
      bone.position.set(x, y, z);
    } else {
      const [, px, py, pz] = spec[parent];
      made[parent].add(bone);
      bone.position.set(x - px, y - py, z - pz);
    }
  }
  const order = [];
  root.traverse((b) => order.push(b));
  const index = Object.fromEntries(order.map((b, i) => [b.name, i]));
  const inverses = order.map((b) => {
    const [, x, y, z] = spec[b.name];
    return new THREE.Matrix4().makeTranslation(-x, -y, -z);
  });
  return { root, index, inverses, spec };
}

export function instantiateRig(rig) {
  const root = rig.root.clone(true);
  const list = [];
  root.traverse((b) => list.push(b));
  const bones = Object.fromEntries(list.map((b) => [b.name, b]));
  const rest = list.map((b) => b.position.clone());
  return { root, list, bones, rest };
}

// Model-space pivot of a bone (for authoring parts and sockets against the bind pose).
export function pivot(rig, name) {
  const [, x, y, z] = rig.spec[name];
  return [x, y, z];
}

// A scratch copy of the rig in a pose ({ bone: [x, y, z] } rotations from rest), for authoring parts
// where they sit in that pose, e.g. a shield on a guarding forearm:
//   point(bone, p)       posed model-space position of bind-pose point p carried by bone
//   bind(geometry, bone) moves geometry authored in the pose back into the bind pose of bone
export function posedFrame(rig, pose) {
  const root = rig.root.clone(true);
  const bones = {};
  root.traverse((b) => (bones[b.name] = b));
  for (const [name, [x, y, z]] of Object.entries(pose)) bones[name].rotation.set(x, y, z);
  root.updateMatrixWorld(true);
  const bindMatrix = (bone) => new THREE.Matrix4().makeTranslation(...pivot(rig, bone));
  return {
    point: (bone, p) => new THREE.Vector3(...p).applyMatrix4(bindMatrix(bone).invert()).applyMatrix4(bones[bone].matrixWorld).toArray(),
    bind: (geometry, bone) => geometry.applyMatrix4(bindMatrix(bone).multiply(bones[bone].matrixWorld.clone().invert())),
  };
}
