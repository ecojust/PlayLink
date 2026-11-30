"""Measure the saved S11 assembly. Run with blender -b M12-S11.blend -P check.py."""
import json
from pathlib import Path
import runpy
import sys
from tempfile import TemporaryDirectory

import bmesh
import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
dest = Path(sys.argv[sys.argv.index('--') + 1]) if '--' in sys.argv else HERE / 'measurements.json'

# Reuse all nine compact-series checks on this exact saved file. Only publish
# the combined report, so an interrupted run cannot leave an incomplete pass.
original_argv = sys.argv
with TemporaryDirectory() as tmp:
    try:
        sys.argv = [str(HERE.parent / 'measure.py'), '--', str(Path(tmp) / 'legacy.json')]
        qa = runpy.run_path(str(HERE.parent / 'measure.py'))
    finally:
        sys.argv = original_argv

report = qa['results']
assert report['variant'] == 'S11', 'Open M12-S11.blend before running check.py'
base, top = qa['base'], qa['top']
tree, points, triangles = qa['world_tree'], qa['point_array'], qa['triangles']
z_at, bounds = qa['z_at'], qa['bounds']
group = qa['group']
feet = [qa['scene'].objects['Detachable grip foot ' + side] for side in 'LR']
table = min(bounds(base)[0][2], *(bounds(f)[0][2] for f in feet))
tol = .015


def underside_profile():
    # Offset avoids the center-row bore at the two thickness stations.
    x = 3.07
    sample_y = np.arange(-20., 42., 1.)
    underside = np.array([z_at(base, x, y, True) for y in sample_y])
    # A board seat and a thinner middle must be linked by a graded surface.
    dz = np.diff(underside)
    assert np.max(np.abs(dz)) < 1.1, ('step in longitudinal section', dz)
    assert np.max(dz) < .05 and np.count_nonzero(dz < -.02) >= 10, dz
    stations = {}
    for name, y in [('center', 0.), ('ESP32', 40.)]:
        low = z_at(base, x, y, True)
        deck = z_at(top, x, y)
        stations[name] = {'xy_mm': [x, y], 'bottom_z_mm': low, 'deck_z_mm': deck,
                          'housing_thickness_mm': deck - low, 'desk_gap_mm': low - table}
    center, esp = stations['center'], stations['ESP32']
    # Compare homologous shell surfaces in the source S01 file.
    with bpy.data.libraries.load(str(HERE.parent / 'S01' / 'M12-S01.blend')) as (src, loaded):
        loaded.objects = [name for name in src.objects if name.startswith(('Back shell |', 'Top shell |'))]
    original = {}
    for obj in loaded.objects:
        lower = obj.name.startswith('Back shell |')
        original_tree = BVHTree.FromPolygons([obj.matrix_world @ v.co for v in obj.data.vertices],
                                             [p.vertices[:] for p in obj.data.polygons])
        origin, direction = ((x, 0., -60.), (0., 0., 1.)) if lower else ((x, 0., 60.), (0., 0., -1.))
        original['bottom' if lower else 'deck'] = original_tree.ray_cast(origin, direction)[0].z
        bpy.data.objects.remove(obj, do_unlink=True)
    source_thickness = original['deck'] - original['bottom']
    reduction = source_thickness - center['housing_thickness_mm']
    assert reduction > 4.0, ('central thinning relative to S01', reduction)
    assert center['desk_gap_mm'] > 5.5 and abs(esp['desk_gap_mm']) < tol
    assert esp['housing_thickness_mm'] - center['housing_thickness_mm'] > 5.5
    return {'stations': stations, 'profile_x_mm': x,
            'profile_y_z_mm': np.column_stack((sample_y, underside)).tolist(),
            'maximum_1mm_rise_mm': float(np.abs(dz).max()),
            'S01_center_thickness_mm': source_thickness, 'center_reduction_mm': reduction}


def contact_patch(obj):
    # Only actual coplanar mesh triangles count toward the support area.
    facets = points(obj)[triangles(obj)]
    flat = facets[np.all(np.abs(facets[:, :, 2] - table) < tol, axis=1)]
    area = np.abs(np.cross(flat[:, 1] - flat[:, 0], flat[:, 2] - flat[:, 0])[:, 2]) / 2
    assert area.sum() > 50, (obj.name, 'missing contact area', area.sum())
    xy = flat[:, :, :2]
    return {'object': obj.name, 'area_mm2': area.sum(),
            'area_centroid_xy_mm': np.average(xy.mean(axis=1), axis=0, weights=area).tolist(),
            'bounds_xy_mm': [xy.min(axis=(0, 1)).tolist(), xy.max(axis=(0, 1)).tolist()]}


def supports():
    objects = [base, *feet]
    patches = [contact_patch(obj) for obj in objects]
    (xmin, ymin), (xmax, ymax) = patches[0]['bounds_xy_mm']
    assert -40 < xmin < xmax < 40 and 24 < ymin < ymax < 53, patches[0]
    centers = np.array([p['area_centroid_xy_mm'] for p in patches])
    assert centers[1, 0] < -45 and centers[2, 0] > 45 and max(centers[1:, 1]) < -25
    # Barycentric coordinates test whether the origin projects inside the
    # triangle made by the three measured patch centroids.
    bary = np.linalg.solve(np.vstack((centers.T, np.ones(3))), np.array([0., 0., 1.]))
    assert (bary > 0).all(), ('support triangle misses housing center', bary)
    physical = {o for c in qa['scene'].collection.children
                if not c.name.startswith(('Studio', '08b'))
                for o in c.objects if o.type in ('MESH', 'CURVE', 'FONT')}
    others = physical.difference(objects)
    lowest = min(others, key=lambda o: bounds(o)[0][2])
    clearance = bounds(lowest)[0][2] - table
    assert clearance > .25, (lowest.name, clearance)
    return {'table_z_mm': table, 'contacts': patches, 'origin_triangle_weights': bary.tolist(),
            'lowest_other_part': lowest.name, 'lowest_other_part_clearance_mm': clearance}


def esp32_and_harness():
    board_parts = [obj for obj in group('08 ').objects if obj.type == 'MESH']
    carrier = next(obj for obj in board_parts if obj.name.startswith('DevKitC V4 |'))
    # The bare FR4 lower edge is intentionally seated; populated parts, keyed
    # shoes, harnesses and rigid plug must clear the base with the case closed.
    for obj in [o for o in board_parts if o != carrier] + list(group('09 ').objects):
        assert not tree(base).overlap(tree(obj)), ('lower housing collision', obj.name)
    for x in (-9., 13.):
        seat = qa['positive_hit'](base, (x, 36.15, -16.47), (0, 0, -1), .06)
        assert seat is not None and abs(seat.z - bounds(carrier)[0][2]) < .018, ('PCB seat', x)
    lifts = (.4, 1.5, 3., 5., 8., 12., 19., 24.)
    for lift in lifts:
        for obj in board_parts:
            lifted = BVHTree.FromPolygons((points(obj) + [0., 0., lift]).tolist(),
                                          triangles(obj).tolist(), all_triangles=True)
            assert not lifted.overlap(tree(base)), ('PCB removal', lift, obj.name)
    return {'board_component_count': len(board_parts), 'harness_count': len(group('09 ').objects),
            'tested_board_lifts_mm': list(lifts), 'carrier_bottom_z_mm': bounds(carrier)[0][2]}


def feet_fit():
    hardware = [o for prefix in ('07 ', '04b', '06 ', '08 ', '09 ')
                for o in group(prefix).objects if o not in (base, *feet) and o.type in ('MESH', 'CURVE')]
    studs = []
    for side, foot in zip((-1, 1), feet):
        bm = bmesh.new()
        bm.from_mesh(foot.data)
        assert all(e.is_manifold for e in bm.edges), (foot.name, 'open or non-manifold edge')
        assert bm.calc_volume(signed=True) > 0, (foot.name, 'inverted')
        pending = [next(iter(bm.verts))]
        visited = set(pending)
        while pending:
            for edge in pending.pop().link_edges:
                for v in edge.verts:
                    if v not in visited:
                        pending.append(v)
                        visited.add(v)
        assert len(visited) == len(bm.verts), (foot.name, 'disconnected part')
        bm.free()
        assert not tree(foot).overlap(tree(base)), (foot.name, 'shell crossing')
        for x_abs, y in ((65.5, -45.5), (73., -50.5)):
            x = side * x_abs
            # Sample through the wall and through the neck at mid-wall.
            z = (z_at(base, x + 3., y, True) + z_at(base, x + 3., y)) / 2
            bore_radius, neck_radius, seat_gaps, wall = [], [], [], []
            for direction in (-1, 1):
                bore = qa['positive_hit'](base, (x, y, z), (direction, 0, 0), 3.0)
                neck = qa['positive_hit'](foot, (x + 3 * direction, y, z), (-direction, 0, 0), 3.0)
                assert bore is not None and neck is not None, (foot.name, x, y, 'missing joint')
                bore_radius.append(abs(bore.x - x))
                neck_radius.append(abs(neck.x - x))
                collar_x = x + 2.9 * direction
                exterior = z_at(base, collar_x, y, True)
                wall.append(z_at(base, collar_x, y) - exterior)
                collar = qa['positive_hit'](foot, (collar_x, y, exterior + .02), (0, 0, -1), .3)
                assert collar is not None, (foot.name, 'unseated collar', collar_x, y)
                seat_gaps.append(exterior - collar.z)
            radial_fit = np.array(bore_radius) - np.array(neck_radius)
            verts = points(foot)
            head = verts[(np.hypot(verts[:, 0] - x, verts[:, 1] - y) < 3.) & (verts[:, 2] > z)]
            overhang = np.ptp(head[:, 0]) / 2 - max(bore_radius)
            assert np.min(radial_fit) > .12 and overhang > .2, (foot.name, radial_fit, overhang)
            assert min(wall) > 1.8, (foot.name, 'thin socket wall', wall)
            studs.append({'xy_mm': [x, y], 'bore_diameter_mm': sum(bore_radius),
                          'neck_diameter_mm': sum(neck_radius), 'radial_retention_mm': overhang,
                          'collar_seating_gaps_mm': seat_gaps, 'adjacent_wall_axial_thickness_mm': wall})
        for part in hardware:
            assert not tree(foot).overlap(tree(part)), (foot.name, 'interferes with ', part.name)
    assert not tree(feet[0]).overlap(tree(feet[1]))
    # Verify the case-screw recesses remain approachable with both feet fitted.
    for bolt in [o for o in hardware if o.name.startswith('Case fixing ')]:
        lo, hi = bounds(bolt)
        x, y = ((lo + hi) / 2)[:2]
        for radius in (0., 1.25, 2.65):
            for angle in np.arange(16) * np.pi / 8:
                start = (x + radius * np.cos(angle), y + radius * np.sin(angle), table - 8)
                for foot in feet:
                    assert not qa['positive_hit'](foot, start, (0, 0, 1), 14), (foot.name, bolt.name)
    return {'closed_single_piece_feet': [f.name for f in feet],
            'hardware_objects_tested_per_foot': len(hardware), 'snap_studs': studs}


for name, check in [('ESP32_to_center_section', underside_profile), ('support_patches', supports),
                    ('board_seating_and_removal', esp32_and_harness), ('foot_fit', feet_fit)]:
    qa['run'](name, check)

# The original normal-chord routine samples straight through the rim of an
# open stud hole as well as through solid shell. Label that number explicitly.
report['qa']['checks']['grip_wall_samples']['details']['lower']['sampling_note'] = (
    'Includes chords exiting at the stud-bore rims. See foot_fit for axial wall thickness next to each bore.'
)
failed = [name for name, check in qa['checks'].items() if check['status'] != 'pass']
report['qa']['status'] = 'fail' if failed else 'pass'
dest.parent.mkdir(parents=True, exist_ok=True)
tmp = dest.with_suffix('.tmp')
tmp.write_text(json.dumps(qa['rounded'](report), indent=2, ensure_ascii=False) + '\n')
tmp.replace(dest)
print('Measured S11 →', dest, report['qa']['status'], flush=True)
assert not failed, failed
