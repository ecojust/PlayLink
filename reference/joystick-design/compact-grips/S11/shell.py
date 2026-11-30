"""Machine the inclined, directly wired ESP32 bay and form the S11 housing."""
import bmesh
import bpy
import numpy as np
from math import atan, degrees
from mathutils import Vector

from roof import prepare_roof

TABLE_Z = -17.8
FLOOR_LIFT = 5.0
PRINT_SLOPE = .10
PRINT_Z_AT_CENTER = -13.8
ESP_X = 3.07


def smooth(t):
    t = np.clip(t, 0.0, 1.0)
    return t*t*(3.0 - 2.0*t)


def shoulder_form(points):
    x, y, z = points.T
    across = 1 - smooth((np.abs(x - ESP_X) - 35)/15)
    bay = across * smooth(y/22)
    shoulders = (1 - smooth((np.abs(np.abs(x) - 55.5) - 10)/10)) * smooth((y - 26)/13)
    near_screw = np.minimum(np.hypot(np.abs(x)-63, y+37.5), np.hypot(np.abs(x)-73.5, y-30))
    screw = 1 - smooth((near_screw-5.6)/13)

    # Shortening the four screws by 4 mm moves each recessed land up by
    # exactly that amount. Only the lower part of the axial boss is shortened.
    lift = (FLOOR_LIFT - 2.5*bay) * smooth((-z-3)/10)
    # The shoulder switch sits horizontally. Keep its mounting face and the
    # walls of its bore in place, lifting the floor beneath the rear nut.
    shoulder_lift = 2.0 * np.clip((-14.7-z)/3.3, 0., 1.)
    lift = (1-shoulders)*lift + shoulders*shoulder_lift
    lift = (1-screw)*lift + screw*4*np.clip((-6.0-z)/8.5, 0., 1.)

    # The contact face actually reaches beneath the inclined FR4 edge (y≈47).
    # Override the original corner roll only on the outside of the enclosure.
    pad = (1-smooth((np.abs(x-ESP_X)-19)/11)) * (1-smooth((np.abs(y-42)-5.85)/6))
    outer = smooth((-16.9-z)/1.35)
    return lift + pad*outer*(TABLE_Z-z-lift)


def regular_underside(points, unrolled_z):
    """Map the two skins of the old floor to a tapered printable pan.

    The print datum runs up toward the wrists. The casing separates from
    this plane only at the edge chamfers, the four fasteners and the ESP bay.
    The installed desk contact stays horizontal beyond the end of the ramp.
    """
    x, y, z = points.T
    print_plane = PRINT_Z_AT_CENTER - PRINT_SLOPE*y
    side_chamfer = .23*np.maximum(np.abs(x)-66., 0.) * (1-smooth((y-12)/13))
    end_chamfer = .20*np.maximum(-y-51., 0.)
    landing = np.maximum(TABLE_Z, print_plane) + np.maximum(side_chamfer, end_chamfer)
    landing += 1.7*smooth((np.abs(x-ESP_X)-24)/15)*smooth((y-22)/16)
    # Flat skin thickness includes a local relief below the unmodified ribbon.
    ribbon = (1-smooth((np.abs(x)-9.)/5)) * (1-smooth((np.abs(y+22.)-6)/5))
    thickness = 2.15 - .35*ribbon
    u = np.clip((unrolled_z+18.8)/2.6, 0., 1.)
    floor = landing + u*thickness
    side = np.clip((unrolled_z+16.2)/19.2, 0., 1.)
    formed = np.where(unrolled_z < -16.2, floor,
                      np.where(unrolled_z < 3., (1-side)*(landing+thickness)+side*3., z))

    # The shoulder switch seats, cable throat and ESP fixture use their own
    # interior datums; transition back to them above the exterior print face.
    original_shoulder = z + shoulder_form(points)
    preserve = smooth((y-24.)/9.)*smooth((z+18.2)/1.7)
    formed += preserve*(original_shoulder-formed)
    rear_roll = smooth((y-47.9)/3.3)
    formed += rear_roll*(np.maximum(original_shoulder, formed)-formed)

    shoulder_screw = 1-smooth((np.hypot(np.abs(x)-73.5,y-30.)-5.6)/9.)
    formed += shoulder_screw*(original_shoulder-formed)
    wrist_screw = 1-smooth((np.hypot(np.abs(x)-63.,y+37.5)-4.7)/8.)
    # A sloped outer counterbore mouth surrounds a horizontal screw-head
    # bearing at Z=-6.85. Retain the upper pilot, the parting lip and boss top.
    u = np.clip((z+18.8)/3.3, 0., 1.)
    boss = np.where(z <= -15.5, (1-u)*landing + u*(-6.85),
                    np.interp(z,(-15.5,-4.25,5.6),(-6.85,-4.25,5.6)))
    formed += wrist_screw*(boss-formed)
    return formed


def unroll_wrist(points):
    """Reduce the S01 palm rise with a monotone map across both skins.

    Smooth longitudinal reference sections keep the new grip receiver face
    regular through the old palm radius. The case-screw land stays concentric.
    """
    x,y,z = points.T
    width = smooth((np.abs(x)-43.)/15.)
    tip = smooth((-y-41.)/16.)
    floor = -18.8 + 4.4*tip
    inner = floor + 2.6 + 1.85*smooth((-y-37.)/13.)
    new_floor = -18.8 + .20*(floor+18.8)
    above_floor = (z-floor)/(inner-floor)
    side = np.clip((z-inner)/(3.-inner), 0., 1.)
    unrolled = np.where(z <= floor, -18.8 + .20*(z+18.8),
                        np.where(z < inner, new_floor + 2.6*above_floor,
                                 (1-side)*(new_floor+2.6)+side*3.))
    free = width * smooth((-y-32.)/9.) * smooth((np.hypot(np.abs(x)-63.,y+37.5)-4.7)/5.)
    return np.where(z < 3., z + free*(unrolled-z), z)


def section(mesh, stations, select):
    bm = bmesh.new()
    bm.from_mesh(mesh)
    for axis, cuts in stations:
        normal = [0.,0.,0.]
        normal[axis] = 1.
        for val in cuts:
            faces = [f for f in bm.faces if select(f) and
                     min(v.co[axis] for v in f.verts) < val < max(v.co[axis] for v in f.verts)]
            if faces:
                edges = {e for f in faces for e in f.edges}
                verts = {v for e in edges for v in e.verts}
                point = [0.,0.,0.]
                point[axis] = val
                bmesh.ops.bisect_plane(bm, geom=list(verts)+list(edges)+faces, dist=.000001,
                                       plane_co=point, plane_no=normal)
    bm.to_mesh(mesh)
    bm.free()


BAY_X = (-30.31, 33.69)
BAY_Y = (31.27, 48.57)


def floor_height(x, y, pose):
    """Internal surface at the board, including two open tapered shoe guides."""
    # Outside the board compartment this surface meets the compact shell floor.
    z = -13.72
    # A wider shallow trough follows the six low row soldered conductors.
    yz = smooth((y-40.3)/1.4) * (1-smooth((y-46.53)/.32))
    xz = smooth((x-6.2)/.7) * (1-smooth((x-22.)/.7))
    z -= 1.80*yz*xz
    # At full weight this sloping face exactly supports the tilted FR4 edge.
    edge = pose @ Vector((0.0, 36.15, -16.5))
    cross_edge = pose.to_3x3() @ Vector((0.0, 1.0, 0.0))
    slope = cross_edge.z / cross_edge.y
    plane = edge.z + (y - edge.y) * slope
    seat = (1-smooth((np.abs(x-ESP_X)-24.35)/.9))*smooth((y-43.3)/2.2)
    # Leave space for insulation in front of the loaded edge at y=46.96.
    seat *= 1 - .98*yz*xz
    z += (plane-z)*seat
    # The lead trough runs up to the FR4 bearing. Its transition must stay
    # below the bearing plane on both edges of the board's 1.6 mm thickness.
    beneath_edge = (np.abs(x - ESP_X) <= 24.35) & (y >= 45.5)
    z = np.where(beneath_edge, np.minimum(z, plane), z)
    # Both lower end shoes are restrained on their outer sides. The short
    # guides begin behind the ESP32 module and BOOT switch envelopes.
    abs_x = np.abs(x-ESP_X)
    side = smooth((abs_x-24.35)/.95) * (1-smooth((abs_x-30.15)/.85))
    shoe = pose @ Vector((0.0, 36.15, -13.72))
    shoe_face = shoe.z + (y - shoe.y) * slope - .19
    zone = smooth((y-43.38)/.72) * (1-smooth((y-47.38)/.58))
    z += (shoe_face-z)*zone*side
    fence = smooth((abs_x-28.19)/.60) * (1-smooth((abs_x-29.65)/.7))
    fence *= smooth((y-43.98)/.60) * (1-smooth((y-46.79)/.6))
    z += (-10.03-z)*fence
    return z


def stitch(bm, outer, inner, axis):
    """Join two ordered edges with dissimilar tessellation along one side."""
    i=j=0
    while i+1<len(outer) or j+1<len(inner):
        if j+1==len(inner) or (i+1<len(outer) and outer[i+1].co[axis]<inner[j+1].co[axis]):
            tri = (outer[i],outer[i+1],inner[j])
            i += 1
        else:
            tri = (outer[i],inner[j+1],inner[j])
            j += 1
        f=bm.faces.new(tri)
        f.normal_update()
        if f.normal.z < 0:
            f.normal_flip()


def prepare_base(base, pose):
    # Slice the existing shell at the exact boundary of the new bay. Its outer
    # skin stays continuous. Only the interior patch containing obsolete pin
    # troughs, vertical-board rails and guide towers is removed.
    stations = [(0, sorted(set(np.arange(-86.31,88,2.5)).union(BAY_X, (-66.,66.)))),
                (1, sorted(set(np.arange(-61.23,54,2.5)).union(BAY_Y, (-51.,40.))))]
    section(base.data, stations, lambda f: min(v.co.z for v in f.verts)<-3)
    xmin,xmax=BAY_X
    ymin,ymax=BAY_Y
    bm=bmesh.new()
    bm.from_mesh(base.data)
    faces=[f for f in bm.faces if xmin<f.calc_center_median().x<xmax and
           ymin<f.calc_center_median().y<ymax and min(v.co.z for v in f.verts)>-17.25]
    bmesh.ops.delete(bm,geom=faces,context='FACES')
    rim = {v for e in bm.edges if e.is_boundary for v in e.verts}
    assert rim and all(min(abs(v.co.x-xmin),abs(v.co.x-xmax),abs(v.co.y-ymin),
                           abs(v.co.y-ymax)) < .001 for v in rim), 'incomplete board-bay boundary'
    vlist=list(bm.verts)
    pts=np.array([list(v.co) for v in vlist])
    formed = regular_underside(pts, unroll_wrist(pts))
    for vertex, height in zip(vlist, formed):
        vertex.co.z = height

    # The grid has explicit stations along both cut edges, the soldered lead
    # relief and the two guide walls. The original rim may have a different
    # number of vertices on each side.
    xstations = np.r_[np.arange(-29.4,32.85,.82), 32.96, 6.2,6.9,22,22.7,
                       [ESP_X+s*a for s in (-1,1) for a in (24.35,25.3,27.92,28.19,28.79,29.65)]]
    xs=np.unique(xstations[(xstations>xmin+.34) & (xstations<xmax-.34)])
    ys=np.unique(np.r_[np.arange(31.8,48.18,.48),43.38,43.98,44.58,45.5,46.25,46.53,46.85,46.96,47.17,47.66,48.19])
    xx,yy=np.meshgrid(xs,ys)
    zz = floor_height(xx, yy, pose)
    grid=[[bm.verts.new((x,y,zz[j,i])) for i,x in enumerate(xs)] for j,y in enumerate(ys)]
    for j in range(len(ys)-1):
        for i in range(len(xs)-1):
            # Split each nonplanar quad on the same diagonal to define the
            # printable surface independently of Blender's n-gon tessellator.
            a,b=grid[j][i:i+2]
            d,c=grid[j+1][i:i+2]
            bm.faces.new((a,b,c))
            bm.faces.new((a,c,d))
    for ax, val, row in ((0,xmin,[r[0] for r in grid]), (0,xmax,[r[-1] for r in grid]),
                         (1,ymin,grid[0]), (1,ymax,grid[-1])):
        edge=sorted((v for v in rim if abs(v.co[ax]-val)<.0005),key=lambda v:v.co[1-ax])
        stitch(bm,edge,row,1-ax)
    bm.normal_update()
    assert all(e.is_manifold for e in bm.edges), 'new bay must close the original shell'
    bm.to_mesh(base.data)
    bm.free()
    base.data.update()


def apply():
    # Electronics.apply() tilts every rigid board component by this same pose.
    from electronics import pose
    layout = pose()
    scene = next(s for s in bpy.data.scenes if s.name.startswith('01'))
    base = next(o for o in scene.objects if o.name.startswith('Back shell |'))
    top = next(o for o in scene.objects if o.name.startswith('Top shell |'))
    prepare_base(base,layout)
    prepare_roof(top,layout)
    screws = [o for o in scene.objects if o.name.startswith('Case fixing ')]
    # Rear fasteners use 12 mm underhead length, advancing their heads
    # 8.65 mm and tips 0.65 mm relative to S01. The shoulder pair uses 16 mm.
    original = screws[0].data
    wrist_mesh = original.copy()
    for v in wrist_mesh.vertices:
        v.co.z += 8.65 if v.co.z < -12 else .65
    wrist_mesh.update()
    for v in original.vertices:
        if v.co.z < -12:
            v.co.z += 4
    original.update()
    for obj in screws:
        wrist = obj.location.y < 0
        if wrist:
            obj.data = wrist_mesh
        length = 12 if wrist else 16
        obj.name = obj.name.replace('× 20', f'× {length}')
        obj['Nominal underhead length (mm)'] = float(length)
    base['Print rotation X (deg)'] = degrees(atan(PRINT_SLOPE))
    base['Print plane center Z (mm)'] = PRINT_Z_AT_CENTER
    bpy.context.view_layer.update()
    base['ESP32 support plane (mm)'] = TABLE_Z
    base['Central floor rise vs S01 (mm)'] = FLOOR_LIFT
    return base
