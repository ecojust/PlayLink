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
    # Retain the higher central floor and verify that the board's *own* support
    # got shallower than the first S11. Its two measured coordinates are fixed.
    previous_esp_thickness = 33.8  # measurements.json at 821a8ea, same (x, y)
    esp_reduction = previous_esp_thickness - esp['housing_thickness_mm']
    assert esp_reduction > 1.5, ('ESP support thinning relative to first S11', esp_reduction)
    assert center['desk_gap_mm'] > 1. and abs(esp['desk_gap_mm']) < tol
    assert esp['housing_thickness_mm'] > center['housing_thickness_mm'] + 1.
    return {'stations': stations, 'profile_x_mm': x,
            'profile_y_z_mm': np.column_stack((sample_y, underside)).tolist(),
            'maximum_1mm_rise_mm': float(np.abs(dz).max()),
            'S01_center_thickness_mm': source_thickness, 'center_reduction_mm': reduction,
            'previous_S11_ESP32_thickness_mm': previous_esp_thickness,
            'ESP32_support_reduction_mm': esp_reduction}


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
    for foot, patch in zip(feet, patches[1:]):
        low, high = np.asarray(patch['bounds_xy_mm'])
        center, radius = (low + high)/2, (high - low)/2
        heights = []
        for u in np.linspace(-.98, .98, 25):
            for v in np.linspace(-.98, .98, 25):
                if u*u + v*v <= .98**2:
                    x, y = center + radius * [u, v]
                    face = qa['positive_hit'](foot, (x, y, table + .03), (0, 0, 1), 25)
                    assert face is not None, (foot.name, 'missing sole', x, y)
                    heights.append(face.z - table)
        assert min(heights) > 1., (foot.name, 'sole thickness', min(heights))
        patch['minimum_sampled_sole_thickness_mm'] = min(heights)
        patch['sole_samples'] = len(heights)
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
    case = [o for o in group('07 ').objects if o.name.startswith('Case fixing ')]
    assert len(case) == 4 and all(abs(o.get('Nominal underhead length (mm)', 0) - 16.) < .01 for o in case)
    head_clearance = min(bounds(o)[0][2] - table for o in case)
    return {'case_screw_head_clearance_mm': head_clearance, 'table_z_mm': table, 'contacts': patches, 'origin_triangle_weights': bary.tolist(),
            'lowest_other_part': lowest.name, 'lowest_other_part_clearance_mm': clearance}


def board_frame(carrier):
    # The least-spread axis of the drilled FR4 plate is its normal. Derive
    # the other board-space axes and center from the saved geometry.
    p = points(carrier)
    _, axes = np.linalg.eigh(np.cov(p.T))
    normal = axes[:, 0]
    if normal[1] < 0:
        normal = -normal
    across = np.array([1., 0., 0.])
    up = np.cross(across, normal)
    up /= np.linalg.norm(up)
    across = np.cross(normal, up)
    frame = np.column_stack((across, normal, up))
    local = p @ frame
    size = local.max(axis=0) - local.min(axis=0)
    assert np.allclose(size, [48.26, 1.6, 27.94], atol=.04), ('PCB dimensions', size)
    return frame @ ((local.max(axis=0) + local.min(axis=0)) / 2), across, normal, up


def esp32_and_harness():
    board_parts = [o for o in group('08 ').objects if o.type == 'MESH']
    carrier = next(o for o in board_parts if o.name.startswith('DevKitC V4 |'))
    harness = list(group('09 ').objects)
    for wall in (base, top):
        for obj in [o for o in board_parts if o != carrier] + harness:
            assert not tree(wall).overlap(tree(obj)), ('housing collision', wall.name, obj.name)
    # Test the board, shoes, and soldered ends as one rigid assembly while the
    # open case permits the attached flexible leads to move out of the way.
    lifts = (.4, 1.5, 3., 5., 8., 12., 19., 24.)
    for lift in lifts:
        for obj in board_parts:
            lifted = BVHTree.FromPolygons((points(obj) + [0., 0., lift]).tolist(),
                                          triangles(obj).tolist(), all_triangles=True)
            assert not lifted.overlap(tree(base)), ('PCB removal', lift, obj.name)
    lateral_stops = []
    for sign, side in [(-1, 'L'), (1, 'R')]:
        shoe = next(o for o in board_parts if o.name.startswith('Edge shoe ' + side))
        for distance in np.arange(.05, 1.51, .05):
            shifted = BVHTree.FromPolygons((points(shoe) + [sign*distance, 0., 0.]).tolist(),
                                           triangles(shoe).tolist(), all_triangles=True)
            if shifted.overlap(tree(base)):
                lateral_stops.append({'shoe': shoe.name, 'first_tested_stop_mm': distance})
                break
    assert len(lateral_stops) == 2, 'PCB end shoes lack lateral restraint'
    center, across, normal, up = board_frame(carrier)
    lower_edge = center - 13.97 * up
    # The lower edge rests on the housing by design. Test the rest of the
    # installed FR4 solid with only its 0.04 mm bearing edge trimmed.
    p = points(carrier)
    trim = np.maximum(0., .04 - (p - lower_edge) @ up)
    trimmed = BVHTree.FromPolygons((p + trim[:, None]*up).tolist(),
                                   triangles(carrier).tolist(), all_triangles=True)
    assert not trimmed.overlap(tree(base)), 'PCB penetrates base above bearing edge'
    assert not tree(carrier).overlap(tree(top)), 'PCB penetrates lid'
    seat_gaps = []
    for x in (-9., 13.):
        edge = lower_edge + (x - lower_edge[0]) * across
        # The tilted FR4 edge, like the support surface, slopes across its
        # thickness. Compare heights on the center plane at the same XY.
        seat = qa['positive_hit'](base, edge + [0., 0., .35], (0., 0., -1.), .75)
        assert seat is not None, ('unsupported carrier', x, edge)
        gap = edge[2] - seat.z
        assert -.04 < gap < .25, ('carrier bottom seat', x, gap)
        seat_gaps.append(gap)
    pads = [o for o in group('03 ').objects if o.name.startswith('PCB preload pad')]
    assert len(pads) == 2
    closed_pads = []
    for pad in pads:
        lo, hi = bounds(pad)
        mid = (lo + hi) / 2
        inner = qa['positive_hit'](pad, mid, -up, .5)
        outer = qa['positive_hit'](pad, mid, up, .5)
        pcb_edge = qa['positive_hit'](carrier, mid, -up, .7)
        roof = qa['positive_hit'](top, mid, up, .7)
        assert all(hit is not None for hit in (inner, outer, pcb_edge, roof)), ('open clamp', pad.name)
        edge_gap = (np.array(inner) - pcb_edge) @ up
        roof_gap = (np.array(roof) - outer) @ up
        assert -.05 < edge_gap < .1 and -.05 < roof_gap < .1, (pad.name, edge_gap, roof_gap)
        seat_distance = (roof - pcb_edge).length
        free_thickness = float(pad['Free thickness (mm)'])
        assert seat_distance < free_thickness, (pad.name, 'no compression when closed')
        closed_pads.append({'pad': pad.name, 'closed_pad_thickness_mm': (outer - inner).length,
                            'pad_to_PCB_gap_mm': edge_gap, 'pad_to_roof_gap_mm': roof_gap,
                            'installed_seat_spacing_mm': seat_distance,
                            'free_pad_compression_mm': free_thickness - seat_distance})
    tilt = np.degrees(np.arctan2(normal[2], normal[1]))
    assert 25. < tilt < 32., ('PCB tilt from vertical', tilt)
    return {'board_component_count': len(board_parts), 'harness_count': len(harness),
            'tested_board_lifts_mm': list(lifts), 'carrier_bottom_z_mm': bounds(carrier)[0][2],
            'pcb_center_mm': center.tolist(), 'pcb_tilt_from_vertical_deg': tilt,
            'bare_lower_edge_seating_gaps_mm': seat_gaps, 'closed_preload_pads': closed_pads,
            'lateral_shoe_restraints': lateral_stops}


def usb_release():
    cable = group('08b').objects
    obstacles = [base, *group('08 ').objects, *group('06 ').objects, *group('09 ').objects]
    plugs = [o for o in cable if o.type == 'MESH']
    assert len(plugs) == 3
    for part in plugs:
        for dx in np.linspace(0., 6., 25):
            moved = BVHTree.FromPolygons((points(part) + [dx, 0., 0.]).tolist(),
                                         triangles(part).tolist(), all_triangles=True)
            hits = [o.name for o in obstacles if moved.overlap(tree(o))]
            assert not hits, ('board-end USB withdrawal', part.name, dx, hits)
    jacket = next(o for o in cable if o.type == 'CURVE')
    control = jacket.data.splines[0].bezier_points
    radii = []
    for a, b in zip(control[:2], control[1:3]):
        p0, p1, p2, p3 = [np.array(jacket.matrix_world @ p) for p in (a.co, a.handle_right, b.handle_left, b.co)]
        t = np.linspace(0., 1., 101)[:, None]
        first = 3*((1-t)**2*(p1-p0) + 2*(1-t)*t*(p2-p1) + t**2*(p3-p2))
        second = 6*((1-t)*(p2-2*p1+p0) + t*(p3-2*p2+p1))
        cross = np.linalg.norm(np.cross(first, second), axis=1)
        valid = cross > 1e-5
        radii.append(np.min(np.linalg.norm(first[valid], axis=1)**3 / cross[valid]))
    assert min(radii) >= 8., ('jacket bend radius', radii)
    return {'rigid_plug_parts': len(plugs), 'tested_withdrawal_mm': 6., 'sample_spacing_mm': .25,
            'inside_jacket_minimum_centerline_radii_mm': radii}


def solder_joints():
    board = group('08 ').objects
    carrier = next(o for o in board if o.name.startswith('DevKitC V4 |'))
    center, across, normal, up = board_frame(carrier)
    rings = board['DevKitC | plated pad rings']
    for obj in board:
        assert not any(word in obj.name.lower() for word in
                       ('male spacer', 'through header pin', 'right-angle socket', 'right angle terminal')), obj.name
    # Probe the 2 x 19 plated-through hole locations independently of the
    # wires. All rays here query only the FR4 laminate.
    lower = []
    diameters = []
    for height in (-12.7, 12.7):
        for index in range(19):
            hole = center + (25.91 - 3.07 - 2.54 * index) * across + height * up
            assert not qa['positive_hit'](carrier, hole - 2 * normal, normal, 4.), ('blocked hole', height, index)
            edges = [qa['positive_hit'](carrier, hole, side * across, .7) for side in (-1, 1)]
            assert all(edge is not None for edge in edges), ('missing plated hole', height, index)
            diameter = (edges[1] - edges[0]).length
            assert .87 < diameter < 1.13, ('incorrect hole diameter', index, diameter)
            diameters.append(diameter)
            if height < 0:
                lower.append(hole)

    wires = sorted(group('09 ').objects, key=lambda o: o.name)
    assert len(wires) == 6
    junctions = []
    terminals = [o for o in group('01a').objects if 'solder terminal' in o.name]
    used_terminals = set()
    for index, wire in enumerate(wires, 1):
        core = board[f'Direct solder | tinned lead {index}']
        fillet = board[f'Direct solder | fillet {index}']
        hole = lower[index + 1]
        # An axial ray down the drilled hole must enter the tinned core.
        contacts = [qa['positive_hit'](core, hole - side*3*normal, side*normal, 6.) for side in (-1, 1)]
        assert all(point is not None for point in contacts), ('wire misses solder hole', index)
        extents = sorted((np.asarray(point) - hole).dot(normal) for point in contacts)
        assert extents[0] <= -.79 and extents[1] >= .79, ('wire does not cross both FR4 faces', index, extents)
        fillet_radial = (points(fillet) - hole) @ np.column_stack((across, up))
        assert np.linalg.norm(fillet_radial, axis=1).max() < 1.2, ('solder outside pad', index)
        assert tree(core).overlap(tree(fillet)) or min(tree(fillet).find_nearest(v)[3] for v in points(core)) < .025, ('open fillet', index)
        pad_contact = bool(tree(fillet).overlap(tree(rings)))
        assert pad_contact, ('fillet fails to wet its conductive pad', index)
        # The original front-panel route must still reach a unique switch tab.
        hits = [o for o in terminals if tree(wire).overlap(tree(o))]
        assert len(hits) == 1 and hits[0] not in used_terminals, ('switch endpoint', index, [o.name for o in hits])
        used_terminals.add(hits[0])
        endpoints = wire.data.splines[0]
        path = endpoints.bezier_points if endpoints.type == 'BEZIER' else endpoints.points
        end = wire.matrix_world @ path[-1].co.to_3d()
        assert tree(core).find_nearest(end)[3] < .35 and tree(wire).overlap(tree(core)), ('lead detached from conductor', index)
        for other in wires[index:]:
            assert not tree(wire).overlap(tree(other)), ('wire crossing', wire.name, other.name)
        for part in board:
            if part not in (fillet, core):
                assert not tree(wire).overlap(tree(part)), ('wire-to-board interference', wire.name, part.name)
        junctions.append({'wire': wire.name, 'switch_tab': hits[0].name, 'hole_center_mm': hole.tolist(),
                          'core_axial_span_mm': extents, 'fillet_meets_pad_ring': pad_contact})
    return {'plated_hole_count': len(diameters), 'FR4_bore_diameter_range_mm': [min(diameters), max(diameters)],
            'direct_solder_joints': junctions}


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
                    ('board_seating_and_removal', esp32_and_harness), ('native_USB_withdrawal_and_bend', usb_release),
                    ('direct_solder_connections', solder_joints),
                    ('foot_fit', feet_fit)]:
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
