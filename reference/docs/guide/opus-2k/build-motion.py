"""Rebuild the short CMU basketball clips with Python 3, NumPy and SciPy.

    python build-motion.py path/to/bvh-cache path/to/court-mocap.js

Missing captures are downloaded from the pinned BVH conversion. The data used in
this project was obtained from mocap.cs.cmu.edu. The database was created with
funding from NSF EIA-0196217. Bruce Hahne's BVH conversion adds no restrictions.
See READMEFIRST.txt in the pinned archive for the original usage statements.
"""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re
import textwrap
from urllib.request import urlopen

import numpy as np
from scipy.spatial.transform import Rotation

REV = '09a07f54f3bbb58797325f009282d0b2048a2871'
SOURCE = f'https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/{REV}/data/006/'
HASHES = {
    '06_02': 'eee115a4d646fe07caa23807d5d42d59d0a9d018f989c67bdc1a294cf0d04812',
    '06_08': 'ab4fc21dcac6ba4f313e116248d901a7f61cfe09892b865a0d365eeaeabc4f0d',
    '06_13': '84da9e6e6f3094984b65214a8c5aa5143402365779a09401fcb6d8aae93fa33d',
    '06_15': 'b0132f43db552d83bbe1eccc2aa2a19fba4f5b473c6e4630e1f2226173c1f31c',
}

# Zero-based source frames. The extra T-pose at frame zero is calibration only.
# Contact times refer to visible hand gestures. The performer wore no ball markers.
CLIPS = {
    'dribbleForward': ('06_02', 377, 500, True, {'hand': 'right', 'floorPhases': [0.6]}),
    'sideStep': ('06_08', 233, 316, True, {'hand': 'right', 'floorPhases': [0.65]}),
    'cross': ('06_13', 395, 591, False, {'hands': ['right', 'left', 'right'],
                                        'handPhases': [0, 0.47, 1], 'floorPhases': [0.22, 0.71]}),
    'shoot': ('06_15', 195, 385, False, {'releasePhase': 0.73}),
}


def capture(cache, take):
    path = cache / (take + '.bvh')
    if not path.exists():
        cache.mkdir(exist_ok=True, parents=True)
        with urlopen(SOURCE + path.name, timeout=90) as response:
            path.write_bytes(response.read())
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != HASHES[take]:
        raise ValueError(f'Unexpected BVH bytes for {take}')
    return data.decode('ascii')


def unit(points):
    return points / np.linalg.norm(points, axis=1, keepdims=True).clip(min=1e-10)


def read_capture(text):
    hierarchy, motion = text.split('MOTION', 1)
    dt = float(re.search(r'Frame Time:\s*(\S+)', motion).group(1))
    frames = np.loadtxt(motion.splitlines()[3:])
    bones, stack, cursor = {}, [], 0
    for line in hierarchy.splitlines():
        token = line.split()
        if not token:
            continue
        if token[0] in ('ROOT', 'JOINT', 'End'):
            name = stack[-1] + 'End' if token[0] == 'End' else token[1]
            bones[name] = {'parent': stack[-1] if stack else None, 'channels': []}
        elif token[0] == '{':
            stack.append(name)
        elif token[0] == '}':
            stack.pop()
        elif token[0] == 'OFFSET':
            bones[name]['offset'] = np.array(token[1:], float)
        elif token[0] == 'CHANNELS':
            bones[name].update(first=cursor, channels=token[2:])
            cursor += int(token[1])
    assert cursor == frames.shape[1]

    pos, orientation = {}, {}
    for name, bone in bones.items():
        parent = bone['parent']
        channels = bone['channels']
        first = bone.get('first', 0)
        data = frames[:, first:first + len(channels)]
        start = 3 if parent is None else 0
        rotation = np.eye(3)
        if channels:
            assert channels[start:] == ['Zrotation', 'Yrotation', 'Xrotation']
            rotation = Rotation.from_euler('ZYX', data[:, start:], degrees=True).as_matrix()
        if parent is None:
            pos[name] = bone['offset'] + data[:, :3]
            orientation[name] = rotation
        else:
            pos[name] = pos[parent] + orientation[parent] @ bone['offset']
            orientation[name] = orientation[parent] @ rotation
    return dt, pos, orientation


def local_pose(pos, rotation, cropped_frames):
    toes = ['LeftToeBase', 'RightToeBase', 'LeftToeBaseEnd', 'RightToeBaseEnd']
    rest_floor = min(pos[j][0, 1] for j in toes)
    scale = 1.94 / (pos['HeadEnd'][0, 1] - rest_floor)
    # The shoe toe markers are slightly above the hardwood; use a robust contact level.
    floor = min(np.percentile(pos[j][cropped_frames, 1], 2) for j in toes)
    pelvis = (pos['LeftUpLeg'] + pos['RightUpLeg']) * 0.5
    origin = pelvis.copy()
    origin[:, 1] = floor
    lateral = pos['LeftUpLeg'] - pos['RightUpLeg']
    shoulders = pos['LeftArm'] - pos['RightArm']
    lateral[:, 1] = shoulders[:, 1] = 0
    right_to_left = unit(unit(lateral) + unit(shoulders))
    forward = np.cross(right_to_left, [0, 1, 0])

    def local(values):
        return np.column_stack((np.sum(values * right_to_left, axis=1), values[:, 1],
                                np.sum(values * forward, axis=1)))

    targets = {'pelvis': pelvis, 'chest': pos['Spine1'], 'neck': pos['Neck1'],
               'head': pos['Head'], 'headTop': pos['HeadEnd']}
    joints = {'Shoulder': 'Arm', 'Elbow': 'ForeArm', 'Wrist': 'Hand', 'Hand': 'HandIndex1End',
              'Hip': 'UpLeg', 'Knee': 'Leg', 'Ankle': 'Foot', 'Toe': 'ToeBaseEnd'}
    for side in ('Left', 'Right'):
        for target, joint in joints.items():
            targets[side.lower() + target] = pos[side + joint]
    values = {key: local((value - origin) * scale) for key, value in targets.items()}
    # Frame zero is the converter's +Z-facing T-pose. Recover each bone's neutral forward axis.
    for key, joint in [('headForward', 'Head'), ('chestForward', 'Spine1')]:
        axis = rotation[joint][0].T @ np.array([0, 0, 1])
        values[key] = local(rotation[joint] @ axis)
    return values


def bake(cache):
    strings, meta = [], {}
    for name, (take, a, b, loop, timing) in CLIPS.items():
        dt, pos, orientation = read_capture(capture(cache, take))
        values = local_pose(pos, orientation, slice(a, b + 1))
        keys = list(values)
        raw = np.stack([values[k] for k in keys], axis=1)
        # Sample around 20 Hz. The final sample closes the loop without a step or pop.
        times = np.linspace(a, b, round((b - a) * dt * 20) + 1)
        lower = times.astype(int)
        frac = (times - lower)[:, None, None]
        points = raw[lower] * (1 - frac) + raw[lower + 1] * frac
        if loop:
            count = min(5, len(points) - 1)
            blend = np.linspace(0, 1, count)
            blend = (blend * blend * (3 - 2 * blend))[:, None, None]
            points[-count:] += blend * (points[0] - points[-1])
        packed = np.round(points * 1000)
        assert np.isfinite(packed).all() and np.abs(packed).max() < 32767
        encoded = base64.b64encode(packed.astype('<i2').tobytes()).decode('ascii')
        chunks = textwrap.wrap(encoded, 112)
        strings.append('  ' + name + ': ' + ' +\n    '.join(repr(chunk) for chunk in chunks))
        meta[name] = {'duration': round((b - a) * dt, 4), 'loop': loop, 'frames': len(points), **timing}
    return keys, meta, ',\n'.join(strings)


RUNTIME = '''
const decoded = new Map();

// Reuse out (and its named [x,y,z] arrays) when sampling multiple players per frame.
// Positions are metres for a 1.94 m player, relative to the pelvis in X/Z and the floor in Y.
// +X is anatomical left, +Z is forward. headForward and chestForward are unit directions.
export function sampleCourtMotion(name, phase, out = {}) {
  const clip = courtMotions[name];
  if (!clip) throw new RangeError(`Unknown court motion ${name}`);
  if (!decoded.has(name)) {
    const bytes = Uint8Array.from(atob(packed[name]), ch => ch.charCodeAt(0));
    const view = new DataView(bytes.buffer);
    const samples = new Int16Array(bytes.length / 2);
    for (let i = 0; i < samples.length; i++) samples[i] = view.getInt16(i * 2, true);
    decoded.set(name, samples);
  }
  const samples = decoded.get(name);
  const t = clip.loop ? phase - Math.floor(phase) : Math.max(0, Math.min(1, phase));
  const f = t * (clip.frames - 1), first = Math.floor(f), mix = f - first;
  const stride = joints.length * 3;
  let a = first * stride, b = Math.min(first + 1, clip.frames - 1) * stride;
  for (const key of joints) {
    const v = out[key] || (out[key] = [0, 0, 0]);
    for (let i = 0; i < 3; i++, a++, b++) v[i] = (samples[a] + (samples[b] - samples[a]) * mix) / 1000;
    if (key.endsWith('Forward')) {
      const len = Math.hypot(...v) || 1;
      for (let i = 0; i < 3; i++) v[i] /= len;
    }
  }
  return out;
}
'''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    keys, meta, packed = bake(args.cache)
    credit = ('// The data used in this project was obtained from mocap.cs.cmu.edu.\n'
              '// The database was created with funding from NSF EIA-0196217.\n'
              '// BVH conversion by Bruce Hahne. CMU permits research and commercial use worldwide.\n'
              f'// Source and usage terms: https://github.com/una-dinosauria/cmu-mocap/blob/{REV}/READMEFIRST.txt\n'
              '// Rebuild with reference/docs/guide/opus-2k/build-motion.py.\n')
    args.output.write_text(credit + 'const joints = ' + json.dumps(keys) + ';\n\n'
                           + 'export const courtMotions = ' + json.dumps(meta, indent=2) + ';\n\n'
                           + 'const packed = {\n' + packed + '\n};\n' + RUNTIME)


if __name__ == '__main__':
    main()
