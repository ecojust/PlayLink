"""Form the S11 underside on the S01 lower shell (Blender world units are mm)."""
import bmesh
import bpy
import numpy as np

TABLE_Z = -20.8
ESP_X = 3.07
FLOOR_LIFT = 5.0


def smooth(t):
    t = np.clip(t, 0.0, 1.0)
    return t*t*(3.0 - 2.0*t)


def form(points):
    x, y, z = points.T
    # Protect the board-edge datum, socket wells and guide shoes. Away from
    # the board ends the underside rises both laterally and longitudinally.
    across = 1 - smooth((np.abs(x - ESP_X) - 35)/15)
    # The inner skin descends ahead of the deep stacked GPIO lead bundle.
    along = smooth(y/22)
    board = across * along
    # Local clearance for shoulder buttons (including their rear nut recess)
    # and the four original M2.5 x 20 fastener lands.
    shoulders = (1 - smooth((np.abs(np.abs(x) - 55.5) - 10)/10)) * smooth((y - 26)/13)
    palm_screw = np.hypot(np.abs(x) - 63, y + 37.5)
    front_screw = np.hypot(np.abs(x) - 73.5, y - 30)
    free = smooth((np.minimum(palm_screw, front_screw) - 5.6)/13)
    # Move both skins together across the flat floor, then ease back to
    # the fixed split line. The end of the ribbon sits above this floor.
    lift = FLOOR_LIFT * (1 - board) * (1 - shoulders) * free * smooth((-z - 3)/10)

    # Thicken only the outside below the ESP32 compartment. A planar central
    # contact patch blends into the shell in both axes. The PCB guides and
    # deep header wells on the inside retain their complete original shapes.
    pad = (1 - smooth((np.abs(x - ESP_X) - 19)/11)) * (1 - smooth((np.abs(y - 40.0) - 4.5)/7.5))
    outer = smooth((-16.85-z)/1.95)
    return lift + (TABLE_Z + 18.8)*pad*outer


def apply():
    scene = next(s for s in bpy.data.scenes if s.name.startswith('01'))
    base = next(o for o in scene.objects if o.name.startswith('Back shell |'))
    mesh = base.data
    # Most of the original floor is made of large faces. Section them before
    # moving their vertices so the ramp and the flat table land exist in the
    # actual mesh as well as at a handful of original contour stations.
    bm = bmesh.new()
    bm.from_mesh(mesh)
    for axis, cuts in ((0, np.arange(-86.31, 88, 2.5)),
                       (1, np.arange(-61.23, 54, 2.5))):
        normal = [0., 0., 0.]
        normal[axis] = 1.
        for value in cuts:
            faces = [f for f in bm.faces if min(v.co.z for v in f.verts) < -3 and
                     min(v.co[axis] for v in f.verts) < value < max(v.co[axis] for v in f.verts)]
            if not faces:
                continue
            edges = {e for f in faces for e in f.edges}
            verts = {v for e in edges for v in e.verts}
            point = [0., 0., 0.]
            point[axis] = value
            bmesh.ops.bisect_plane(bm, geom=list(verts)+list(edges)+faces, dist=1e-6,
                                   plane_co=point, plane_no=normal)
    bm.to_mesh(mesh)
    bm.free()
    coords = np.empty(len(mesh.vertices)*3, dtype=np.float32)
    mesh.vertices.foreach_get('co', coords)
    points = coords.reshape(-1,3)
    points[:,2] += form(points)
    mesh.vertices.foreach_set('co', coords)
    mesh.update()
    bpy.context.view_layer.update()
    base['ESP32 support plane (mm)'] = TABLE_Z
    base['Central floor rise vs S01 (mm)'] = FLOOR_LIFT
    return base
