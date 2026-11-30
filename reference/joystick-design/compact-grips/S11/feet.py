"""Conforming removable TPU grip feet. All coordinates are in assembly mm."""
import math

import bmesh
import bpy

from shell import TABLE_Z


# X values below are given for the right grip and mirrored for the left grip.
STUDS = ((65.5, -45.5), (73, -50.5))
BORE_RADIUS = 2.20
NECK_RADIUS = 1.90
SLOT_WIDTH = 1.10


def triangulate(obj):
    """Freeze Blender's displayed tessellation before intersecting curved n-gons."""
    mesh = obj.data
    mesh.calc_loop_triangles()
    points = [v.co.copy() for v in mesh.vertices]
    triangles = [t.vertices[:] for t in mesh.loop_triangles]
    smooth = [mesh.polygons[t.polygon_index].use_smooth for t in mesh.loop_triangles]
    mesh.clear_geometry()
    mesh.from_pydata(points, [], triangles)
    for face, shade in zip(mesh.polygons, smooth):
        face.use_smooth = shade
    mesh.update()


def restore_uncut_faces(shell, original):
    """Reassemble the uncut shell n-gons from their exact surviving triangles."""
    mesh = shell.data
    lookup = {tuple(v.co): v.index for v in mesh.vertices}
    mapped = [lookup.get(tuple(v.co)) for v in original.vertices]
    existing = {tuple(sorted(f.vertices)): f.index for f in mesh.polygons if len(f.vertices) == 3}
    original.calc_loop_triangles()
    groups = {}
    for tri in original.loop_triangles:
        if len(original.polygons[tri.polygon_index].vertices) > 3:
            groups.setdefault(tri.polygon_index, []).append(tri.vertices[:])

    merged = []
    remove = set()
    for face_id, triangles in groups.items():
        face = original.polygons[face_id]
        corners = [mapped[i] for i in face.vertices]
        if None in corners:
            continue
        indices = [existing.get(tuple(sorted(mapped[i] for i in tri))) for tri in triangles]
        if None not in indices:
            remove.update(indices)
            merged.append((corners, face.use_smooth))
    points = [v.co.copy() for v in mesh.vertices]
    faces = [(f.vertices[:], f.use_smooth) for f in mesh.polygons if f.index not in remove]
    faces.extend(merged)
    mesh.clear_geometry()
    mesh.from_pydata(points, [], [corners for corners, _ in faces])
    for f, (_, shade) in zip(mesh.polygons, faces):
        f.use_smooth = shade
    mesh.update()


def boolean(part, tool, operation):
    modifier = part.modifiers.new('Foot joint', 'BOOLEAN')
    modifier.operation = operation
    modifier.use_hole_tolerant = True
    modifier.solver = 'EXACT'
    modifier.object = tool
    with bpy.context.temp_override(object=part, active_object=part):
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.data.objects.remove(tool, do_unlink=True)


def revolved(name, rings, collection):
    """Closed solid with CCW section rings ordered from base to crown."""
    count = len(rings[0])
    faces = [tuple(reversed(range(count)))]
    for i in range(len(rings)-1):
        for j in range(count):
            k = (j+1) % count
            low = i*count
            faces.append((low+j, low+k, low+count+k, low+count+j))
    faces.append(tuple(range((len(rings)-1)*count, len(rings)*count)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([p for ring in rings for p in ring], [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    return obj


def height(shell, x, y, inside=False):
    z, dz = (28, -1) if inside else (-40, 1)
    hit, at, _, _ = shell.ray_cast((x, y, z), (0, 0, dz))
    if not hit:
        raise ValueError(f'Foot extends past shell at ({x:.2f}, {y:.2f})')
    return at.z


def shoe(name, shell, collection, side):
    # The upper skin follows the local heel. Only the stud collars bear on
    # the case; the relieved surface between them clears the curved shell.
    angles = [math.tau*i/96 for i in range(96)]
    def ring(scale, level):
        result = []
        for a in angles:
            x = side*69.25 + scale*11.4*math.cos(a)
            y = -49.7 + scale*9.1*math.sin(a)
            top = height(shell, x, y) - .48
            # The full-width pad lies above the flat contact land. Keep enough
            # stock below the stud roots when the board support is shortened.
            if top - TABLE_Z < 1.5:
                raise ValueError(f'Insufficient sole stock at ({x:.2f}, {y:.2f})')
            result.append((x, y, TABLE_Z + level*(top-TABLE_Z)))
        return result

    # Tangent rings round the two edges of the elliptical grip pad.
    sections = [(.78, 0), (.82, .025), (.86, .09), (.96, .68),
                (.995, .85), (1.0, .92), (.996, .965), (.982, 1)]
    rings = [ring(r, level) for r, level in sections]
    rings.extend(ring(.982*i/21, 1) for i in range(20, 0, -1))
    obj = revolved(name, rings, collection)
    for face in obj.data.polygons[1:-1]:
        face.use_smooth = True
    return obj


def snap(shell, collection, cx, cy):
    # Each prong flexes toward a common slit. The retaining lips flare only
    # across that slit, so the compressed head can pass the circular bore.
    angles = [math.tau*i/96 for i in range(96)]
    def ring(radius, inside, offset):
        result = []
        for a in angles:
            r = radius(a) if callable(radius) else radius
            x, y = cx + r*math.cos(a), cy + r*math.sin(a)
            result.append((x, y, height(shell, x, y, inside) + offset))
        return result

    # Sample both sides before making the holes. This keeps each lip on its
    # own local cavity-floor slope and lets each collar seat on the exterior.
    # Sample the underside across each root as well as its perimeter. A
    # single nonplanar cap could bridge a steep area and trap a small cavity.
    rings = [ring(r, False, -1.15) for r in (.25, .85, 1.5, 2.1, 2.7, 3.18)]
    rings.extend(ring(3.18 - i*(3.18-NECK_RADIUS)/10, False, -.18)
                 for i in range(11))
    rings.extend([ring(NECK_RADIUS, True, .22),
                  ring(lambda a: NECK_RADIUS + .72*math.cos(a)**4, True, .22),
                  ring(1.45, True, 1.85)])
    stud = revolved('Split snap stud', rings, collection)
    triangulate(stud)
    # Terminate the slot just above the outside wall. Follow its slope so
    # both prongs have usable flex length and the collar stays in one piece.
    top = max(v[2] for v in rings[-1]) + 1
    slot_rings = []
    for i in range(17):
        y = cy - 4 + i*.5
        left, right = cx - SLOT_WIDTH/2, cx + SLOT_WIDTH/2
        slot_rings.append([(left, y, height(shell, left, y) + .12),
                           (left, y, top), (right, y, top),
                           (right, y, height(shell, right, y) + .12)])
    slot = revolved('Sloped prong slot', slot_rings, collection)
    triangulate(slot)
    boolean(stud, slot, 'DIFFERENCE')
    return stud


def finish_root_union(foot):
    """Fill submillimetre trapped slivers at the intersection of stud and pad."""
    bm = bmesh.new()
    bm.from_mesh(foot.data)
    sole = min(bm.verts, key=lambda v: v.co.z)
    remaining = set(bm.verts)
    remaining.remove(sole)
    stack = [sole]
    while stack:
        vertex = stack.pop()
        for edge in vertex.link_edges:
            neighbor = edge.other_vert(vertex)
            if neighbor in remaining:
                remaining.remove(neighbor)
                stack.append(neighbor)
    if remaining:
        span = [max(v.co[i] for v in remaining)-min(v.co[i] for v in remaining) for i in range(3)]
        if len(remaining) > 32 or max(span) > 1.5:
            raise ValueError(f'{foot.name} has a detached structural feature')
        bmesh.ops.delete(bm, geom=list(remaining), context='VERTS')
        bm.to_mesh(foot.data)
        foot.data.update()
    bm.free()


def apply():
    scene = next(s for s in bpy.data.scenes if s.name.startswith('01'))
    bpy.context.window.scene = scene
    shell = next(o for o in scene.objects if o.name.startswith('Back shell |'))
    collection = shell.users_collection[0]
    material = bpy.data.materials.new('S11 | removable TPU grip feet')
    material.diffuse_color = (.075, .20, .19, 1)
    material.roughness = .68
    bores = []
    for side, label in [(-1, 'L'), (1, 'R')]:
        obj = shoe('Detachable grip foot '+label, shell, collection, side)
        obj.data.materials.append(material)
        triangulate(obj)
        for x, y in STUDS:
            x *= side
            stud = snap(shell, collection, x, y)
            boolean(obj, stud, 'UNION')
            bores.append((x, y))
        finish_root_union(obj)
        obj['Table plane (mm)'] = TABLE_Z
        obj['Mount'] = 'Two split TPU studs. Press in along +Z, peel away along -Z.'
    original = shell.data.copy()
    triangulate(shell)
    for x, y in bores:
        bpy.ops.mesh.primitive_cylinder_add(vertices=80, radius=BORE_RADIUS,
                                            depth=32, location=(x, y, -10))
        boolean(shell, bpy.context.object, 'DIFFERENCE')
    restore_uncut_faces(shell, original)
    bpy.data.meshes.remove(original)
    bpy.context.view_layer.update()
