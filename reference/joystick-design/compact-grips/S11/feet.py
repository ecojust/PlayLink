"""Removable wrist-side palm grips and their keyed receivers, in assembly mm."""
import math

import bmesh
import bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

from shell import TABLE_Z


# Right-side tongue centres and lengths. The unequal slot lengths key the grip.
TABS = ((66.0, -45.0, 8.8), (73.0, -50.5, 6.8))
NECK_DEPTH = 3.20
FLEX_GAP = 1.32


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


def rounded_rect(x, y, width, depth, radius):
    """CCW outline with intermediate stations along straight walls and radii."""
    corners = [(1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)]
    pts = []
    for sx, sy, start in corners:
        for i in range(7):
            a = math.radians(start + 90*i/6)
            pts.append((x + sx*(width/2-radius) + radius*math.cos(a),
                        y + sy*(depth/2-radius) + radius*math.sin(a)))
    outline = []
    for p, q in zip(pts, pts[1:]+pts[:1]):
        # All related sections of a loft have the same number of samples.
        steps = 12 if abs(p[1]-q[1])<1e-9 else 5 if abs(p[0]-q[0])<1e-9 else 1
        for i in range(steps):
            t = i/steps
            outline.append((p[0]*(1-t)+q[0]*t, p[1]*(1-t)+q[1]*t))
    return outline


def surface(shell, x, y, inside=False):
    z, dz = (24, -1) if inside else (-45, 1)
    hit, point, _, _ = shell.ray_cast((x, y, z), (0, 0, dz))
    return point.z if hit else None


class Solid:
    def __init__(self):
        self.points = []
        self.faces = []

    def ring(self, points, height):
        ids = []
        for x, y in points:
            ids.append(len(self.points))
            self.points.append((x, y, height(x, y)))
        return ids

    def bridge(self, a, b):
        assert len(a) == len(b), (len(a), len(b))
        for i in range(len(a)):
            j = (i + 1) % len(a)
            self.faces.append((a[i], a[j], b[j], b[i]))

    def skin(self, outline, holes=(), samples=()):
        """Triangulate a contoured upper surface, sharing its exact boundary rings."""
        loops = [outline, *holes]
        ids = [i for loop in loops for i in loop] + list(samples)
        faces = []
        begin = 0
        for loop in loops:
            faces.append(list(range(begin, begin+len(loop))))
            begin += len(loop)
        xy = [Vector(self.points[i][:2]) for i in ids]
        _, _, triangles, origins, _, regions = delaunay_2d_cdt(xy, [], faces, 0, 1e-6, True)
        for tri, covering in zip(triangles, regions):
            if covering == [0]:
                self.faces.append(tuple(ids[origins[i][0]] for i in tri))

    def mesh(self, name, collection):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.points, [], self.faces)
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        collection.objects.link(obj)
        return obj


def smooth(v):
    v = max(0, min(1, v))
    return v*v*(3-2*v)


def grip_outline(side, scale):
    points = []
    for i in range(128):
        a = math.tau*i/128
        u, v = scale*math.cos(a), scale*math.sin(a)
        x = side*(77.1-10.1*v) + u*(17.+6.5*max(v,0)**1.5)
        points.append((x, -66.5+26.5*v))
    return points


def make_grip(shell, collection, side, label):
    body = Solid()
    def radius(x, y):
        v = (y+66.5)/26.5
        u = (x-side*(77.1-10.1*v))/(17+6.5*max(v,0)**1.5)
        return math.hypot(u, v)

    def crown(x, y):
        r = min(1, radius(x, y))
        palm = smooth((-y-53)/22)
        free = -6.8 + 19*palm + 2.5*(1-r*r) - 10*palm*r*r
        case = surface(shell, x, y)
        # Broad load-bearing patches between the tongues and toward the
        # wrist resist rocking. Outside the seats, relieve the entire grip
        # around the projected case edge, including nearly vertical walls.
        lateral = abs(x)
        distance = min(math.hypot((lateral-67.5)/7, (y+45.2)/3.7),
                       math.hypot((lateral-73)/4.5, (y+54.0)/2.1))
        blend = smooth((distance-.72)/.5)
        gap = .15 + .65*blend
        probe = .15 + 1.15*blend
        ceiling = [case] if case is not None else []
        for i in range(8):
            a = i*math.pi/4
            z = surface(shell, x+probe*math.cos(a), y+probe*math.sin(a))
            if z is not None:
                ceiling.append(z)
        if not ceiling:
            return free
        if distance < 1.3 and case is not None:
            free = max(free, case - gap - 2*smooth((distance-.9)/.4))
        return min(min(ceiling)-gap, free)

    # A wrist-side lobe fills the palm behind the original shell. A broad
    # sole and a short lower bevel carry the part on its printing surface.
    sections = [(.86, 0), (.89, .046), (.93, .125), (.97, .245), (.994, .40),
                (1., .54), (.997, .68), (.985, .83), (.975, .94), (.966, 1.)]
    rings = []
    for scale, h in sections:
        ids = body.ring(grip_outline(side, scale),
                        lambda x,y: TABLE_Z + (crown(x,y)-TABLE_Z)*h)
        if rings:
            body.bridge(rings[-1], ids)
        rings.append(ids)
    body.faces.append(tuple(reversed(rings[0])))
    sole_sides = len(body.faces)

    blade_groups = []
    pads = []
    excluded = []
    for station, (x, y, width) in zip(("Front", "Rear"), TABS):
        cx = side*x
        collar = rounded_rect(cx, y, width+1.85, 5.15, .72)
        assert max(radius(px, py) for px, py in collar) < sections[-1][0]
        pad = body.ring(collar, crown)
        pads.append(pad)
        excluded.append((cx, y, width+1.85, 5.15))
        # The raised bearing surrounds both flexible tongues. Its small
        # nominal clearance permits seating after the lips pass the wall.
        seat = lambda px,py: surface(shell, px,py)-.14
        land = body.ring(collar, seat)
        body.bridge(pad, land)
        roots = []
        for sign in (-1, 1):
            blade = (NECK_DEPTH-FLEX_GAP)/2
            center = y + sign*(FLEX_GAP+blade)/2
            def section(extension, width_loss=0):
                return rounded_rect(cx, center+sign*extension/2, width-width_loss,
                                    blade+extension, .23)
            root = body.ring(section(0), seat)
            roots.append(root)
            flexed = []
            blade_groups.append((station + (' tongue +Y' if sign > 0 else ' tongue -Y'), root, flexed))
            prev = root
            # The insertion nose narrows early. The shorter reverse ramp
            # keeps a measurable undercut while allowing sequential peeling.
            for extra, loss, dz in ((0, 0, 0.), (.74, 0, .97), (.72, .10, 1.12),
                                    (-.26, .6, 2.96)):
                nxt = body.ring(section(extra, loss),
                                lambda px,py: surface(shell, px, py, True)+dz)
                body.bridge(prev, nxt)
                flexed.extend(nxt)
                prev = nxt
            body.skin(prev)
        support_pts = []
        for ix in range(-28,29):
            for iy in range(-12,13):
                dx, dy = ix*.19, iy*.20
                if abs(dx) > (width+1.85)/2-.32 or abs(dy) > 2.36:
                    continue
                if abs(dx) < width/2+.12 and FLEX_GAP/2-.12 < abs(dy) < NECK_DEPTH/2+.12:
                    continue
                support_pts.append((cx+dx, y+dy))
        body.skin(land, roots, body.ring(support_pts, seat))

    samples = []
    # Submillimetre sampling at the mating surface follows both sides of
    # the source heel as it rolls up toward the open wrist-side extension.
    for i in range(93):
        for j in range(117):
            x, y = side*77.1 - 23 + i*.5, -95 + j*.5
            if radius(x,y) >= .96 or any(abs(x-cx)<w/2+.12 and abs(y-cy)<d/2+.12
                                         for cx,cy,w,d in excluded):
                continue
            samples.append((x,y))
    samples_start = len(body.points)
    body.skin(rings[-1], pads, body.ring(samples, crown))
    obj = body.mesh('Detachable palm grip '+label, collection)
    # Smooth the visible palm and the external rounded sides. Retaining
    # shoulders and bearing faces keep their true facet normals.
    for p in obj.data.polygons:
        if p.index < sole_sides-1 or all(v >= samples_start for v in p.vertices):
            p.use_smooth = True
    for name, roots, moving in blade_groups:
        group = obj.vertex_groups.new(name=name)
        group.add(roots, 0., 'REPLACE')
        group.add(moving, 1., 'REPLACE')
    obj['Table plane (mm)'] = TABLE_Z
    obj['Mount'] = 'Asymmetric split tongues. Push up into both slots. Peel the wrist end down to release.'
    return obj


def slot(shell, collection, cx, cy, width):
    tool = Solid()
    prior = None
    # Flared mouth guides the two blades into the nominal straight throat.
    for spread, height in ((.9, lambda x,y: TABLE_Z-8),
                           (.9, lambda x,y: surface(shell,x,y)-.07),
                           (0, lambda x,y: surface(shell,x,y)+.6),
                           (0, lambda x,y: 14.)):
        outline = rounded_rect(cx, cy, width+.6+spread, NECK_DEPTH+.6+spread, .56)
        ring = tool.ring(outline, height)
        if prior is None:
            tool.faces.append(tuple(reversed(ring)))
        else:
            tool.bridge(prior, ring)
        prior = ring
    tool.faces.append(tuple(prior))
    obj = tool.mesh('Keyed grip slot', collection)
    triangulate(obj)
    return obj


def reinforce_receivers(shell):
    """Add internal stock under the two hook shoulders without moving the underside."""
    bm = bmesh.new()
    bm.from_mesh(shell.data)
    for sign in (-1, 1):
        patch = {f for f in bm.faces if f.normal.z > .18 and
                 any(57 < v.co.x*sign < 80 and -57 < v.co.y < -39 and
                     v.co.z < 2 for v in f.verts)}
        for axis, stations in ((0,[sign*(58+i*.78) for i in range(28)]),
                               (1,[-56+i*.78 for i in range(23)])):
            normal = [0.,0.,0.]
            normal[axis] = 1.
            for value in stations:
                crossed = [f for f in patch if f.is_valid and
                           min(v.co[axis] for v in f.verts)<value<max(v.co[axis] for v in f.verts)]
                if not crossed:
                    continue
                edges = {edge for f in crossed for edge in f.edges}
                verts = {v for e in edges for v in e.verts}
                origin = [0.,0.,0.]
                origin[axis] = value
                cut = bmesh.ops.bisect_plane(bm, geom=[*verts,*edges,*crossed],
                                             plane_co=origin,plane_no=normal,dist=1e-6)
                patch.update(item for item in cut['geom'] if isinstance(item,bmesh.types.BMFace))
        for v in {v for f in patch if f.is_valid for v in f.verts}:
            x, y, z = v.co
            d = min(math.hypot(max(abs(sign*x-cx)-(width+.6)/2, 0),
                               max(abs(y-cy)-1.9, 0)) for cx,cy,width in TABS)
            if d < 2.4 and math.hypot(sign*x-63,y+37.5)>4.65:
                v.co.z += 1.35*(1-smooth((d-.65)/1.75))
    bm.to_mesh(shell.data)
    bm.free()
    shell.data.update()
    bpy.context.view_layer.update()


def close_t_junctions(mesh):
    """Sew collinear boundary triples omitted by Exact's coplanar reduction."""
    bm=bmesh.new()
    bm.from_mesh(mesh)
    while True:
        boundary=[e for e in bm.edges if len(e.link_faces)==1]
        if not boundary:
            break
        e=max(boundary, key=lambda e:e.calc_length())
        a,b=e.verts[:]
        around_a={k.other_vert(a) for k in a.link_edges if k!=e and len(k.link_faces)==1}
        around_b={k.other_vert(b) for k in b.link_edges if k!=e and len(k.link_faces)==1}
        shared=around_a.intersection(around_b)
        assert len(shared)==1,(a.co,b.co,'unexpected boundary')
        middle=shared.pop()
        d=b.co-a.co
        t=(middle.co-a.co).dot(d)/d.length_squared
        assert (middle.co-(a.co+t*d)).length < .0001, 'noncollinear Boolean boundary'
        if (middle.co-a.co).length < .0001:
            new=a
        elif (middle.co-b.co).length < .0001:
            new=b
        else:
            assert 0<t<1
            _,new=bmesh.utils.edge_split(e,a,t)
        bmesh.ops.weld_verts(bm,targetmap={new:middle})
    assert all(e.is_manifold for e in bm.edges)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def apply():
    scene = next(s for s in bpy.data.scenes if s.name.startswith('01'))
    bpy.context.window.scene = scene
    shell = next(o for o in scene.objects if o.name.startswith('Back shell |'))
    collection = shell.users_collection[0]
    original = shell.data.copy()
    triangulate(shell)
    reinforce_receivers(shell)
    material = bpy.data.materials.new('S11 | TPU 95A palm grips')
    material.diffuse_color = (.075, .20, .19, 1)
    material.roughness = .68
    cutters = []
    for side, label in [(-1, 'L'), (1, 'R')]:
        grip = make_grip(shell, collection, side, label)
        grip.data.materials.append(material)
        cutters.extend(slot(shell, collection, side*x,y,w) for x,y,w in TABS)
    for cutter in cutters:
        boolean(shell, cutter, 'DIFFERENCE')
    restore_uncut_faces(shell, original)
    close_t_junctions(shell.data)
    bpy.data.meshes.remove(original)
    bpy.context.view_layer.update()
