"""Direct-solder DevKitC V4 assembly, dimensions in millimetres."""
import math
import bpy
from mathutils import Matrix, Vector

TILT = math.radians(28)
PIN_X = [25.91 - i*2.54 for i in range(19)]
ROWS_Z = (-15.23, 10.17)
BOARD_Y = 36.15
FRONT = BOARD_Y - .8
BACK = BOARD_Y + .8


def pose():
    return (Matrix.Translation((0, 40.4, -2.4)) @ Matrix.Rotation(TILT, 4, 'X')
            @ Matrix.Translation((0, -BOARD_Y, 2.53)))


def turned_parts(name, sections, collection, material=None):
    """Build solids of revolution about Y. Section points are (radius, y)."""
    verts, faces = [], []
    count = 32
    for x, z, section in sections:
        start = len(verts)
        for radius, y in section:
            if radius <= 0:
                raise ValueError('A ring must have a positive radius')
            for j in range(count):
                a = math.tau * j/count
                verts.append((x + radius*math.cos(a), y, z + radius*math.sin(a)))
        for i in range(len(section)):
            k = (i+1) % len(section)
            for j in range(count):
                jj = (j+1) % count
                faces.append((start+i*count+j, start+k*count+j, start+k*count+jj, start+i*count+jj))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    if material:
        obj.data.materials.append(material)
    return obj


def cylinders(name, locations, radius, near, far, collection):
    """Multiple solid drills (or one bare wire) parallel to the board normal."""
    verts, faces = [], []
    count = 32
    for x,z in locations:
        start = len(verts)
        for y in (near, far):
            verts.extend((x + radius*math.cos(math.tau*j/count), y,
                          z + radius*math.sin(math.tau*j/count)) for j in range(count))
        faces.append(tuple(start+j for j in range(count)))
        faces.append(tuple(start+count+j for j in reversed(range(count))))
        for j in range(count):
            k=(j+1)%count
            faces.append((start+j,start+count+j,start+count+k,start+k))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    return obj


def drill_and_plate(board, collection, material):
    sites = [(x,z) for x in PIN_X for z in ROWS_Z]
    drill = cylinders('DevKit pad drills', sites, .50, FRONT-2, BACK+2, collection)
    mod = board.modifiers.new('Former header holes', 'BOOLEAN')
    mod.operation, mod.solver, mod.object = 'DIFFERENCE', 'EXACT', drill
    with bpy.context.temp_override(object=board, active_object=board):
        bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(drill, do_unlink=True)
    # Annular flash on both faces joined by the plated through-wall barrel.
    section = [(.78,FRONT-.035),(.78,FRONT),(.50,FRONT),
               (.50,BACK),(.78,BACK),(.78,BACK+.035),(.465,BACK+.035),(.465,FRONT-.035)]
    turned_parts('DevKitC | plated pad rings', [(x,z,section) for x,z in sites], collection, material)


def rounded_polyline(obj, stations):
    data = obj.data
    data.splines.clear()
    points = [Vector(p) for p in stations]
    path = [points[0]]
    for a,b,c in zip(points,points[1:],points[2:]):
        radius = min(1.55,(a-b).length*.30,(c-b).length*.30)
        p = b + radius*(a-b).normalized()
        q = b + radius*(c-b).normalized()
        for i in range(7):
            t = i/6
            path.append((1-t)**2*p + 2*t*(1-t)*b + t*t*q)
    path.append(points[-1])
    line = data.splines.new('POLY')
    line.points.add(len(path)-1)
    for bp,p in zip(line.points,path):
        bp.co = (*p,1)


def solder_wires(collection, wires, solder):
    matrix = pose()
    for i,wire in enumerate(sorted(wires.objects,key=lambda o:o.name)):
        # Retain the existing three representative button/return pairs and the
        # same pad positions as the previous assembly. This is a routing model.
        x,z = PIN_X[2+i], ROWS_Z[0]
        joint_shape = [(.66,FRONT-.03),(.48,FRONT-.12),(.27,FRONT-.34),
                       (.185,FRONT-.50),(.179,FRONT-.50),(.179,FRONT-.03)]
        turned_parts(f'Direct solder | fillet {i+1}', [(x,z,list(reversed(joint_shape)))], collection, solder)
        conductor = cylinders(f'Direct solder | tinned lead {i+1}', [(x,z)], .18,
                              FRONT-.88, BACK+.25, collection)
        conductor.data.materials.append(solder)
        start = Vector(wire.data.splines[0].points[0].co[:3])
        # Approach the component face with a short straight stripped tip. The
        # staggered lateral runs stay clear of each other and the USB end.
        x_lane = 34.95 + .15*i
        y_lane = 11.6 + i*.78
        depth = -9.50 - i*.72
        button_run = depth + 1.0
        y_turn = 40.25 - .8*i
        joint = matrix @ Vector((x, FRONT-.88,z))
        approach = matrix @ Vector((x, FRONT-1.5,z))
        rounded_polyline(wire, [start,(start.x,start.y,-4),(start.x,y_lane,button_run),
                         (start.x+(2.8 if start.x<33 else -2.8),y_lane+1.4,button_run),
                         (x_lane,17.85+.16*i,button_run),(x_lane,27,depth),
                         (x_lane,y_turn,depth+.5),(x,y_turn,depth+.5),
                         (x,42.6,-13.0),approach,joint])
        wire['Termination'] = conductor.name


def reprofile_usb(jacket):
    # A pair of tangential circular arcs connects the tilted plug to the
    # original straight shoulder passage. Solve the common centerline radius.
    points = jacket.data.splines[0].bezier_points
    start = pose() @ points[0].co.copy()
    end = Vector((35.54,50.4,3.125))
    run, rise = end.y-start.y, end.z-start.z
    sa,ca = math.sin(TILT),math.cos(TILT)
    a = run*run+rise*rise
    b = 2*(run*sa - rise*(1+ca))
    c = 2*(ca-1)
    radius = 2*a/(-b + math.sqrt(b*b-4*a*c))
    peak = math.asin(.5*(run/radius+sa))
    mid = start + Vector((0,radius*(math.sin(peak)-sa),radius*(ca-math.cos(peak))))
    along = lambda angle: Vector((0,math.cos(angle),math.sin(angle)))
    h1 = 4*radius*math.tan((peak-TILT)/4)/3
    h2 = 4*radius*math.tan(peak/4)/3
    tangent = Vector((0,1,0))
    tail = points[3].co.copy()
    for bp,coord,left,right in zip(points, (start,mid,end,tail),
            (start-h1*along(TILT),mid-h1*along(peak),end-h2*tangent,tail-(tail-end)/3),
            (start+h1*along(TILT),mid+h2*along(peak),end+(tail-end)/3,points[3].handle_right.copy())):
        bp.handle_left_type = bp.handle_right_type = 'FREE'
        bp.co, bp.handle_left, bp.handle_right = coord,left,right
    del jacket['Nominal inner bend radius (mm)']
    jacket['Internal centerline bend radius (mm)'] = round(radius,3)
    jacket['Cable routing'] = 'Tilted board-end plug to the shoulder via two tangent arcs; straight through the outer wall.'
    jacket['Spec'] = '3.0 mm flexible jacket, two internal centerline arcs of %.2f mm radius; check actual cable.' % radius


def apply():
    scene = next(s for s in bpy.data.scenes if s.name.startswith('01'))
    def group(prefix):
        return next(c for c in scene.collection.children if c.name.startswith(prefix))
    board_group, cables, wires = group('08 '), group('08b'), group('09 ')
    board = next(o for o in board_group.objects if o.name.startswith('DevKitC V4 |'))
    pin = next(o for o in board_group.objects if 'through header pin' in o.name)
    plating = pin.data.materials[0]
    solder = next(o for o in group('04b').objects if ' solder' in o.name).data.materials[0]
    for obj in list(board_group.objects):
        if any(key in obj.name for key in ('through header pin','male spacer','right-angle socket','right angle terminal')):
            bpy.data.objects.remove(obj, do_unlink=True)
    drill_and_plate(board, board_group, plating)
    solder_wires(board_group, wires, solder)
    matrix = pose()
    for obj in [*board_group.objects,
                *(o for o in group('03 ').objects if o.name.startswith('PCB preload pad')),
                *(o for o in cables.objects if o.type=='MESH')]:
        obj.matrix_world = matrix @ obj.matrix_world
    reprofile_usb(next(o for o in cables.objects if o.type=='CURVE'))
    board['Board datums'] = 'Center X 3.07, Y 40.4, Z -2.4 mm; +28 degrees about the USB insertion axis X.'
    board['RF keepout'] = 'WROOM antenna end is free of added wires and clamps. Confirm RF performance in the prototype.'
    board['Removal'] = 'Unplug host, open lid and release USB cable. Unplug along +X. Lift board and shoes with soldered leads attached; full separation requires desoldering or disconnecting remote ends.'
    bpy.context.view_layer.update()
