"""Build star-anatomy.js from MakeHuman Community's CC0 hm08 mesh and default rig.

Use Python 3 with NumPy. Check out https://github.com/makehumancommunity/makehuman
at a8bc2d54ff0ac92e78ff71431b1023eda42bf482 and run
python build-anatomy.py <makehuman/data> <game-library/web/opus-2k/star-anatomy.js>.
Only the left arm and leg are exported. The game mirrors them for the right side.
"""
import argparse
import base64
import json
from pathlib import Path

import numpy as np


DOWN = np.array([0., -1., 0.])
MM = 10000  # 0.1 mm position grid
MACROS = {
    'african-male-young': 1/3, 'asian-male-young': 1/3, 'caucasian-male-young': 1/3,
    'universal-male-young-maxmuscle-averageweight': .70,
}


def read_body(data):
    points, triangles = [], []
    group = ''
    for row in (data/'3dobjs/base.obj').read_text().splitlines():
        cells = row.split()
        if row.startswith('v '):
            points.append(list(map(float, cells[1:4])))
        elif row.startswith('g '):
            group = cells[1]
        elif row.startswith('f ') and group == 'body':
            face = [int(s.split('/')[0])-1 for s in cells[1:]]
            for i in range(1, len(face)-1):
                triangles.append((face[0], face[i], face[i+1]))
    p = np.asarray(points)
    for name, factor in MACROS.items():
        delta = np.loadtxt(data/'targets/macrodetails'/f'{name}.target')
        p[delta[:, 0].astype(int)] += factor * delta[:, 1:4]
    return p, np.asarray(triangles)


def align(a, b):
    """Shortest rotation between unit vectors, retaining the hand's natural roll."""
    v = np.cross(a, b)
    skew = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + skew + skew @ skew / (1 + np.dot(a, b))


def normals(points, triangles):
    a, b, c = points[triangles].transpose(1, 0, 2)
    n = np.cross(b-a, c-a)
    out = np.zeros_like(points)
    for indices in triangles.T:
        np.add.at(out, indices, n)
    return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-12)


def clip(vertices, faces, distances):
    """Clip an indexed mesh at a scalar boundary and share the new edge vertices."""
    keep = distances >= 0
    kept_faces = faces[keep[faces].all(axis=1)].tolist()
    crossed = faces[keep[faces].any(axis=1) & ~keep[faces].all(axis=1)]
    points = list(vertices)
    intersections = {}
    for face in crossed:
        poly = []
        for start, end in zip(face, np.roll(face, -1)):
            if keep[start]:
                poly.append(start)
            if keep[start] == keep[end]:
                continue
            edge = tuple(sorted([start, end]))
            if edge not in intersections:
                t = distances[start] / (distances[start] - distances[end])
                intersections[edge] = len(points)
                points.append(vertices[start] + t * (vertices[end] - vertices[start]))
            poly.append(intersections[edge])
        for i in range(1, len(poly)-1):
            kept_faces.append([poly[0], poly[i], poly[i+1]])
    ids, new_indices = np.unique(np.ravel(kept_faces), return_inverse=True)
    return np.asarray(points)[ids], new_indices.reshape(-1, 3)


def seal_rims(vertices, faces, arm):
    """Cover the shoulder socket with a rounded patch; the leg seams sit under clothing."""
    boundary = {}
    for face in faces:
        for a, b in zip(face, np.roll(face, -1)):
            edge = tuple(sorted([a, b]))
            if edge in boundary:
                del boundary[edge]
            else:
                boundary[edge] = (b, a)
    following = dict(boundary.values())
    points, tris = list(vertices), list(faces)
    while following:
        first = next(iter(following))
        ring = [first]
        index = following.pop(first)
        while index != first:
            ring.append(index)
            index = following.pop(index)
        outer = vertices[ring]
        center = outer.mean(axis=0)
        previous = ring
        if arm:
            # The new pole faces the torso, where the source shoulder meets the jersey.
            offset = np.array([-.037, .019, 0.])
            for angle in (.48, .96):
                inner = center + (outer - center)*np.cos(angle)
                inner[:, :3] += offset*np.sin(angle)
                ids = np.arange(len(points), len(points) + len(inner))
                points.extend(inner)
                for i in range(len(ids)):
                    j = (i+1) % len(ids)
                    tris.extend([[previous[i], previous[j], ids[j]], [previous[i], ids[j], ids[i]]])
                previous = ids
            center[:3] += offset
        pole = len(points)
        points.append(center)
        for i, a in enumerate(previous):
            tris.append([a, previous[(i+1) % len(previous)], pole])
    return np.asarray(points), np.asarray(tris)


def make_limb(data, points, triangles, kind):
    rig = json.loads((data/'rigs/default.mhskel').read_text())
    source_weights = json.loads((data/'rigs/default_weights.mhw').read_text())['weights']
    arm = kind == 'arm'
    bones = ['upperarm01', 'lowerarm01', 'wrist', 'finger3-1'] if arm else [
        'upperleg01', 'lowerleg01', 'foot', 'toe3-1']
    joints = [points[rig['joints'][rig['bones'][b+'.L']['head']]].mean(axis=0) for b in bones]
    target = np.array([0, .303, .568]) if arm else np.array([0, .479, .915])
    weights = np.zeros((len(points), 4))
    for bone, entries in source_weights.items():
        if not bone.endswith('.L'):
            continue
        name = bone.split('.')[0]
        if name.startswith('upperarm' if arm else 'upperleg'):
            slot = 1
        elif name.startswith('lowerarm' if arm else 'lowerleg'):
            slot = 2
        elif (arm and name.startswith(('finger', 'metacarpal', 'wrist'))) or (
                not arm and name.startswith(('foot', 'toe'))):
            slot = 3
        else:
            continue
        rows = np.asarray(entries)
        weights[rows[:, 0].astype(int), slot] += rows[:, 1]
    influence = weights.sum(axis=1)
    weights[:, 0] = np.maximum(1 - influence, 0)
    weights /= weights.sum(axis=1, keepdims=True)
    rotation = np.eye(3)
    placed = np.zeros_like(points)
    for i, origin in enumerate(joints[:3]):
        direction = joints[i+1] - origin
        length = np.linalg.norm(direction)
        # The wrist follows the middle metacarpal. Keep the foot in its original plane.
        if arm or i != 2:
            rotation = align(rotation @ (direction/length), DOWN) @ rotation
        local = (points - origin) @ rotation.T
        local *= [0.108, (target[i+1]-target[i]) / length if i < 2 else 0.106, 0.108]
        if arm and i == 2:
            local *= [.91, .86, .91]
        local[:, 1] -= target[i]
        share = weights[:, i+1]
        if i == 0:
            share = share + weights[:, 0]
        placed += local * share[:, None]
    # Cut the same mesh and blend its attributes at each new edge, avoiding stair-stepped caps.
    v, ix = clip(np.column_stack((placed, weights)), triangles, influence - (.08 if arm else .45))
    if arm:
        v, ix = clip(v, ix, np.maximum(v[:, 0] + .062, -.13 - v[:, 1]))
        v, ix = clip(v, ix, .043 - v[:, 1] - .55*v[:, 0])
    else:
        v, ix = clip(v, ix, -.13 - v[:, 1])
        v, ix = clip(v, ix, v[:, 1] + .925)
        v, ix = clip(v, ix, .068 - v[:, 2] + np.maximum(v[:, 1]+.85, 0))
    v, ix = seal_rims(v, ix, arm)
    # Clipping can create two almost coincident points on adjacent edges. Weld
    # the position grid before computing shared normals and final vertex weights.
    coords, unique, remap = np.unique(
        np.rint(v[:, :3]*MM).astype('<i2'), axis=0, return_index=True, return_inverse=True)
    ix = remap[ix]
    ix = ix[(ix[:, 0] != ix[:, 1]) & (ix[:, 0] != ix[:, 2]) & (ix[:, 2] != ix[:, 1])]
    w = np.rint(v[unique, 3:]*255).astype(int)
    w[np.arange(len(w)), w.argmax(axis=1)] += 255 - w.sum(axis=1)
    assert np.all((w >= 0) & (w <= 255)) and len(coords) < 65536
    return {
        'position': coords,
        'normal': np.rint(normals(coords.astype(float), ix)*127).astype('i1'),
        'index': ix.astype('<u2'), 'weights': w.astype('u1')
    }


def encode(array):
    return base64.b64encode(array.tobytes()).decode('ascii')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('data', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    p, triangles = read_body(args.data)
    lines = [
        '// Generated from MakeHuman Community hm08 (CC0). See build-anatomy.py.',
        '// Coordinates use 0.1 mm units; multiply signed normal components by 1/127.',
        'function data(type, encoded) {',
        '  return new type(Uint8Array.from(atob(encoded), c => c.charCodeAt(0)).buffer);',
        '}', '', 'export const anatomy = {',
    ]
    types = {'position': 'Int16Array', 'normal': 'Int8Array', 'index': 'Uint16Array', 'weights': 'Uint8Array'}
    for kind in ('arm', 'leg'):
        limb = make_limb(args.data, p, triangles, kind)
        print(kind, len(limb['position']), 'vertices,', len(limb['index']), 'triangles',
              'bounds', limb['position'].min(axis=0)/MM, limb['position'].max(axis=0)/MM)
        lines.append(f'  {kind}: {{')
        for key, array in limb.items():
            lines.append(f"    {key}: data({types[key]}, '{encode(array)}'),")
        lines.append('  },')
    lines.extend(['};', ''])
    args.output.write_text('\n'.join(lines))


if __name__ == '__main__':
    main()
