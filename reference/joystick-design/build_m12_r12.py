import math
from itertools import combinations
from pathlib import Path
import bpy, bmesh
from mathutils import Matrix, Vector

out = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = '01 Assembled'
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = .001
scene.unit_settings.length_unit = 'MILLIMETERS'

def mat(name, rgb):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, 1)
    return m

upper = mat('Deep petrol', (.075, .33, .34))
lower = mat('Graphite', (.045, .075, .105))
black = mat('Switch housing', (.045, .056, .068))
metal = mat('Nickel hardware', (.62, .68, .71))
blue = mat('Direction • ice blue', (.33, .73, .89))
red = mat('B • coral', (.89, .28, .27))
green = mat('A • mint', (.26, .76, .54))
yellow = mat('Y • amber', (.95, .66, .22))
purple = mat('X • lavender', (.59, .50, .83))
white = mat('Neutral ivory', (.83, .87, .82))
pcb = mat('PCB soldermask', (.045, .31, .18))
gold = mat('Pin contacts', (.82, .54, .21))
wire = mat('Signal wire', (.74, .36, .16))
ground = mat('Ground wire', (.17, .32, .51))

def material(obj, m):
    obj.data.materials.append(m)
    return obj

def move(obj, group):
    for c in list(obj.users_collection): c.objects.unlink(obj)
    group.objects.link(obj)

def collection(name):
    c = bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c

top_group, base_group, board_group, buttons_group, wire_group, cable_group, plug_group = [
    collection(name) for name in ('Top shell', 'Back shell', 'ESP32 DevKitC V4 reference', '11 panel switches', 'Representative wire routing', 'Direct USB data cable', 'Silicone snap-in plugs')
]

def cub(name, center, size, m=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    o = bpy.context.object
    o.name = name
    o.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if m: material(o,m)
    return o

def cyl(name, x, y, low, high, radius, m=None, n=64):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=radius, depth=high-low, location=(x,y,(high+low)/2))
    o=bpy.context.object
    o.name=name
    if m: material(o,m)
    if n>12:
        for face in o.data.polygons: face.use_smooth = len(face.vertices)==4
    return o

def recalc(mesh):
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

# Right-hand silhouette from the USB wall around the flared palm wing.
# The center bridge follows the two circular boot seats.
right = [
    (0,53), (28,53), (47,53), (57,53), (66,53),
    (73.4,52.1), (79.3,49.7), (84.3,45.2), (87.4,38.6), (88.5,31),
    (89,21), (89,12), (88,2), (86,-8), (84.3,-17.5),
    (81.2,-24.5), (80,-30), (81.5,-35), (85.4,-41), (89.6,-48.7),
    (91.8,-55.5), (91.4,-61.7), (88.4,-67.1), (82.9,-70.8),
    (76.2,-71.5), (69.7,-69.9), (64.0,-65.9), (58.1,-59.2),
    (52.0,-52.6), (46.3,-49.4), (41.5,-50.7), (36.8,-56.3),
    (31.1,-60.5), (25.3,-62.1), (19.0,-62.1), (12.5,-60.0),
    (6.2,-57.2), (0,-56.3)
]
controls=[Vector(v) for v in right+[(-x,y) for x,y in reversed(right[1:-1])]]
profile=[]
for i,p in enumerate(controls):
    a,b,c,d=[controls[(i+j)%len(controls)] for j in (-1,0,1,2)]
    for k in range(8):
        u=k/8
        profile.append(.5*(2*b+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u*u*u))
inward=[]
for i in range(len(profile)):
    tangent=(profile[(i+1)%len(profile)]-profile[i-1]).normalized()
    inward.append(Vector((tangent.y,-tangent.x)))

def smooth_interval(value,lo,hi):
    t=min(1.,max(0.,(value-lo)/(hi-lo)))
    return t*t*(3.-2.*t)

def roll_palm_tips(mesh):
    # Add cross sections before lowering the palm deck and lifting the base.
    # The four housing screws, PCB mounting lands, M12 area and the locating
    # step along the seam all stay on their original rigid Z datums.
    bm=bmesh.new()
    bm.from_mesh(mesh)
    for y in (-42.5,-45.5,-49.,-52.5,-56.0,-59.5,-63.,-66.5,-70.):
        geom=list(bm.verts)+list(bm.edges)+list(bm.faces)
        bmesh.ops.bisect_plane(bm,geom=geom,dist=.00001,plane_co=(0,y,0),plane_no=(0,1,0))
    for xabs in (43.,47.,51.,55.,59.,63.,69.,77.,84.):
        for x in (-xabs,xabs):
            geom=list(bm.verts)+list(bm.edges)+list(bm.faces)
            bmesh.ops.bisect_plane(bm,geom=geom,dist=.00001,plane_co=(x,0,0),plane_no=(1,0,0))
    for v in bm.verts:
        x,y,z=v.co
        longitudinal=smooth_interval(-y,42.5,71.)
        across=smooth_interval(abs(x),43.,62.)
        # Broad transverse crown. The outside of each wing rolls an extra
        # 0.5 mm to keep the contact edge down and away from the fingers.
        crown=smooth_interval(abs(x),69.,91.)
        w=longitudinal*across
        if z>5.7:
            # Both sides of the palm deck slope together. The inner skin
            # drops by up to 1.90; the outer skin by up to 3.85 mm.
            inner_drop=1.90*min(1.,(z-5.7)/3.1)
            outside=max(0.,(z-8.8)/4.2)
            v.co.z-=(inner_drop+(1.45+.50*crown)*outside)*w
        elif z< -4.5:
            # The floor and its outer face move by the same amount, keeping
            # the nominal 2.6-mm grip floor through the tapered palm ends.
            v.co.z+=3.80*w*min(1.,(-4.5-z)/9.5)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()

def shell(name,rings,m,group):
    n=len(profile)
    points=[(*tuple(p+d*v),z) for d,z in rings for p,v in zip(profile,inward)]
    faces=[tuple(reversed(range(n)))]
    for j in range(len(rings)-1):
        for i in range(n):
            a=j*n+i
            b=j*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
    faces.append(tuple(range((len(rings)-1)*n,len(rings)*n)))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(points,[],faces)
    mesh.update()
    roll_palm_tips(mesh)
    recalc(mesh)
    o=bpy.data.objects.new(name,mesh)
    group.objects.link(o)
    material(o,m)
    for p in mesh.polygons: p.use_smooth=len(p.vertices)==4
    return o

def boolean(o,other,operation='DIFFERENCE'):
    bpy.context.view_layer.objects.active=o
    modifier=o.modifiers.new(operation,'BOOLEAN')
    modifier.operation=operation
    modifier.solver='EXACT'
    modifier.object=other
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.data.objects.remove(other,do_unlink=True)

def grouped_boolean(o, tools, operation='DIFFERENCE'):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in tools: obj.select_set(True)
    bpy.context.view_layer.objects.active=tools[0]
    bpy.ops.object.join()
    boolean(o,tools[0],operation)

# Each shell is one solid. The step on the bottom locates inside the upper shell.
top=shell('Top shell | integral 19-bore deck',[(8,13),(5.6,12.80),(3.6,12.10),(1.9,10.95),(.7,9.35),(0,7),(0,3.25),(2.5,3.25),(2.5,6.4),(3.4,7.5),(6.6,8.8)],upper,top_group)
base=shell('Back shell | locating lip',[(7.0,-18.8),(4.75,-18.45),(2.80,-17.50),(1.27,-15.85),(.40,-13.50),(0,-9.8),(0,3.),(2.83,3.),(2.83,5.6),(4.16,5.6),(4.16,-9.8),(4.7,-12.8),(6.1,-15.5),(7,-16.2)],lower,base_group)

# All button positions are derived from the center of the START key.
CENTER_Y = 8.0
CENTER_KEY_PITCH = 18.5
KEY_RADIUS = 13.25
# The inner direction/action keys are two utility-key pitches from START.
CLUSTER_X = 2 * CENTER_KEY_PITCH + KEY_RADIUS
ACCESSORY_ROW_OFFSET = 16.0
accessory_row_y = (CENTER_Y + ACCESSORY_ROW_OFFSET, CENTER_Y, CENTER_Y - ACCESSORY_ROW_OFFSET)

# Three positions in the upper-right quadrant, ordered center to edge.
upper_right = ((0.5 * CENTER_KEY_PITCH, ACCESSORY_ROW_OFFSET),
               (1.5 * CENTER_KEY_PITCH, ACCESSORY_ROW_OFFSET),
               (CLUSTER_X, KEY_RADIUS))
upper_offsets = [(-x, dy) for x, dy in reversed(upper_right)] + list(upper_right)
middle_right = (CENTER_KEY_PITCH, CLUSTER_X-KEY_RADIUS, CLUSTER_X+KEY_RADIUS)
middle_x = tuple(-x for x in reversed(middle_right)) + (0.0,) + middle_right
row_offsets = (upper_offsets, [(x, 0.0) for x in middle_x],
               [(x, -dy) for x, dy in upper_offsets])
HOLE_RADIUS=6.15
# Socket labels use the new six / seven / six numbering.
layout = {
    (0,0): ('UP',blue,'↑'),       (2,0): ('DOWN',blue,'↓'),
    (1,0): ('LEFT',blue,'←'),     (1,1): ('RIGHT',blue,'→'),
    (0,5): ('Y',yellow,'Y'),      (2,5): ('A',green,'A'),
    (1,5): ('X',purple,'X'),      (1,6): ('B',red,'B'),
    (1,2): ('SELECT',white,'SELECT'), (1,3): ('START',white,'START'),
    (1,4): ('MODE',white,'MODE'),
}
grid = {(row, col): (x, CENTER_Y + dy)
        for row, offsets in enumerate(row_offsets)
        for col, (x, dy) in enumerate(offsets)}
keys=[(name,*grid[slot],m,glyph) for slot,(name,m,glyph) in layout.items()]
empty_slots=[slot for slot in sorted(grid) if slot not in layout]
# Pair the shoulder-side and palm-side fasteners across the remaining deck.
mounts = [(-73.5, 30.0), (73.5, 30.0), (-63.0, -37.5), (63.0, -37.5)]
def rounded_prism(name,width,depth,r,z0,z1,m=None):
    points=[]
    for sx,sy,start in [(1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)]:
        for j in range(13):
            angle=math.radians(start+j*7.5)
            points.append((sx*(width/2-r)+r*math.cos(angle),CENTER_Y+sy*(depth/2-r)+r*math.sin(angle)))
    n=len(points)
    faces=[tuple(reversed(range(n))),tuple(range(n,n*2))]
    faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([(x,y,z) for z in (z0,z1) for x,y in points],[],faces)
    mesh.update()
    recalc(mesh)
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    if m: material(obj,m)
    return obj

# Machine the cavity side of the intact molded deck, maintaining the
# purchased M12 clamp thickness of 2.6 mm between z=10.4 and z=13.
# Leave 2.2 mm beyond the straight Ø16.6 socket envelope on either side.
deck_pocket_width = 2 * (max(abs(x) for x, y in grid.values()) + 10.5)
boolean(top, rounded_prism('Internal M12 seat relief', deck_pocket_width, 55.5, 6., 7., 10.4))
grouped_boolean(top, [
    cyl('Integral Ø12.3 mounting bore',x,y,7.,15.,HOLE_RADIUS)
    for x,y in grid.values()
])
# Keep both full-span ribs beyond the outer rows, outside every washer and socket.
rib_centers_y = (accessory_row_y[2] - 10.0, accessory_row_y[0] + 10.0)
rib_width = 1.5
for rib_y in rib_centers_y:
    rib=cub('Deck cross rib', (0,rib_y,9.12),(deck_pocket_width + 3.0,rib_width,2.68))
    bevel=rib.modifiers.new('Rounded rib edges','BEVEL')
    bevel.width=.45
    bevel.segments=3
    bpy.context.view_layer.objects.active=rib
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    boolean(top,rib,'UNION')
AXIS_PITCH = 44.0  # mm; nominal for the photographed twin-stick daughterboard
STICK_Y = -40.0
joystick_centers = [(-AXIS_PITCH/2, STICK_Y), (AXIS_PITCH/2, STICK_Y)]
grouped_boolean(top,[cyl('Ø24 joystick aperture',x,y,6.1,16,12.0,n=96)
                     for x,y in joystick_centers])
shoulder_sites = [('L shoulder', -55.5, blue), ('R shoulder', 55.5, red)]
shoulder_y=53.75
shoulder_z=-6.65
shoulder_rotation=Matrix.Rotation(-math.pi/2,4,'X')
shoulder_group=collection('2 M12 shoulder buttons')

def shoulder_transform(x):
    return Matrix.Translation((x,shoulder_y-13,shoulder_z)) @ shoulder_rotation

def shoulder_cylinder(name,x,z0,z1,r):
    piece=cyl(name,0,0,z0,z1,r)
    piece.matrix_world=shoulder_transform(x) @ piece.matrix_world
    return piece

grouped_boolean(base,[shoulder_cylinder('Shoulder flat seat',x,11.15,13,9.22)
                      for _,x,_ in shoulder_sites],'UNION')
grouped_boolean(base,[shoulder_cylinder('Ø12.3 shoulder mounting hole',x,7.5,15,6.15)
                      for _,x,_ in shoulder_sites])
grouped_boolean(base,[shoulder_cylinder('Rear nut recess',x,3.9,10.4,9.10)
                      for _,x,_ in shoulder_sites])
# The official carrier and the WROOM antenna have different outlines.
# The long axis is X; the populated face and native Micro-B point toward -Y
# and +X respectively. The standard 2×19 male headers project toward +Y.
esp_x0, esp_x1 = -21.06, 27.20
esp_y = 36.15
esp_front, esp_back = esp_y-.80, esp_y+.80
esp_z0, esp_z1 = -16.50, 11.44
esp_z = (esp_z0+esp_z1)/2
esp_pins_x = [esp_x1-1.29-i*2.54 for i in range(19)]
esp_rows_z = [esp_z-12.70, esp_z+12.70]
shoe_z = -12.98

def esp_box(name, center, size, finish=None, group=None, bevel=0.):
    item = cub(name, center, size, finish)
    if bevel:
        mod = item.modifiers.new('Edge radius', 'BEVEL')
        mod.width = bevel
        mod.segments = 4
        bpy.context.view_layer.objects.active = item
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if group:
        move(item, group)
    return item

# Two radiused shoulder-wall notches meet at the parting line. The lower
# tool is open towards +Z, including through the taller registration lip.
# The upper and lower inner faces are at different Y on the stepped joint.
pass_x, pass_z = 35.54, 3.125
pass_radius, mouth_round = 2.10, .80
jacket_radius = 1.50
def passage_tool(inner_y, lower_half):
    # Each axial section is a circle or an open-topped U extended above the lip.
    # Quarter-circle entry and exit profiles blend the bore into each wall face.
    throat_end = 53. - mouth_round
    start=[(inner_y-3.0,pass_radius+mouth_round)]
    for i in range(13):
        a=math.pi*i/24.
        start.append((inner_y+mouth_round*(1.-math.cos(a)),
                      pass_radius+mouth_round*(1.-math.sin(a))))
    end=[(throat_end+mouth_round*math.sin(math.pi*i/24.),
          pass_radius+mouth_round*(1.-math.cos(math.pi*i/24.))) for i in range(13)]
    stations=start+end+[(56.,pass_radius+mouth_round)]
    def section(r):
        if lower_half:
            arc=[(r*math.cos(math.pi+i*math.pi/64.),r*math.sin(math.pi+i*math.pi/64.)) for i in range(65)]
            return arc+[(r,8.),(-r,8.)]
        return [(r*math.cos(i*math.tau/128.),r*math.sin(i*math.tau/128.)) for i in range(128)]
    pts=[(pass_x+x,y,pass_z+z) for y,r in stations for x,z in section(r)]
    n=len(section(pass_radius))
    count=len(stations)
    faces=[tuple(reversed(range(n))),tuple(range((count-1)*n,count*n))]
    faces.extend((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i)
                 for j in range(count-1) for i in range(n))
    mesh=bpy.data.meshes.new('Split passage cutter')
    mesh.from_pydata(pts,[],faces)
    mesh.update()
    recalc(mesh)
    o=bpy.data.objects.new(mesh.name,mesh)
    scene.collection.objects.link(o)
    return o
boolean(base, passage_tool(48.84, True))
boolean(top, passage_tool(50.50, False))

# The PCB drops into the housing with its two soft end shoes. Guide pockets
# for the projecting shoe tabs lie beyond both ends of the 2.54 mm headers.
# Opening all four pockets on the extraction side permits a straight lift.
for sign, edge_x in ((-1,esp_x0),(1,esp_x1)):
    boolean(base, esp_box('Open shoe guide', (edge_x+sign*3.05,esp_y,-14.45),
                          (5.50,7.10,5.0),bevel=.36),'UNION')
    boolean(base, esp_box('Upward-open shoe keyway',(edge_x+sign*.72,esp_y,-8.03),
                          (7.12,3.95,11.60)))
# The header plastic is nearly flush with both long board edges. Only the
# narrow FR4 edge bears on the floor. Each adjacent header has a deeper relief.
boolean(base, cub('Lower bare-edge datum',(3.07,esp_y,-14.03),(49.08,2.16,4.94)))
boolean(base, cub('Lower header well',(3.07,40.41,-7.00),(49.40,6.97,19.45)))
boolean(base, cub('Lower socket well',(8.13,43.35,-7.00),(38.82,8.39,19.45)))
boolean(base, cub('Lower solder-tail clearance',(3.07,34.72,-9.60),(49.40,1.30,14.20)))
boolean(top,cub('Upper bare-edge foam pocket',(3.07,esp_y,9.70),(49.08,2.20,4.02)))
boolean(top,cub('Upper male spacer clearance',(3.07,38.16,8.35),(49.40,3.08,6.68)))
boolean(top,cub('Upper pin tip clearance',(3.07,42.56,8.00),(49.40,6.40,5.58)))
boolean(top,cub('Upper socket clearance',(8.13,43.43,8.20),(38.82,8.00,6.77)))
boolean(top,cub('Upper solder-tail clearance',(3.07,34.79,8.35),(49.40,1.30,6.68)))

board_preload_pads=[]
for x in (-9.,13.):
    pad=esp_box('PCB preload pad | silicone foam',(x,esp_y,11.575),(6.,1.2,.27),black,top_group,.04)
    pad['Free thickness (mm)']=.40
    pad['Closed thickness (mm)']=.27
    board_preload_pads.append(pad)

grouped_boolean(top,[cyl('Upper screw tower',x,y,-4.0,11.1,3.85) for x,y in mounts],'UNION')
grouped_boolean(top,[cyl('M2.5 pilot',x,y,-4.4,6.5,1.03,n=40) for x,y in mounts])
grouped_boolean(base,[cyl('Lower screw tower',x,y,-17.35,-4.25,3.7) for x,y in mounts],'UNION')
grouped_boolean(base,[cyl('M2.5 pass-through',x,y,-20.,-3.7,1.45,n=40) for x,y in mounts])
grouped_boolean(base,[cyl('Screw head counterbore',x,y,-21.,-15.5,2.65,n=48) for x,y in mounts])


def label(name, value, at, size, group, m):
    data=bpy.data.curves.new(name,'FONT')
    data.body=value
    data.align_x='CENTER'
    data.align_y='CENTER'
    data.size=size
    data.extrude=.012
    obj=bpy.data.objects.new(name,data)
    group.objects.link(obj)
    obj.location=at
    material(obj,m)

# Dimensions are in millimeters. The mounting shoulder is the Z=13 datum.
# Profiles are reconstructed from the drawing and product photos.
def turned(name, profile, finish, radial=96, closed=False, smooth=True):
    pts=[(r*math.cos(i*2*math.pi/radial), r*math.sin(i*2*math.pi/radial),z)
         for r,z in profile for i in range(radial)]
    faces=[]
    count=len(profile)
    for j in range(count if closed else count-1):
        k=(j+1)%count
        for i in range(radial):
            nxt=(i+1)%radial
            faces.append((j*radial+i,j*radial+nxt,k*radial+nxt,k*radial+i))
    if not closed:
        faces.extend([tuple(reversed(range(radial))),tuple(range((count-1)*radial,count*radial))])
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(pts,[],faces)
    mesh.update()
    recalc(mesh)
    if smooth:
        for face in mesh.polygons: face.use_smooth=len(face.vertices)==4
    mesh.materials.append(finish)
    return mesh

def thread_mesh():
    n,steps=112,92
    points=[]
    for j in range(steps+1):
        z=6.40+6.60*j/steps
        ramp=min(1,(z-6.40)/.32,(13-z)/.32)
        for i in range(n):
            t=i/n
            phase=((z-6.4)/.75-t)%1
            crest=max(0,min(1,(.40-abs(phase-.5))/.23))
            r=5.68+.32*crest*ramp
            points.append((r*math.cos(t*math.tau),r*math.sin(t*math.tau),z))
    faces=[tuple(reversed(range(n)))]
    faces.extend((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i)
                 for j in range(steps) for i in range(n))
    faces.append(tuple(range(steps*n,(steps+1)*n)))
    mesh=bpy.data.meshes.new('M12 × 0.75 thread')
    mesh.from_pydata(points,[],faces)
    mesh.update()
    recalc(mesh)
    mesh.materials.append(black)
    for f in mesh.polygons: f.use_smooth=len(f.vertices)==4
    return mesh

def part(group,name,data,location):
    obj=bpy.data.objects.new(name,data)
    group.objects.link(obj)
    obj.location=location
    return obj

# M2.5 × 20 case screw; the 2.5-mm-high head sits 0.8 mm inside the
# outer bottom plane. The blind pilot extends 2 mm beyond the nominal tip.
screw_profile = [(2.00, -18.0), (2.25, -17.76), (2.25, -15.66),
                 (2.11, -15.50), (1.25, -15.50), (1.25, 4.24), (1.02, 4.5)]
housing_screw_mesh = turned('M2.5 × 20 socket-head reference', screw_profile, metal, radial=64)
first_screw = part(base_group, 'Case fixing 1 | M2.5 × 20', housing_screw_mesh, (0, 0, 0))
boolean(first_screw, cyl('2 mm hex drive', 0, 0, -18.5, -16.72, 1.155, n=6))
first_screw.location = (*mounts[0], 0)
case_screws = [first_screw]
for screw_index, (x, y) in enumerate(mounts[1:], 2):
    case_screws.append(part(base_group, f'Case fixing {screw_index} | M2.5 × 20',
                            first_screw.data, (x, y, 0)))

bezel_mesh=turned('Black bezel Ø17.5',[(5.9,13),(8.60,13),(8.75,13.18),(8.75,15.36),
         (8.68,15.63),(8.40,16.32),(8.04,17.02),(7.59,17.73),(7.16,18.28),
         (6.98,18.48),(6.32,18.52),(6.08,18.40),(5.99,18.16),(5.99,14.25)],black,closed=True)
cap_mesh=turned('Domed moving cap',[(5.52,15.2),(5.85,15.4),(5.89,18.57),
         (5.87,18.84),(5.73,19.17),(5.44,19.60),(4.95,20.06),(4.30,20.46),
         (3.47,20.77),(2.47,20.97),(1.22,21.07),(.09,21.10)],blue)
thread=thread_mesh()
spacer_mesh=turned('Rear insulating body',[(3.50,3.10),(4.46,3.10),(4.77,3.35),
          (4.77,3.88),(5.17,3.88),(5.38,4.12),(5.38,6.02),(5.67,6.27),(5.68,6.61)],black)
nut_mesh=turned('Chamfered hex nut',[(6.20,7.79),(7.45,7.79),(7.95,8.02),
        (7.95,9.61),(7.46,9.86),(6.20,9.86)],metal,radial=6,closed=True,smooth=False)
# The hex outer is modeled separately from its round clear bore.
tmp=part(buttons_group,'nut template',nut_mesh,(0,0,0))
boolean(tmp,cyl('Bore',0,0,7.4,10.1,5.94,n=64))
nut_mesh=tmp.data
bpy.data.objects.remove(tmp,do_unlink=True)
washer_mesh=turned('Contact washer',[(6.03,9.86),(7.40,9.86),(7.57,9.97),
                      (7.57,10.28),(7.43,10.40),(6.03,10.40)],metal,closed=True)
tab=cub('Terminal pattern',(0,0,0),(.5,2.8,3.6),metal)
# Round the stamped edges, then open the solder eyelet.
bpy.context.view_layer.objects.active=tab
edge=tab.modifiers.new('Stamped edge','BEVEL')
edge.width=.16
edge.segments=3
bpy.ops.object.modifier_apply(modifier=edge.name)
tool=cub('Eyelet',(0,0,-.58),(1.3,1.12,1.22))
bpy.context.view_layer.objects.active=tool
edge=tool.modifiers.new('Rounded slot','BEVEL')
edge.width=.20
edge.segments=4
bpy.ops.object.modifier_apply(modifier=edge.name)
boolean(tab,tool)
tab_mesh=tab.data
bpy.data.objects.remove(tab,do_unlink=True)

cap_meshes={}
for name,x,y,color,glyph in keys:
    color=white if name=='X' else color
    if color.name not in cap_meshes:
        mesh=cap_mesh.copy()
        mesh.materials.clear()
        mesh.materials.append(color)
        cap_meshes[color.name]=mesh
    for title,data in [('bezel',bezel_mesh),('moving cap',cap_meshes[color.name]),
                       ('thread M12 × 0.75',thread),('base',spacer_mesh),
                       ('washer',washer_mesh),('nut',nut_mesh)]:
        part(buttons_group,name+' • '+title,data,(x,y,0))
    for shift in (-2.3,2.3):
        part(buttons_group,name+' • solder terminal',tab_mesh,(x+shift,y,1.30))

for name,x,color in shoulder_sites:
    transform=shoulder_transform(x)
    switch_parts=[('bezel',bezel_mesh,(0,0,0)),('moving cap',cap_meshes[color.name],(0,0,0)),
                  ('thread',thread,(0,0,0)),('base',spacer_mesh,(0,0,0)),
                  ('washer',washer_mesh,(0,0,0)),('nut',nut_mesh,(0,0,0))]
    switch_parts.extend(('solder terminal',tab_mesh,(shift,0,1.30)) for shift in (-2.3,2.3))
    for title,data,offset in switch_parts:
        obj=part(shoulder_group,name+' • '+title,data,(0,0,0))
        obj.matrix_world=transform @ Matrix.Translation(offset)

# Silicone plug reference. The front flange covers the hole and the tapered
# rear bead compresses through it. Match the physical plug to panel thickness.
rubber=mat('Matte black silicone plug',(.075,.083,.086))
plug_profile=[(4.40,7.80),(4.60,7.84),(5.06,8.03),(5.88,8.78),
              (6.48,9.60),(6.54,9.88),(6.35,10.00),(6.05,10.23),
              (6.02,12.93),(7.25,13.00),(7.44,13.09),(7.46,13.34),
              (7.42,13.43),(7.32,13.48)]
plug_mesh=turned('Flat solid silicone snap-in plug',plug_profile,rubber)
for slot in empty_slots:
    x,y=grid[slot]
    name=f'Plug R{slot[0]+1} C{slot[1]+1}'
    part(plug_group,name,plug_mesh,(x,y,0))


joysticks=collection('2 optional lower joystick envelopes')
axis_cap=turned('Thumbstick cap reference',[(4.3,12.9),(8.2,14),(9.4,16.3),
                (9.6,17.3),(8.95,18.6),(7.5,19.4),(4.5,19.5),(.08,19.55)],black)
for i,(x,y) in enumerate(joystick_centers,1):
    part(joysticks,f'Analog {i} • thumb cap reference',axis_cap,(x,y,0))
    move(cyl('Analog shaft envelope',x,y,5.5,17.4,2.7,metal),joysticks)

# Official DevKitC V4 drawing: the 48.26 × 27.94 carrier ends at the
# WROOM antenna. The 18-mm-wide module projects beyond it by 6.04 mm.
carrier=esp_box('DevKitC V4 | 48.26 × 27.94 mm PCB',(3.07,esp_y,esp_z),(48.26,1.6,27.94),pcb,board_group)
carrier['Drawing']='https://dl.espressif.com/dl/schematics/esp32_devkitc_v4_dimensions.pdf'
carrier['Board datums']='Bare bottom edge Z -16.50, top edge Z 11.44; solder tail side -Y.'
carrier['RF keepout']='15 mm outward from the projecting antenna tip: no extra hardware; header sockets and lead terminations confined to the USB end. RF performance requires measurement.'
carrier['Removal']='Unplug host, open lid, lift the lead out of its drop-in slot, unplug Micro-B along +X, then lift board and both shoes along +Z.'
module_pcb=esp_box('WROOM-32D | module substrate',(-13.98,esp_front-.36,esp_z),(26.24,.72,18.),pcb,board_group,.05)
esp_box('WROOM | RF shield',(-11.07,esp_front-1.76,esp_z),(19.76,2.08,17.4),metal,board_group,.28)
# A visible top-view RF trace marks the protruding antenna; no metal clamps
# or USB cable conductors cross this end zone.
rf_x=esp_x0
for k in range(4):
    esa=esp_box('WROOM | antenna meander',(rf_x-2.7,esp_front-.74,esp_z-5.4+k*3.25),
                (4.25,.05,.44),gold,board_group)
    if k<3:
        esp_box('WROOM | antenna bridge',(rf_x-2.7+(-1)**k*1.9,esp_front-.74,esp_z-3.77+k*3.25),
                (.44,.05,3.25),gold,board_group)
esp_box('CP2102 | USB-to-UART reference',(15.1,esp_front-.61,esp_z),(5.2,1.22,5.2),black,board_group,.18)
esp_box('3V3 regulator reference',(4.7,esp_front-.84,esp_z+2.35),(6.75,1.68,5.64),black,board_group,.21)
for text_,zoff in [('EN',7.55),('BOOT',-7.55)]:
    esp_box('DevKitC | '+text_+' switch',(23.3,esp_front-.9,esp_z+zoff),(4.55,1.8,3.55),metal,board_group,.15)
    esp_box('DevKitC | '+text_+' actuator',(23.5,esp_front-1.90,esp_z+zoff),(2.9,.65,2.3),black,board_group,.15)

# The male spacer and actual long pins run toward the shoulder wall; their
# short solder ends are visible on the component face. Right-angle female
# strip connectors are installed before seating the board. Their tails turn
# toward the center of the board, with no axial plug stroke inside the shell.
pin_mat=gold
header_receivers=[]
header_tails={}
for row,z in enumerate(esp_rows_z):
    esp_box('DevKitC | 19-pin male spacer',(3.05,esp_back+1.25,z),(48.14,2.50,2.44),black,board_group,.08)
    # Fifteen USB-side positions of each row carry added sockets.
    # The antenna-side male pins are intact and accessible outside the shell.
    socket=esp_box('Harness | 15-way right-angle socket',(8.13,43.27,z),(38.02,7.58,2.46),black,board_group,.13)
    holes=[]
    for pin_no,x in enumerate(esp_pins_x):
        esp_box('DevKitC | through header pin',(x,39.91,z),(.64,11.06,.64),gold,board_group)
        if pin_no<15:
            holes.append(cub('Terminal cavity',(x,42.51,z),(.96,6.52,.96)))
            direction=1 if row==0 else -1
            esp_box('Harness | right angle terminal',(x,46.74,z+direction*2.04),(.55,.52,3.76),gold,board_group)
            header_tails[(row,pin_no)]=(x,46.74,z+direction*3.91)
    grouped_boolean(socket,holes)
    header_receivers.append(socket)
# Independent nonconductive TPU shoes fit over exposed, unplated short edge
# segments 1.25 mm below the antenna plane and clear of both button packages.
board_shoes=[]
for name,sign,edge_x in [('L',-1,esp_x0),('R',1,esp_x1)]:
    shoe=esp_box('Edge shoe '+name+' | TPU',(edge_x+sign*1.28,esp_y,shoe_z),(5.34,3.52,1.48),black,board_group,.14)
    boolean(shoe,cub('Short edge grip',(edge_x-sign*1.2,esp_y,shoe_z),(2.48,1.60,2.15)))
    shoe['Nominal envelope mm']=[5.34,3.52,1.48]
    shoe['Grip slot (mm)']=1.60
    board_shoes.append(shoe)

# The DevKit carries the single native receptacle.
native_y,native_z=esp_front-1.45,esp_z
native=esp_box('DevKitC | Micro-B shield',(25.08,native_y,native_z),(5.96,2.90,7.8),metal,board_group,.14)
boolean(native, cub('Native Micro-B interior',(27.24,native_y,native_z),(4.20,2.06,6.90)))
esp_box('DevKitC | Micro-B tongue',(26.10,native_y-.22,native_z),(2.0,.42,5.10),black,board_group,.08)
# A compact right-angle cable connector mates with the native USB shell.
plug=esp_box('Right-angle Micro-B | male plug shell',(27.83,native_y,native_z),(3.96,1.84,6.53),metal,cable_group,.11)
boolean(plug,cub('Male tongue recess',(27.83,native_y-.14,native_z),(4.50,1.29,5.35)))
esp_box('Right-angle Micro-B | narrow molded neck',(31.28,native_y,native_z),(3.12,3.1,7.12),black,cable_group,.38)
esp_box('Right-angle Micro-B | overmold',(34.94,native_y+.18,native_z),(4.81,5.67,8.90),black,cable_group,.72)


def esp_lead(group,name,coords,finish,r):
    d=bpy.data.curves.new(name,'CURVE')
    d.dimensions='3D';d.resolution_u=10;d.bevel_depth=r;d.bevel_resolution=4
    d.use_fill_caps=True
    line=d.splines.new('BEZIER')
    line.bezier_points.add(len(coords)-1)
    for bp,pt in zip(line.bezier_points,coords):
        bp.co=pt
        bp.handle_left_type=bp.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,d);group.objects.link(o);material(o,finish)
    return o
# A single full-size USB data lead plugs directly into the DevKit. The cable
# leaves the board-end overmold towards the shoulders. Two tangent circular
# arcs raise the jacket to the parting line; it is straight across both mouths.
# The portion beyond the shoulder wall illustrates the lead continuing to the host.
start=Vector((pass_x,36.35,native_z))
throat_entry=Vector((pass_x,48.70,pass_z))
rise=throat_entry.z-start.z
run=throat_entry.y-start.y
cable_bend_radius=(run*run+rise*rise)/(4.*rise)
angle=2.*math.atan(rise/run)
half=(start+throat_entry)*.5
tail_exit=Vector((pass_x,62.30,pass_z))
tail_end=Vector((58.,97.,-7.0))
usb_cable=esp_lead(cable_group,'Direct Micro-B cable | jacket',
                    [start,half,throat_entry,tail_exit,tail_end],black,jacket_radius)
usb_cable.data.resolution_u=24
ahead=Vector((0.,1.,0.))
incline=Vector((0.,math.cos(angle),math.sin(angle)))
handle=4.*cable_bend_radius*math.tan(angle*.25)/3.
end_tangent=Vector((.65,.67,-.14)).normalized()
handles=[(start-handle*ahead,start+handle*ahead),
         (half-handle*incline,half+handle*incline),
         (throat_entry-handle*ahead,throat_entry+(tail_exit-throat_entry)/3.),
         (tail_exit-(tail_exit-throat_entry)/3.,tail_exit+12.0*ahead),
         (tail_end-16.0*end_tangent,tail_end+4.*end_tangent)]
for bp,(left,right) in zip(usb_cable.data.splines[0].bezier_points,handles):
    bp.handle_left_type=bp.handle_right_type='FREE'
    bp.handle_left=left
    bp.handle_right=right
usb_cable['Cable routing']='One USB data cable; low-profile Micro-B right angle, shoulder-facing lead. Outside segment continues to the host.'
usb_cable['Jacket diameter (mm)']=2*jacket_radius
usb_cable['Nominal inner bend radius (mm)']=round(cable_bend_radius,3)
usb_cable['Passage diameter (mm)']=2*pass_radius
usb_cable['Spec']='Modelled for a 3.0 mm flexible jacket, static bend radius no greater than 8 mm. Verify the purchased right-angle overmold, exit direction and jacket fit.'

# Separate signal and return conductors occupy six successive depth levels.
# Each joins its own bottom-row socket tail, away from the RF end of the board.
def harness_path(name,coords,finish):
    data=bpy.data.curves.new(name,'CURVE')
    data.dimensions='3D'
    data.bevel_depth=.285
    data.bevel_resolution=3
    data.use_fill_caps=True
    points=[Vector(p) for p in coords]
    smooth=[points[0]]
    for a,b,c in zip(points,points[1:],points[2:]):
        ab=(a-b).normalized()
        cb=(c-b).normalized()
        radius=min(1.55,(a-b).length*.30,(c-b).length*.30)
        p=b+radius*ab
        q=b+radius*cb
        for i in range(7):
            t=i/6.
            smooth.append((1-t)**2*p+2*t*(1-t)*b+t*t*q)
    smooth.append(points[-1])
    spl=data.splines.new('POLY')
    spl.points.add(len(smooth)-1)
    for bp,p in zip(spl.points,smooth): bp.co=(*p,1.)
    obj=bpy.data.objects.new(name,data)
    wire_group.objects.link(obj)
    material(obj,finish)
    return obj

gpio_leads=[]
for n,slot in enumerate([(1,1),(1,3),(1,5)]):
    x,y=grid[slot]
    for offset,finish,j in [(-2.3,wire,0),(2.3,ground,1)]:
        index=n*2+j
        z=-9.50-index*.87
        ex,ey,ez=header_tails[(0,2+index)]
        # Stagger approach Y so the ends remain separated as they descend
        # from the contacts. Beyond that point each conductor stays in its layer.
        y_lane=11.6+index*.78
        lead=harness_path('Representative GPIO wire '+str(index+1),[
            (x+offset,y,.05),(x+offset,y,-4.),(x+offset,y_lane,z),
            (x+offset+(2.8 if x<33 else -2.8),y_lane+1.4,z),
            (34.95+index*.12,17.85+.16*index,z),(34.95+index*.12,26.9,z),
            (34.95+index*.12,38.4,z+.55),(30.,42.20+.12*index,z+.55),
            (ex+1.5,42.40+.12*index,z+.55),(ex,44.72,z+.55),(ex,ey,ez)],finish)
        gpio_leads.append(lead)

# Verify that the printed pieces each form one closed, connected mesh.
def validate(obj):
    bm=bmesh.new()
    bm.from_mesh(obj.data)
    bad=sum(not e.is_manifold for e in bm.edges)
    todo=set(bm.verts)
    components=0
    while todo:
        components+=1
        work=[todo.pop()]
        while work:
            for e in work.pop().link_edges:
                for v in e.verts:
                    if v in todo:
                        todo.remove(v)
                        work.append(v)
    volume=bm.calc_volume(signed=True)
    bm.free()
    print(obj.name,'non-manifold edges:',bad,'components:',components,'volume mm³:',round(volume,1),flush=True)
    assert (bad,components)==(0,1) and volume>0

for o in (top,base): validate(o)

assert len(shoulder_group.objects)==16
for _,x,_ in shoulder_sites:
    assert not base.ray_cast((x,56,shoulder_z),(0,-1,0),distance=9)[0]
    assert base.ray_cast((x+7,56,shoulder_z),(0,-1,0),distance=9)[0]
    hit,seat,*_=base.ray_cast((x+7,44,shoulder_z),(0,1,0),distance=10)
    assert hit and abs(seat.y-(shoulder_y-2.6))<.01
    assert abs(x)-8.75>7
print('Two shoulder seats, through holes and USB lateral clearance verified.',flush=True)
for slot,(x,y) in grid.items():
    assert not top.ray_cast((x,y,16),(0,0,-1),distance=12)[0], slot
    # Verify the bore and the 2.6 mm annular seat around every switch.
    for i in range(16):
        a=i*math.tau/16
        dx,dy=math.cos(a),math.sin(a)
        assert not top.ray_cast((x+6.1*dx,y+6.1*dy,16),(0,0,-1),distance=12)[0],slot
        for radius in (6.22,7.95):
            px,py=x+radius*dx,y+radius*dy
            front,z_front,*_=top.ray_cast((px,py,16),(0,0,-1),distance=8)
            back,z_back,*_=top.ray_cast((px,py,6),(0,0,1),distance=9)
            assert front and back and abs(z_front.z-13)<.01 and abs(z_back.z-10.4)<.01,slot
for px,py in ((0,39.0),(0,-22.0),(-70.,19.0),(70.,19.0)):
    hit,point,*_ = top.ray_cast((px,py,16),(0,0,-1),distance=5)
    assert hit and abs(point.z-13)<.01, ('Integral deck perimeter',px,py)
for x,y in joystick_centers:
    assert not top.ray_cast((x,y,15),(0,0,-1),distance=8.7)[0]
    assert top.ray_cast((x+13.5,y,15),(0,0,-1),distance=8.7)[0]
# Additional shaft protection and retainers appear in this revision.
for plug in plug_group.objects:
    x,y,_=plug.location
    for dx,dy in ((0,0),(4,0),(0,4),(-4,0),(0,-4)):
        hit,contact,*_=plug.ray_cast((dx,dy,15),(0,0,-1),distance=2)
        assert hit and abs(contact.z-13.48)<.001, plug.name
validate(next(iter(plug_group.objects)))
assert tuple(map(len, row_offsets)) == (6,7,6)
assert len(grid)==19 and len(buttons_group.objects)>0 and len(plug_group.objects)==8
for y in (accessory_row_y[0], accessory_row_y[2]):
    assert top.ray_cast((middle_x[-1],y,15),(0,0,-1),distance=6)[0]
bezel_diameter = 17.5
smallest_spacing = min(math.dist(p, q) for p, q in combinations(grid.values(), 2))
minimum_bezel_gap = smallest_spacing - bezel_diameter
assert minimum_bezel_gap >= 0.95, ('Adjacent M12 bezel clearance', minimum_bezel_gap)
print('Verified: 3 staggered rows, 19 through-holes, 11 switches and 8 plug positions.',flush=True)
print('Lower shell including registration lip [mm]:',tuple(round(a,2) for a in base.dimensions),flush=True)

# Material values are linear RGB.
def coat(m, rgb, rough=.42, metallic=0):
    m.diffuse_color=(*rgb,1)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*rgb,1)
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metallic
    return m

coat(upper,(.043,.125,.113),.36)
coat(lower,(.032,.046,.048),.46)
coat(black,(.022,.032,.032),.31)
coat(metal,(.55,.59,.57),.26,.78)
coat(blue,(.082,.215,.194),.32)
for tone in (red,green,yellow,purple):
    coat(tone,(.86,.355,.074),.33)
coat(white,(.14,.17,.151),.36)
coat(rubber,(.34,.374,.312),.69)
coat(pcb,(.045,.195,.125),.47)
coat(gold,(.8,.49,.13),.29,.68)
for o in buttons_group.objects:
    if o.name.startswith('X • moving cap'):
        o.data=o.data.copy()
        o.data.materials[0]=yellow
ink=coat(mat('Print  |  warm white',(.87,.88,.76)),(.87,.88,.76),.5)
saffron=coat(mat('Identification  |  saffron',(.95,.39,.057)),(.95,.39,.057),.35)
# Font outlines are converted to mesh so the model has no runtime font dependency.
default_font = bpy.data.curves.new('Font fallback', 'FONT').font
boldfont=(bpy.data.fonts.load('/usr/share/fonts/opentype/urw-base35/NimbusSans-Bold.otf') if Path('/usr/share/fonts/opentype/urw-base35/NimbusSans-Bold.otf').is_file() else default_font)
monofont=(bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf') if Path('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf').is_file() else default_font)
def print_mark(name,value,x,y,z,height,group,m,font,align='LEFT',space=1.0):
    data=bpy.data.curves.new(name,'FONT')
    data.body=value
    data.font=font
    data.size=height
    data.space_character=space
    data.align_x=align
    data.align_y='CENTER'
    ob=bpy.data.objects.new(name,data)
    group.objects.link(ob)
    ob.location=(x,y,z)
    material(ob,m)
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active=ob
    bpy.ops.object.convert(target='MESH')

# The marked face of the WROOM shield points toward the button / palm side.
print_mark('WROOM shield identification','ESP32',-11.07,esp_front-2.84,esp_z,3.05,board_group,black,monofont,'CENTER')
board_group.objects['WROOM shield identification'].rotation_euler.x=math.pi/2

# Place top markings on the horizontal part of the lid.
print_mark('Product makers mark','PlayLink',-57,39.5,13.035,6.6,top_group,ink,boldfont)
print_mark('Series mark','M12   /   R12',62,39.5,13.045,6.1,top_group,ink,boldfont,'RIGHT',1.06)
for i,h in enumerate((2.0,3.5,5.1)):
    stripe=cub('Signal mark',(-64.7+i*1.65,39.0,13.045),(1.02,h,.07),saffron)
    move(stripe,top_group)

"""Article 150570 DIY/clone (组柄) dual-stick daughterboard, photo inference.
Origin between axes, Y toward shoulders, X positive at right on component face.
Board shape is traced on photo 9, with the central notch corroborated in photos
25, 27 and 46. The colored cable threads through that notch and terminates on
the parent board; it is separate from the gray eight-conductor daughter flex.
XY figures are approximate; expect about 1 mm photographic uncertainty.
Potentiometer lug pitch assumed 2.54 mm. Board thickness unmeasured.
"""
ARTICLE = "https://www.gcores.com/articles/150570"
SOLDER_PHOTO = "https://image.gcores.com/9bb86380-133f-44ee-a96a-e801373ca57e.png"
COMPONENT_PHOTO = "https://image.gcores.com/e93725b9-3098-4ed4-8393-c0700daf2bcd.jpg"
SECOND_SOLDER_PHOTO = "https://image.gcores.com/d9f3043d-fd2b-4993-95fd-34b04dc9af4a.jpg"
PITCH_EST_MM = 43.88
SHAFT_CENTERS_MM = [(-AXIS_PITCH / 2, 0), (AXIS_PITCH / 2, 0)]
BOARD_OUTLINE_MM = [
    (39.38, 2.12), (39.23, 6.11), (37.94, 6.62), (35.75, 7.63),
    (33.86, 8.83), (32.17, 10.11), (30.78, 11.68), (29.69, 13.42),
    (28.89, 15.16), (28.29, 17.93), (-28.02, 18.21), (-28.57, 16.16),
    (-29.41, 14.29), (-30.62, 12.52), (-32.22, 10.85), (-33.92, 9.27),
    (-36.08, 7.89), (-37.85, 6.88), (-39.22, 6.33), (-39.38, 2.71),
    (-37.48, -0.12), (-35.08, -0.27), (-34.86, -2.02), (-34.45, -3.77),
    (-33.75, -5.63), (-32.75, -7.3), (-31.36, -9.0), (-29.76, -10.5),
    (-27.57, -11.93), (-27.19, -12.14), (-16.71, -12.21), (-14.73, -11.28),
    (-12.83, -9.85), (-11.21, -8.03), (-9.89, -6.01), (-9.06, -3.88),
    (-8.43, -1.85), (-8.2, -0.11), (-3.02, -0.14), (-2.98, 2.28),
    (-2.66, 3.53), (-2.06, 4.48), (-1.27, 5.04), (-0.39, 5.41),
    (0.49, 5.48), (1.46, 5.27), (2.34, 4.77), (2.91, 3.99),
    (3.29, 3.11), (3.37, 1.46), (3.35, -0.18), (8.94, -0.21),
    (9.12, -2.07), (9.79, -4.33), (10.86, -6.41), (12.04, -8.21),
    (13.61, -10.02), (15.2, -11.34), (16.59, -12.07), (27.36, -12.24),
    (29.05, -11.59), (30.65, -10.74), (32.04, -9.49), (33.42, -7.84),
    (34.4, -5.99), (34.98, -3.94), (35.26, -2.08), (35.44, -0.23),
    (37.43, -0.17),
]
SCREW_HOLES_MM = [(5.14, 1.81, 2.15), (-5.03, 1.85, 2.15)]
EAR_HOLES_MM = [(37.27, 4.41, 2.0), (-37.47, 4.67, 2.0)]
LOCATOR_CLEARANCES_MM = [(26.9, -0.23, 3.45), (16.72, -0.19, 3.45), (-16.86, -0.11, 3.45), (-26.95, -0.07, 3.45)]
RIBBON_PADS_MM = [
    (7.11, 12.53), (4.97, 12.48), (3.03, 12.51), (0.99, 12.46),
    (-1.05, 12.5), (-3.09, 12.44), (-5.02, 12.48), (-7.05, 12.43),
]
SOLDER_POINTS_MM = {
    'L_feet': [(-14.16, 6.66), (-29.7, 6.61), (-14.02, -6.59), (-29.81, -6.6)],
    'L_pot_x': [(-19.39, -9.79), (-21.93, -9.72), (-24.47, -9.76)],
    'L_pot_y': [(-31.88, 2.44), (-31.98, -0.06), (-31.89, -2.57)],
    'L_push': [(-18.73, 12.47), (-25.07, 12.31), (-18.76, 7.9), (-25.22, 7.94)],
    'R_feet': [(29.73, 6.5), (14.09, 6.64), (29.92, -6.57), (14.03, -6.49)],
    'R_pot_x': [(24.45, -9.79), (21.86, -9.83), (19.38, -9.87)],
    'R_pot_y': [(12.01, 2.53), (12.09, 0.1), (11.98, -2.62)],
    'R_push': [(24.98, 12.27), (18.62, 12.3), (24.9, 8.05), (18.61, 7.89)],
}

adapter_group = collection("Article 150570 · linked stick module")
def service_round_edges(obj, width, segments=4):
    edge = obj.modifiers.new('Rounded edge', 'BEVEL')
    edge.width = width
    edge.segments = segments
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=edge.name)
    return obj

def world_ray(obj, origin, direction, distance):
    bpy.context.view_layer.update()
    inverse = obj.matrix_world.inverted()
    return obj.ray_cast(inverse @ Vector(origin), inverse.to_3x3() @ Vector(direction), distance=distance)[0]

from mathutils.bvhtree import BVHTree

def service_bvh(obj):
    points = [obj.matrix_world @ v.co for v in obj.data.vertices]
    faces = [f.vertices[:] for f in obj.data.polygons]
    return BVHTree.FromPolygons(points, faces)

axis_y = joystick_centers[0][1]
assert all((abs(x-xx)<.001 and abs(y-axis_y-yy)<.001)
           for (x,y),(xx,yy) in zip(joystick_centers,SHAFT_CENTERS_MM))
pcb_top,pcb_bottom = -3.9,-5.5
def donor_part(name,center,size,finish,edge=0.):
    o=cub(name,center,size,finish)
    if edge: service_round_edges(o,edge)
    move(o,adapter_group)
    return o
def donor_cylinder(name,x,y,z0,z1,r,finish,sides=48):
    o=cyl(name,x,y,z0,z1,r,finish,n=sides)
    move(o,adapter_group)
    return o

brown=coat(mat('Donor | brown component side',(.39,.194,.039)),(.39,.194,.039),.61)
mask=coat(mat('Donor | green solder mask',(.065,.31,.142)),(.065,.31,.142),.50)
nylon=coat(mat('Mounting hardware | insulating nylon',(.72,.70,.59)),(.72,.70,.59),.43)
pot_material=coat(mat('Donor | sensor housing',(.043,.039,.032)),(.043,.039,.032),.49)
points=[(x,y+axis_y) for x,y in BOARD_OUTLINE_MM]
n=len(points)
verts=[(x,y,z) for z in (pcb_bottom,pcb_top) for x,y in points]
faces=[tuple(reversed(range(n))),tuple(range(n,n*2))]
faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
substrate=bpy.data.meshes.new('Photo-traced intact donor outline')
substrate.from_pydata(verts,[],faces)
substrate.update()
recalc(substrate)
donor_board=bpy.data.objects.new('Linked PS2 sticks | traced article daughterboard',substrate)
adapter_group.objects.link(donor_board)
material(donor_board,brown)
material(donor_board,mask)
for pg in substrate.polygons:
    if pg.normal.z<-.9: pg.material_index=1
# Preserve the two screw holes, two ear apertures and four larger mechanism
# clearances visible in the article. Neither the assembly nor its PCB is drilled.
board_mounts=[(x,y+axis_y,d) for x,y,d in SCREW_HOLES_MM]
ear_sites=[(x,y+axis_y,d) for x,y,d in EAR_HOLES_MM]
holes=board_mounts+ear_sites+[(x,y+axis_y,d) for x,y,d in LOCATOR_CLEARANCES_MM]
grouped_boolean(donor_board,[cyl('Original module aperture',x,y,pcb_bottom-.4,pcb_top+.4,d/2,n=56) for x,y,d in holes])
donor_board['Article']=ARTICLE
donor_board['Component photo']=COMPONENT_PHOTO
donor_board['Solder-side photo']=SOLDER_PHOTO
donor_board['Open hole photo']=SECOND_SOLDER_PHOTO
donor_board['Photographic axis pitch (mm)']=PITCH_EST_MM
donor_board['Identification']='Green PS2 aftermarket twin-stick daughterboard, Gcores 150570, aftermarket teardown section.'
donor_board['Mechanical registration']='Photo traced; 44 mm nominal shaft spacing based on 2.54 mm potentiometer pin pitch. Approx. 1 mm photographic uncertainty.'
donor_board['PCB thickness (mm, assumed)']=round(pcb_top-pcb_bottom, 2)
donor_board['Fasteners']='Two M1.6×6 nylon screws through the existing center pair, two outboard ear locators. No drilling or trimming.'
donor_board['Wire interface']='Gray eight-conductor ribbon soldered at the shoulder edge. The center notch clears the separate controller cable.'

ivory=coat(mat('Stick | ivory polymer',(.78,.68,.43)),(.78,.68,.43),.43)
steel=coat(mat('Stick | stamped steel',(.58,.55,.48)),(.58,.55,.48),.29,.83)
solder=coat(mat('Module | solder',(.49,.51,.50)),(.49,.51,.50),.35,.64)
ribbon_mat=coat(mat('Module | gray ribbon insulation',(.355,.37,.385)),(.355,.37,.385),.56)
for obj in list(joysticks.objects):
    if 'shaft envelope' in obj.name:
        move(obj,adapter_group)
        obj.name=('L' if obj.location.x<0 else 'R')+' | analog lever extension · shaft reference'
        obj.data.materials.clear()
        material(obj,ivory)
        x,y,z=obj.location
        # Molded double-flat at the upper end; X retains its full swept diameter.
        for direction in (-1,1):
            boolean(obj,cub('Molded stem flat',(x,y+direction*3.13,14.8),(8,1.86,6.9)))
        service_round_edges(obj,.14,3)
    elif 'thumb cap' not in obj.name:
        bpy.data.objects.remove(obj,do_unlink=True)

for x,y in joystick_centers:
    tag='L' if x<0 else 'R'
    # Sheet-metal cover with an open pivot aperture and windowed folded sides.
    frame=donor_part(tag+' | stamped gimbal cover',(x,y,6.32),(17.40,16.72,1.12),steel,.40)
    for along_x in (True,False):
        for sign in (-1,1):
            cx=x+sign*8.27 if along_x else x
            cy=y if along_x else y+sign*7.93
            size=(.86,13.6,8.9) if along_x else (14.3,.86,8.9)
            flange=service_round_edges(cub('Folded steel frame side',(cx,cy,2.12),size),.28)
            window=(2.0,7.1,3.40) if along_x else (7.8,2.0,3.4)
            boolean(flange,cub('Stamped side opening',(cx,cy,1.24),window))
            boolean(frame,flange,'UNION')
    cutter=cyl('Elliptical frame opening',x,y,5.2,7.8,6.28,n=80)
    cutter.scale.y=1.11
    boolean(frame,cutter)
    donor_part(tag+' | lower mechanism housing',(x,y,-.93),(15.2,14.7,5.94),pot_material,.65)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,radius=4.05,location=(x,y,3.15))
    pivot=bpy.context.object
    pivot.name=tag+' | polymer ball pivot · reference'
    move(pivot,adapter_group)
    material(pivot,ivory)
    for pg in pivot.data.polygons: pg.use_smooth=True
    donor_part(tag+' | cream gimbal rocker',(x,y,4.58),(12.0,4.2,2.96),ivory,.87)
    # Both mechanisms share the same orientation. The switch is on the shoulder side.
    donor_part(tag+' | X potentiometer',(x-9.42,y,.42),(2.57,10.5,8.28),pot_material,.52)
    donor_part(tag+' | Y potentiometer',(x,y-9.28,.42),(10.5,2.67,8.28),pot_material,.52)
    donor_part(tag+' | press switch housing',(x,y+10.15,-1.55),(7.10,4.43,4.7),ivory,.37)
    donor_part(tag+' | press switch cap',(x,y+10.12,1.18),(4.03,2.80,1.42),black,.25)

# Visible joint locations are sampled from the photographed underside. Reuse
# two simple fillet profiles as visual/mechanical envelopes; no copper design.
joint_meshes={}
for feature,positions in list(SOLDER_POINTS_MM.items())+[('ribbon',RIBBON_PADS_MM)]:
    r=1.37 if feature.endswith('feet') else (.99 if feature.endswith('push') else .92)
    if r not in joint_meshes:
        joint_meshes[r]=turned('Observed solder fillet',[(.19,-.83),(.28,-.75),(.47*r,-.46),(.81*r,-.21),(r,-.055),(.94*r,0)],solder,radial=32)
    for x,y in positions:
        part(adapter_group,'Module underside | '+feature+' solder',joint_meshes[r],(x,y+axis_y,pcb_bottom))

# The photographed gray jacket ends just above the board. Exposed tinned ends
# connect it to the recorded joints without implying a new PCB footprint.
for xx,yy in RIBBON_PADS_MM:
    donor_cylinder('Module | tinned ribbon conductor',xx,axis_y+yy,pcb_bottom-.24,pcb_top+.68,.19,solder,20)

# Single compliant gray ribbon at the observed eight shoulder-edge joints.
# Its free portion is a routing reference; the donor's main control PCB is omitted.
# The cross section models the eight molded ridges and the web that joins them.
ribbon_x=sum(x for x,y in RIBBON_PADS_MM)/len(RIBBON_PADS_MM)
ribbon_y=sum(y for x,y in RIBBON_PADS_MM)/len(RIBBON_PADS_MM)+axis_y
span=(max(x for x,y in RIBBON_PADS_MM)-min(x for x,y in RIBBON_PADS_MM))/7
width=8*span
section=[]
for face in (1,-1):
    for k in (range(81) if face==1 else reversed(range(81))):
        dx=width*(k/80.-.5)
        phase=(k/80*8)%1
        bulge=(.5-.5*math.cos(math.tau*phase))**.64
        section.append((dx,face*(.13+.26*bulge)))
# Fold the loose ribbon into the housing before the lower M12 tool row.
# The soldered portion and all eight conductor locations stay on the original board.
path = [(0., .40), (.3, 1.25), (1., 1.87), (2., 2.18), (3.3, 2.28),
        (4.7, 2.18), (6.1, 1.85), (7.45, 1.20), (8.55, .12),
        (9.22, -1.2), (9.48, -2.70), (9.48, -4.35), (9.40, -5.9)]
v=[]
f=[]
for j,(dy,dz) in enumerate(path):
    a,b=path[max(0,j-1)],path[min(len(path)-1,j+1)]
    ty,tz=b[0]-a[0],b[1]-a[1]
    length=math.hypot(ty,tz)
    for dx,h in section:
        v.append((ribbon_x+dx,ribbon_y+dy-h*tz/length,pcb_top+dz+h*ty/length))
m=len(section)
f.append(tuple(reversed(range(m))))
for row in range(len(path)-1):
    f.extend((row*m+i,row*m+(i+1)%m,(row+1)*m+(i+1)%m,(row+1)*m+i) for i in range(m))
f.append(tuple(range((len(path)-1)*m,len(path)*m)))
mesh=bpy.data.meshes.new('Eight-core flexible ribbon')
mesh.from_pydata(v, [], f)
mesh.update()
recalc(mesh)
ribbon=bpy.data.objects.new('Module | eight-conductor gray ribbon',mesh)
adapter_group.objects.link(ribbon)
material(ribbon,ribbon_mat)
for face in mesh.polygons: face.use_smooth=len(face.vertices)==4
ribbon['Free end']='Routing reference only. Confirm pinout and cable length on the purchased daughterboard.'

# The centrally placed fasteners retain the board. Both outboard pad shoulders
# support thumb loads; one pin is relieved in X to avoid overconstraint.
boss_r=1.85
hardware=[]
for i,(x,y,d) in enumerate(board_mounts,1):
    assert d>=1.9
    boolean(top,cyl('Center fixing post',x,y,pcb_top,10.95,boss_r,n=56),'UNION')
    boolean(top,cyl('M1.6 housing pilot',x,y,pcb_top-.35,1.55,.63,n=40))
    screw=service_round_edges(cyl(f'D{i} | M1.6×6 nylon daughterboard screw',x,y,pcb_bottom-1.22,pcb_bottom,1.52,nylon,n=48),.11)
    boolean(screw,cyl('Nylon screw shank',x,y,pcb_bottom-.08,pcb_bottom+6,.80,n=40),'UNION')
    boolean(screw,cub('Driver recess',(x,y,pcb_bottom-1.16),(3.5,.43,.63)))
    move(screw,adapter_group)
    hardware.append(screw)
    assert not world_ray(top,(x,y,pcb_top-.04),(0,0,1),5.35)
    assert world_ray(top,(x+1.36,y,pcb_top-.04),(0,0,1),.12)
for x,y,d in ear_sites:
    support=cyl('Outboard bearing land',x,y,pcb_top,10.95,1.76,n=56)
    boolean(top,support,'UNION')
    peg=service_round_edges(cyl('Ear locator',x,y,pcb_top-1.25,pcb_top+.12,.75,n=48),.12,3)
    if x<0:
        for sign in (-1,1):
            boolean(peg,cub('Secondary pin opposing flat',(x+sign*1.05,y,pcb_top-.57),(1.0,2.4,2.3)))
    boolean(top,peg,'UNION')
    assert world_ray(top,(x,y,pcb_bottom-.15),(0,0,1),.56)
    for dx in (-.86,.86):
        assert not world_ray(top,(x+dx,y,pcb_bottom-.01),(0,0,1),1.42)
    assert not world_ray(donor_board,(x+.79,y,pcb_bottom-.12),(0,0,1),1.96)
# Validate all candidate positions with a full Ø12 mm barrel/terminal
# keepout, including the data-sheet length that the simpler M12 model omits.
# Generate temporary BVHs only; no validation tools are stored in the file.
def test_cylinder(x,y,z0,z1,r):
    count=80
    pts=[(x+r*math.cos(math.tau*i/count),y+r*math.sin(math.tau*i/count),z)
         for z in (z0,z1) for i in range(count)]
    fs=[tuple(reversed(range(count))),tuple(range(count,count*2))]
    fs.extend((i,(i+1)%count,(i+1)%count+count,i+count) for i in range(count))
    return BVHTree.FromPolygons(pts,fs)
bpy.context.view_layer.update()
validate(top)
validate(base)
validate(donor_board)
base_tree=service_bvh(base)
top_tree=service_bvh(top)
fitted=[(o,service_bvh(o)) for o in adapter_group.objects if o.type=='MESH']
for o,t in fitted:
    assert not t.overlap(base_tree),('Donor package and lower shell',o.name)
    if o not in hardware and o!=donor_board:
        assert not t.overlap(top_tree),('Donor component and upper housing',o.name)
for other in list(board_group.objects)+list(buttons_group.objects):
    if other.type!='MESH':continue
    group_tree=service_bvh(other)
    for o,t in fitted:
        assert not t.overlap(group_tree),('Donor / neighboring component',o.name,other.name)
# Confirm housing bolts seat in their counterbores, enter the matching blind
# pilots, and stay away from the control hardware. Nominal threads touch their pilots.
for i, (x, y) in enumerate(mounts):
    assert not world_ray(base, (x, y, -20.), (0, 0, 1), 16.0)
    assert not world_ray(top, (x, y, -4.5), (0, 0, 1), 10.9)
    assert world_ray(base, (x+1.8, y, -15.54), (0, 0, 1), .1)
    assert world_ray(top, (x, y, 6.45), (0, 0, 1), .1)
    assert world_ray(top, (x+1.8, y, -4.07), (0, 0, 1), .12)
    screw_tree = service_bvh(case_screws[i])
    for component, component_tree in fitted:
        assert not screw_tree.overlap(component_tree), ('Housing bolt / stick module', component.name)
    assert min(math.hypot(x-bx, y-by) for bx, by in grid.values()) > 3.85+8.3
for slot,(x,y) in grid.items():
    keep=test_cylinder(x,y,-8.60,7.79,6.0)
    for o,t in fitted:
        assert not t.overlap(keep),('M12 long-body envelope',slot,o.name)
    service_tool = test_cylinder(x, y, -28., 9.8, 8.3)
    assert not top_tree.overlap(service_tool), ('M12 socket meets enclosure', slot)
    for component, component_tree in fitted:
        assert not component_tree.overlap(service_tool), ('M12 socket meets donor', slot, component.name)
for x,y,d in board_mounts:
    for i in range(12):
        a=i*math.tau/12
        assert not world_ray(donor_board,(x+.805*math.cos(a),y+.805*math.sin(a),pcb_bottom-.2),(0,0,1),2.)
for screw,screw_tree in [(o,t) for o,t in fitted if o in hardware]:
    for o,t in fitted:
        if o not in hardware and o!=donor_board:
            assert not t.overlap(screw_tree),('Nylon head clearance',screw.name,o.name)
gap=min(base_tree.find_nearest(donor_board.matrix_world@v.co)[3] for v in donor_board.data.vertices)
donor_board['Sampled board to lower shell (mm)']=round(gap,3)
print('Article 150570 twin-stick daughterboard: two screw fixings, two ear locators; all 19 long M12 moving-position envelopes clear; sampled substrate to lower shell:',round(gap,3),'mm.',flush=True)

# Validate the exit stroke with the case open. The two elastic shoes stay on
# the PCB, and both pre-plugged strips lift past their open-ended channels.
bpy.context.view_layer.update()
for o in board_group.objects:
    if o.type!='MESH' or o==carrier: continue
    item=service_bvh(o)
    for wall,ref in [(base_tree,'base'),(top_tree,'lid')]:
        assert not item.overlap(wall),('Board or connector fouls housing',o.name,ref)
for lift in (.4, 1.5, 3., 5., 8., 12., 19., 24.):
    for o in board_group.objects:
        if o.type!='MESH': continue
        pts=[o.matrix_world@v.co+Vector((0,0,lift)) for v in o.data.vertices]
        moving=BVHTree.FromPolygons(pts,[p.vertices[:] for p in o.data.polygons])
        assert not moving.overlap(base_tree),('PCB lift obstructed',o.name,lift)
for x,y in grid.values():
    reserve=test_cylinder(x,y,-8.60,7.79,6.0)
    for group in (board_group,cable_group):
        for o in group.objects:
            if o.type=='MESH':
                assert not service_bvh(o).overlap(reserve),('Long M12 / electronics',o.name,x,y)
# The raised bottom supports and end-shoe guides retain the carrier while
# two separate upper pads preload the bare board edge along Z.
for x in (-9.,13.):
    assert world_ray(base,(x,esp_y,esp_z0+.03),(0,0,-1),.06)
    assert world_ray(top,(x,esp_y,esp_z1+.01),(0,0,1),.30)
for o in cable_group.objects:
    if o.type!='MESH':continue
    t=service_bvh(o)
    assert not t.overlap(base_tree) and not t.overlap(top_tree),('USB shell interference',o.name)
# Verify actual swept wire walls, including the USB flex lead and all six
# sample conductors, against both enclosure halves and one another.
depsgraph=bpy.context.evaluated_depsgraph_get()
wire_trees=[]
for o in [usb_cable]+gpio_leads:
    evaluated=o.evaluated_get(depsgraph)
    mesh=evaluated.to_mesh()
    tree=BVHTree.FromPolygons([o.matrix_world@v.co for v in mesh.vertices],
                              [p.vertices[:] for p in mesh.polygons])
    evaluated.to_mesh_clear()
    for other_name,other in [('base',base_tree),('lid',top_tree)]+wire_trees:
        assert not tree.overlap(other),('Wire collision',o.name,other_name)
    wire_trees.append((o.name,tree))
for x,y in grid.values():
    reserve=test_cylinder(x,y,-28.,9.8,8.30)
    assert not wire_trees[0][1].overlap(reserve),('USB lead fouls M12 service socket',x,y)
# Probe the actual throat's four nominal bearing directions and test the
# complete cable wheel at this station from outside the two closed walls.
for theta in [k*math.tau/32 for k in range(32)]:
    dx,dz=math.cos(theta),math.sin(theta)
    for wall in (top,base):
        assert not world_ray(wall,(pass_x+2.08*dx,55.5,pass_z+2.08*dz),
                             (0,-1,0),7.75),('Split cable bore smaller than nominal',theta)
for sign,obj in ((-1,base),(1,top)):
    for wall_y in (51.5,52.0):
        hit,point,*_=obj.ray_cast((pass_x,wall_y,pass_z),(0,0,sign),distance=3.)
        assert hit and abs(abs(point.z-pass_z)-pass_radius)<.015
# After opening the lid, no lip can trap the fitted length of round jacket.
for yy in (48.85,49.2,50.0,50.6,51.3,52.1,52.8):
    for dx in (-jacket_radius,0.,jacket_radius):
        assert not world_ray(base,(pass_x+dx,yy,pass_z),(0,0,1),11.)
for x,y in grid.values():
    reserve=test_cylinder(x,y,-28.,9.8,8.30)
    for o in cable_group.objects:
        if o.type=='MESH':
            assert not service_bvh(o).overlap(reserve),('Board-end plug / M12 service socket',x,y)
print('Direct Micro-B cable, open lower lip and Ø4.2 radiused split passage checked; inner bend R',
      round(cable_bend_radius,3),'mm.',flush=True)

grip_finish = mat('Grip | ribbed elastomer', (.038, .060, .055))
grip_finish.roughness = .77
# Palm lands start below the button grid, sweep out toward the wrists and
# follow the sculpted housing. The centerline at Y=-24 and -60 splays about
# 8 degrees out from the controller's longitudinal axis.
pad_outline = [Vector(p) for p in [
    (66.,-20.), (73.2,-18.5), (78.,-20.4), (77.2,-27.8),
    (77.5,-34.), (80.6,-40.8), (85.6,-49.), (87.9,-56.3),
    (86.9,-61.4), (83.,-65.6), (77.2,-67.3), (71.5,-65.4),
    (66.3,-61.5), (60.4,-54.2), (56.2,-47.7), (56.5,-42.1),
    (60.3,-35.9), (62.7,-28.4)
]]
pad_center=Vector((71.7,-44.3))

def palm_outline_at(t):
    i = int(t)
    u = t - i
    a, b, c, d = [pad_outline[(i + j) % len(pad_outline)] for j in (-1, 0, 1, 2)]
    return .5 * (2*b + (-a+c)*u + (2*a-5*b+4*c-d)*u*u + (-a+3*b-3*c+d)*u*u*u)

def grip_height(side, x, y, radial):
    hit, co, normal, idx = top.ray_cast((x, y, 26), (0, 0, -1), distance=28)
    if not hit:
        raise RuntimeError(f'Palm pad exceeds shell surface at {x}, {y}')
    # Smooth narrow grooves along a family of gently bowed lines. The last
    # 1.7 mm at the perimeter rolls down to a soft continuous lip.
    fade = min(1., (1.0-radial)*11.)
    fade = fade*fade*(3.-2.*fade)
    offset_x = side*x - 72.
    phase = (y + .40*offset_x + .010*offset_x**2)/3.15
    groove = (.5 + .5*math.cos(math.tau*phase))**5
    height = .24 + (.70 + 1.05*(1-radial**2) - .35*groove)*fade
    return co.z, co.z + height

def palm_pad(side):
    spokes = len(pad_outline) * 12
    levels = 66
    faces = []
    verts = []
    cx, cy = side*pad_center.x, pad_center.y
    _, z = grip_height(side, cx, cy, 0.)
    verts.append((cx,cy,z))
    for level in range(1, levels+1):
        r = level/levels
        for k in range(spokes):
            boundary = palm_outline_at(k*len(pad_outline)/spokes)
            p = pad_center.lerp(boundary, r)
            x, y = side*p.x,p.y
            _, z = grip_height(side, x, y, r)
            verts.append((x,y,z))
            a = 1+(level-1)*spokes+k
            b = 1+(level-1)*spokes+(k+1)%spokes
            if level == 1:
                faces.append((0,a,b))
            else:
                faces.append((a-spokes,a,b,b-spokes))
    # Matched substrate-facing skin follows the same curved cross section as
    # the visible face, including where the shell rolls off at the edge.
    top_count = len(verts)
    for level in range(levels+1):
        start = 0 if level==0 else 1+(level-1)*spokes
        count = 1 if level==0 else spokes
        for k in range(count):
            x,y,_ = verts[start+k]
            hit,co,_,_ = top.ray_cast((x,y,26),(0,0,-1),distance=28)
            assert hit
            verts.append((x,y,co.z-.035))
    faces.extend([tuple(j+top_count for j in reversed(f)) for f in faces[:]])
    for k in range(spokes):
        a = 1+(levels-1)*spokes+k
        b = 1+(levels-1)*spokes+(k+1)%spokes
        faces.append((a,b,b+top_count,a+top_count))
    name = ('L' if side < 0 else 'R') + ' | Contoured ribbed palm skin'
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    recalc(mesh)
    o = bpy.data.objects.new(name, mesh)
    top_group.objects.link(o)
    material(o, grip_finish)
    for poly in mesh.polygons:
        poly.use_smooth = True
    return o

for palm_side in (-1,1):
    pad_item = palm_pad(palm_side)
    validate(pad_item)
for shell_item in (top, base):
    validate(shell_item)


for key, (x,y) in enumerate(joystick_centers,1):
    print_mark('Analog axis ID', ('L3','R3')[key-1], x + (-16.4 if x<0 else 16.4),y,13.035,3.1,top_group,ink,monofont,'CENTER')

# Switch markings follow the cap dome. Each switch retains its legend when moved.
def control_mark_mesh(value):
    font_paths = [
        Path('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'),
        Path('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'),
    ]
    if value in ('A','B','X','Y','L','R'):
        font = bpy.data.curves.new('Legend outline', 'FONT')
        path = next((p for p in font_paths if p.is_file()), None)
        if path: font.font = bpy.data.fonts.load(str(path), check_existing=True)
        font.body = value
        font.align_x = 'CENTER'
        font.align_y = 'CENTER'
        font.resolution_u = 7
        text_obj = bpy.data.objects.new('Legend pattern', font)
        scene.collection.objects.link(text_obj)
        dg = bpy.context.evaluated_depsgraph_get()
        ev = text_obj.evaluated_get(dg)
        tm = ev.to_mesh()
        points = [v.co.copy() for v in tm.vertices]
        faces = [tuple(f.vertices) for f in tm.polygons]
        ev.to_mesh_clear()
        bpy.data.objects.remove(text_obj, do_unlink=True)
        bpy.data.curves.remove(font)
        mins = [min(p[i] for p in points) for i in (0,1)]
        maxs = [max(p[i] for p in points) for i in (0,1)]
        midx, midy = [(a+b)*.5 for a,b in zip(mins,maxs)]
        scale = 4.9/(maxs[1]-mins[1])
        coords = [((p.x-midx)*scale,(p.y-midy)*scale,0.0) for p in points]
    else:
        if value in ('UP','DOWN','LEFT','RIGHT'):
            angle = {'UP':0,'DOWN':math.pi,'LEFT':math.pi*.5,'RIGHT':-math.pi*.5}[value]
            # Wide chevrons stay legible on the small button cap.
            chevron = [(-3,-.8),(0,2.1),(3,-.8),(2.2,-1.7),(0,.4),(-2.2,-1.7)]
            polygons = [[(x*math.cos(angle)-y*math.sin(angle),x*math.sin(angle)+y*math.cos(angle))
                         for x,y in chevron]]
        elif value == 'START':
            polygons = [[(-1.8,-2.55),(2.8,0),(-1.8,2.55)]]
        elif value == 'SELECT':
            # Two offset window contours, clipped where the forward window occludes the back.
            polygons = [
                [(-2.8,-.9),(-2.1,-.9),(-2.1,1.75),(.8,1.75),(.8,2.45),(-2.8,2.45)],
                [(-1.4,-2.3),(2.6,-2.3),(2.6,1.05),(-1.4,1.05),(-1.4,.35),(1.85,.35),(1.85,-1.6),(-1.4,-1.6)],
                [(-1.4,-1.60),(-.7,-1.60),(-.7,.35),(-1.4,.35)],
            ]
        elif value == 'MODE':
            polygons = [[(-2.35,y-.36),(2.35,y-.36),(2.35,y+.36),(-2.35,y+.36)] for y in (-1.55,0,1.55)]
        else:
            raise ValueError(value)
        coords, faces = [], []
        for loop in polygons:
            faces.append(tuple(range(len(coords),len(coords)+len(loop))))
            coords.extend((x,y,0.0) for x,y in loop)
    temp_mesh = bpy.data.meshes.new('Cap marking flat')
    temp_mesh.from_pydata(coords,[],faces)
    bm = bmesh.new()
    bm.from_mesh(temp_mesh)
    bmesh.ops.triangulate(bm,faces=bm.faces[:])
    # Short chords keep the pad print immediately above the curved crown.
    bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=3,use_grid_fill=True)
    bmesh.ops.triangulate(bm,faces=bm.faces[:])
    dome = [(0,21.1),(.09,21.1),(1.22,21.07),(2.47,20.97),(3.47,20.77),(4.30,20.46),(4.95,20.06)]
    for vert in bm.verts:
        radius = math.hypot(vert.co.x,vert.co.y)
        for (r0,z0),(r1,z1) in zip(dome,dome[1:]):
            if r0 <= radius <= r1:
                vert.co.z = z0+(z1-z0)*(radius-r0)/(r1-r0)+.025
                break
        else:
            raise ValueError(f'Marking outside crown: {value} {radius}')
    bm.normal_update()
    for face in bm.faces:
        if face.normal.z < 0: face.normal_flip()
        face.material_index = 1
        face.smooth = True
    bm.to_mesh(temp_mesh)
    bm.free()
    return temp_mesh

def printed_material(name,rgb,roughness):
    m=mat(name,rgb)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*rgb,1)
    bs.inputs['Roughness'].default_value=roughness
    return m

cap_ink_light=printed_material('Cap marking • warm chalk',(.95,.93,.81),.52)
cap_ink_dark=printed_material('Cap marking • deep carbon',(.012,.025,.024),.52)
for group in (buttons_group, shoulder_group):
    for obj in list(group.objects):
        if ' • moving cap' not in obj.name: continue
        legend=obj.name.split(' • ')[0].split(' ')[0]
        mark=control_mark_mesh(legend)
        data=obj.data.copy()
        data.name=legend+' | printed moving cap'
        rgb=data.materials[0].diffuse_color
        lum=sum(v*w for v,w in zip(rgb,(.2126,.7152,.0722)))
        cap_ink=cap_ink_dark if lum > .185 else cap_ink_light
        data.materials.append(cap_ink)
        bm=bmesh.new()
        bm.from_mesh(data)
        face_count=len(bm.faces)
        bm.from_mesh(mark)
        for f in bm.faces[face_count:]: f.material_index=1
        bm.to_mesh(data)
        bm.free()
        bpy.data.meshes.remove(mark)
        obj.data=data

# 48 diagonal rubber flutes wrap the thumb land. The raised rim stands
# 1.45 mm above the center of the dished surface.
def thumb_cap_tooling():
    profile=[
        (3.0,12.90,0),(4.30,13.10,0),(5.5,14.3,0),(8.25,15.0,0),
        (9.55,15.7,.02),(10.0,16.10,.35),(10.32,16.65,.96),
        (10.40,17.05,1),(10.40,18.25,1),(10.30,18.85,.94),
        (10.12,19.32,.50),(9.92,19.80,0),(9.67,20.15,0),
        (9.30,20.39,0),(8.90,20.48,0),(8.50,20.42,0),
        (8.03,20.23,0),(7.4,19.89,0),(6.65,19.60,0),
        (6.39,19.57,0),(6.16,19.67,0),(5.92,19.50,0),
        (4.75,19.28,0),(3.0,19.12,0),(1.65,19.065,0),(.10,19.035,0),
    ]
    radial=288
    verts=[]
    for r,z,depth in profile:
        for j in range(radial):
            angle=math.tau*j/radial
            flute=(.5+.5*math.cos(48*angle+1.1*(z-17)))**2
            radius=r-.34*depth*flute
            verts.append((radius*math.cos(angle),radius*math.sin(angle),z))
    faces=[tuple(reversed(range(radial)))]
    for i in range(len(profile)-1):
        for j in range(radial):
            a=i*radial+j
            b=i*radial+(j+1)%radial
            faces.append((a,b,b+radial,a+radial))
    faces.append(tuple(range(len(verts)-radial,len(verts))))
    mesh=bpy.data.meshes.new('48-flute dished elastomer thumb rest')
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    mesh.materials.append(grip_rubber)
    for p in mesh.polygons: p.use_smooth=len(p.vertices)==4
    return mesh

grip_rubber=printed_material('Thumb rest • carbon elastomer',(.032,.047,.042),.65)
boot_rubber=printed_material('Dust gaiter • graphite silicone',(.017,.025,.023),.57)
new_axis_cap=thumb_cap_tooling()
for obj in joysticks.objects:
    if 'thumb cap' in obj.name:
        obj.data=new_axis_cap
        obj.location.z += 3.2
        obj.name=obj.name.replace('thumb cap reference','dished thumb rest')
# A low-profile, flexible gaiter closes the visible annular opening. The
# retaining flange under the shell has 1 mm radial overlap with the aperture.
boot_profile=[(2.79,12.9),(2.79,13.92),(3.24,14.0),(3.77,13.72),(4.4,13.1),
              (5.4,12.04),(5.85,11.86),(6.28,11.94),(7.05,12.56),(7.48,12.73),
              (7.9,12.63),(8.7,11.90),(9.12,11.7),(9.54,11.79),
              (10.28,12.27),(10.69,12.32),(11.10,12.17),(11.46,11.84),
              (11.67,11.44),(11.86,8.77),(13.0,8.76),(13.0,8.25),
              (11.40,8.25),(11.12,11.32),(10.67,11.70),(10.33,11.62),
              (9.55,11.16),(9.05,11.12),(8.54,11.34),(7.68,12.04),
              (7.33,12.10),(6.5,11.41),(6.00,11.23),(5.45,11.30),
              (4.90,11.66),(3.74,12.93),(3.23,13.30)]
boot_mesh=turned('Flexible thumbstick gaiter',boot_profile,boot_rubber,radial=112,closed=True)
for i,(x,y) in enumerate(joystick_centers,1):
    part(joysticks,f'Analog {i} • flexible dust gaiter',boot_mesh,(x,y,0))


# Sweep the modeled rigid cap silhouette about the modeled gimbal pivot.
# For an axisymmetric cap and a circular bore on a flat face, rotating the
# silhouette in a radial plane gives the outer envelope for every azimuth.
import numpy as np
cap=next(o for o in joysticks.objects if 'dished thumb rest' in o.name)
lever=next(o for o in adapter_group.objects if 'analog lever extension' in o.name)
pivot=next(o for o in adapter_group.objects if 'polymer ball pivot' in o.name)
pivot_z=pivot.location.z
cap_points=np.array([(v.co.x,v.co.y,v.co.z+cap.location.z-pivot_z) for v in cap.data.vertices])
# Use a circumscribed cylinder for each horizontal ring so grooves never
# artificially improve the clearance estimate.
zs=np.unique(cap_points[:,2])
ring_radii=[np.hypot(*cap_points[cap_points[:,2]==z,:2].T).max() for z in zs]
safe_z=100
radius_max=0
for angle in np.linspace(0,math.radians(23),93):
    sn,cs=math.sin(angle),math.cos(angle)
    for z,radius in zip(zs,ring_radii):
        x=sn*z+cs*radius
        low=cs*z-sn*radius+pivot_z
        radius_max=max(radius_max,x)
        # At all heights use the greater conservatism of checking the full flat
        # lid, including its open bore.
        safe_z=min(safe_z,low-13.)
assert safe_z>.15,('Rigid thumb rest meets front deck in motion',safe_z)
assert AXIS_PITCH-2*radius_max>5
# Rigid shaft's circular cross-section through the 13 mm deck at maximum tilt.
shaft_r = lever.dimensions.x/2
shaft_clearance = 12.0-(13-pivot_z)*math.tan(math.radians(23))-shaft_r/math.cos(math.radians(23))
assert shaft_clearance>1
scene['Cap to deck, swept rigid envelope (mm)']=round(safe_z,3)
scene['Opposing caps, inward envelope gap (mm)']=round(AXIS_PITCH-2*radius_max,3)
scene['Shaft to bore, at 23 degrees (mm)']=round(shaft_clearance,3)
print('Cap/deck, opposing caps, shaft/bore (mm):',round(safe_z,3),round(AXIS_PITCH-2*radius_max,3),round(shaft_clearance,3),flush=True)

# Keep each switch together during layout changes. The bezel is its movable root.
for grp in (buttons_group,shoulder_group):
    for root in [o for o in grp.objects if o.name.endswith(' • bezel')]:
        prefix=root.name.split(' • ')[0]+' • '
        for child in [o for o in grp.objects if o!=root and o.name.startswith(prefix)]:
            transform=child.matrix_world.copy()
            child.parent=root
            child.matrix_world=transform

for obj in (top, base):
    validate(obj)
assert len([o for o in buttons_group.objects if o.parent is None])==11
for row in range(3):
    assert abs(sum(x for (r,c),(x,y) in grid.items() if r==row))<1e-6
# Read the actual movable bezels after assembling the buttons. The four centers
# must form a square in face view for both clusters, with the arrows on its axes.
bpy.context.view_layer.update()
for names in (('UP', 'RIGHT', 'DOWN', 'LEFT'), ('Y', 'B', 'A', 'X')):
    positions = [buttons_group.objects[name+' • bezel'].matrix_world.translation.xy
                 for name in names]
    up, right, down, left = positions
    assert (up+down-right-left).length < 0.001
    assert abs(up.x-down.x) < 0.001 and abs(right.y-left.y) < 0.001
    assert abs((right.x-left.x)-2*KEY_RADIUS) < 0.001
    assert abs((up.y-down.y)-2*KEY_RADIUS) < 0.001
    edges = [(p-q).length for p,q in zip(positions, positions[1:]+positions[:1])]
    assert max(edges)-min(edges) < 0.001
    assert min(edges)-bezel_diameter >= 1.2, ('Four-key bezel clearance', names)
# Check the four consecutive gaps on the assembled middle row.
inner_row = ('RIGHT', 'SELECT', 'START', 'MODE', 'X')
row_centers = [buttons_group.objects[name+' • bezel'].matrix_world.translation
               for name in inner_row]
for left, right in zip(row_centers, row_centers[1:]):
    assert abs(right.x-left.x-CENTER_KEY_PITCH) < 0.001 and abs(right.y-left.y) < 0.001
# Straight tool envelope has 8.30 mm radius; the hex nut reaches 7.95 mm.
for rib_y in rib_centers_y:
    for x,y in grid.values():
        assert abs(y-rib_y)-rib_width/2-8.30 >= 0.94
    for x in (-deck_pocket_width * .40, 0., deck_pocket_width * .40):
        hit,loc,*_ = top.ray_cast((x,rib_y,4),(0,0,1))
        assert hit and loc.z < 8

for datablock, tag in [(upper,'01  |  Spruce enamel'),(lower,'02  |  Basalt nylon'),(rubber,'04  |  Sage silicone')]:
    datablock.name=tag
for grp,newname in [(top_group,'03   Front housing & palm pads'),(base_group,'07   Lower housing'),(buttons_group,'01a   M12 keys  ·  select bezel to move'),(plug_group,'01b   Silicone blanks'),(shoulder_group,'06   Shoulder keys'),(board_group,'08   ESP32 DevKitC'),(wire_group,'09   Harness references'),(cable_group,'08b   Direct USB data cable'),(joysticks,'04a   Thumbsticks'),(adapter_group,'04b   PS2 twin-stick daughterboard & screws')]:
    grp.name=newname

scene.name='01  ·  Assembled'
dest=Path(__file__).resolve().parent
scene['Source']='ecojust/PlayLink • reference/joystick-design • M12 Modular Grid'
scene['Shell width / length (mm)']=[round(base.dimensions.x,2),round(base.dimensions.y,2)]
scene['Model scale']='1 BU = 1 mm'
scene['M12 deck']='Integral with upper housing; 19 through bores, 2.6 mm clamp seats'
scene['Dedicated deck screws']=0
scene['Direction and action opposite-key spacing (mm)']=2*KEY_RADIUS
scene['Middle five key center pitch (mm)']=CENTER_KEY_PITCH
scene['Accessory row Y positions (mm)']=list(accessory_row_y)
scene['Key cluster centers X (mm)']=[-CLUSTER_X,CLUSTER_X]
scene['Four-key adjacent center spacing (mm)']=round(math.sqrt(2)*KEY_RADIUS,3)
scene['Minimum bezel clearance at any two sites (mm)']=round(minimum_bezel_gap,3)
body_bottom_z = min((base.matrix_world @ v.co).z for v in base.data.vertices)
body_top_z = max((top.matrix_world @ v.co).z for v in top.data.vertices)
scene['Shell thickness (mm)'] = round(body_top_z - body_bottom_z, 3)
print('Assembled shell thickness [mm]', scene['Shell thickness (mm)'], flush=True)
studio_floor_z = body_bottom_z - .05
inverted_lid_z = studio_floor_z + body_top_z + .02

# Exploded views use live collection instances, so edits remain in sync.
def instance(s,grp,offset):
    obj=bpy.data.objects.new(grp.name+'  ↗',None)
    obj.instance_type='COLLECTION'
    obj.instance_collection=grp
    obj.empty_display_size=1
    s.collection.objects.link(obj)
    obj.location=offset
    return obj

def new_scene(name):
    s=bpy.data.scenes.new(name)
    s.unit_settings.system='METRIC'
    s.unit_settings.scale_length=.001
    s.unit_settings.length_unit='MILLIMETERS'
    return s
exploded=new_scene('02  ·  Exploded assembly')
for group,offset in [(base_group,(0,-12,0)),(shoulder_group,(0,-12,0)),(board_group,(0,-12,15)),(cable_group,(0,-12,15)),(top_group,(0,12,55)),(buttons_group,(0,18,82)),(plug_group,(0,18,82)),(joysticks,(0,12,55)),(adapter_group,(0,10,44))]:
    instance(exploded,group,offset)
rear=new_scene('03  ·  Shoulder cable passage')
for group in list(scene.collection.children):
    rear.collection.children.link(group)
service_view=new_scene('04  ·  Bare integral upper housing')
# Display the actual upper mesh upside down, as it would lie on a workbench.
bare_lid = bpy.data.collections.new('Bare lid for inspection')
bare_lid.objects.link(top)
for pad in board_preload_pads:
    bare_lid.objects.link(pad)
inspection=instance(service_view,bare_lid,(0,0,inverted_lid_z))
inspection.rotation_euler.y=math.pi

def aim(o,target):
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
ground=coat(mat('Studio  |  graphite green',(.047,.067,.064)),(.047,.067,.064),.62)
def setup(s,eye,target,scale,res,floor):
    stage=bpy.data.collections.new('Studio  ·  '+s.name[:2])
    s.collection.children.link(stage)
    camera_data=bpy.data.cameras.new(s.name)
    camera_obj=bpy.data.objects.new('Camera  ·  '+s.name[:2],camera_data)
    stage.objects.link(camera_obj)
    camera_obj.location=eye
    aim(camera_obj,target)
    camera_data.type='ORTHO'
    camera_data.ortho_scale=scale
    camera_data.clip_end=3500
    s.camera=camera_obj
    # Large luminous cards give readable highlights along the bezel and shell curves.
    def light(name,position,power,color,size,size_y):
        d=bpy.data.lights.new(name,'AREA')
        d.energy=power
        d.shape='RECTANGLE'
        d.size=size
        d.size_y=size_y
        d.color=color
        ob=bpy.data.objects.new(name,d)
        stage.objects.link(ob)
        ob.location=Vector(position)+Vector((0,0,target[2]))
        aim(ob,target)
    if floor:
        mesh=bpy.data.meshes.new('Studio sweep')
        mesh.from_pydata([(-2000,-2000,studio_floor_z),(2000,-2000,studio_floor_z),(2000,2000,studio_floor_z),(-2000,2000,studio_floor_z)],[],[(0,1,2,3)])
        obj=bpy.data.objects.new('Backdrop',mesh)
        stage.objects.link(obj)
        material(obj,ground)
    light('Softbox  ·  key',(-125,-155,225),655000,(1.0,.94,.84),225,145)
    light('Softbox  ·  edge',(35,140,160),690000,(.87,.96,1),200,62)
    light('Softbox  ·  fill',(175,-20,105),270000,(.76,.87,1),160,200)
    if not floor:
        light('Softbox  ·  reverse',(-45,-150,-125),385000,(1,.95,.85),200,100)
    s.world=bpy.data.worlds.new('Studio environment')
    s.world.use_nodes=True
    s.world.node_tree.nodes['Background'].inputs[0].default_value=(.36,.43,.43,1)
    s.world.node_tree.nodes['Background'].inputs[1].default_value=.32
    s.render.engine='CYCLES'
    s.cycles.samples=64
    s.cycles.use_denoising=False
    s.cycles.max_bounces=5
    s.view_settings.view_transform='AgX'
    s.render.resolution_x,s.render.resolution_y=res
    s.render.resolution_percentage=100
    s.render.image_settings.color_mode='RGB'
    # Keep studio geometry out of the modeling viewport.
    for ob in stage.objects:
        ob.hide_set(True,view_layer=s.view_layers[0])
    s.display.shading.color_type='MATERIAL'
    return camera_obj

# A true orthographic face view shares editable part collections with Scene 01.
plan = new_scene('07  ·  Face button layout')
for group in scene.collection.children:
    plan.collection.children.link(group)
plan_camera = setup(plan,(0,-7,245),(0,-7,0),230,(1600,1050),True)
plan_camera.rotation_euler = (0,0,0)
setup(scene,(43,-194,217),(0,-7,-2),230,(1600,1050),True)
setup(exploded,(80,-290,155),(0,3,43),275,(1500,1050),True)
rear_camera=setup(rear,(87,185,63),(23,46,0),124,(1500,900),True)
setup(service_view,(35,-158,249),(0,-7,-15),223,(1500,950),True)
# Use the original assembly's meshes and rotate the lid to show the screw heads.
stick_view = new_scene('05  ·  Twin-stick board installed')
for group in (bare_lid, adapter_group):
    unit=instance(stick_view,group,(0,0,inverted_lid_z))
    unit.rotation_euler.y=math.pi
setup(stick_view,(28,-121,224),(0,STICK_Y+7,-7),118,(1400,900),True)
for x,y in joystick_centers:
    for sample in range(72):
        a=math.tau*sample/72
        ok, pos, *_=top.ray_cast((x+12.9*math.cos(a),y+12.9*math.sin(a),18),(0,0,-1),distance=8)
        assert ok and abs(pos.z-13)<.02, ('Dust boot bearing surface',x,y,sample)
scene['Dual-stick shaft pitch (mm)']=AXIS_PITCH
scene['Donor PCB reference']='Aftermarket PS2 twin-stick daughterboard, Gcores article 150570'
scene['Reference URL']='https://www.gcores.com/articles/150570'

# Rest the loose module on the studio floor. Link the same board and mechanisms
# used in the assembled controller so its inspection view stays in sync.
module_view = new_scene('06  ·  PS2 twin-stick module')
loose_module = bpy.data.collections.new('Loose daughterboard with both mechanisms')
for obj in adapter_group.objects:
    if obj not in hardware:
        loose_module.objects.link(obj)
lowest_z = min((obj.matrix_world @ Vector(corner)).z
               for obj in loose_module.objects if obj.type == 'MESH' for corner in obj.bound_box)
drop = studio_floor_z + .01 - lowest_z
instance(module_view, loose_module, (0, 0, drop))
setup(module_view,(26,STICK_Y-121,drop+120),(0,STICK_Y+3,drop+1.8),99,(1600,920),True)
# Show the top-edge assembly as on a workbench. Both inner faces use the
# actual molded parts, with the upper housing turned over behind the board.
edge_view = new_scene('08  ·  Direct cable at the DevKitC')
edge_view.collection.children.link(board_group)
edge_view.collection.children.link(cable_group)
edge_view.collection.children.link(base_group)
edge_view.collection.children.link(shoulder_group)
upper_inner = instance(edge_view, bare_lid, (-62.0, 128.0, inverted_lid_z))
upper_inner.rotation_euler.x = math.pi
setup(edge_view, (25, -75, 178), (2, 55, -5), 142, (1600, 1000), True)

readme=bpy.data.texts.new('阅读我  ·  M12-R12')
readme.write(f"""PlayLink M12-R12｜模块化 Wi-Fi 手柄
基于 ecojust/PlayLink 的 M12-Modular-Grid 模型与生成脚本改型。
https://github.com/ecojust/PlayLink/tree/master/reference/joystick-design

01 整机斜视，02 分解，03 右肩侧穿线孔与连续数据线（默认打开），04 一体上盖背面，05 子板在上盖内的固定方式，06 独立双摇杆子板，07 按钮正投影，08 顶边 ESP32 的上下壳定位结构。
每 Blender 单位代表 1 mm。实物维护时，拆开底壳并断开相应按钮接线，从内侧松开按钮螺母，再将按钮从正面抽出；如拆机板妨碍工具操作，可松开固定螺钉，整板取下。
拆换按键时，在 01a 集合选取 bezel（外圈）父对象并移动，整颗按钮会随动；同时对调目标位置的堵头，按新接线设置固件功能。
三排共有 6、7、6 个孔，合计 19 个 Ø12.3 mm 按钮位。11 颗按钮和 8 个堵头装在一体上盖上，承压厚 2.6 mm。方向键与 ABXY 的横纵对置中心距为 {2*KEY_RADIUS:g} mm。方向右键、SELECT、START、MODE 和 X 在中排连续排列，相邻中心距均为 {CENTER_KEY_PITCH:.2f} mm。两侧圆角握把向外展开，内缘收腰，掌垫位于握持面。
ESP32-DevKitC V4 沿肩键侧顶边竖装，底壳承托 PCB 切边，两只可拆绝缘护套随板落入导座。上盖的两枚硅胶泡棉垫闭合后压住板边。场景 08 可查看两半壳内侧。裸壳最大厚度 {body_top_z-body_bottom_z:.1f} mm。
一根低外形直角 Micro-B 数据线直接插入开发板板载接口，线身从右肩内侧经过 Ø4.20 mm 的两半圆角孔引出。参考外径 3.0 mm。开盖后把已带插头的数据线放进下壳开口槽，合盖。换线时先断开主机，卸开四颗 M2.5 × 20 合壳螺钉，再打开上盖、抬出线身，握住公头沿 +X 拔出。孔口允许线身滑动，需避免外拉力传到板载接口。
载板与天线外形依据乐鑫 ESP32-DevKitC V4 尺寸图：https://dl.espressif.com/dl/schematics/esp32_devkitc_v4_dimensions.pdf
双摇杆使用机核《组装和原装差多少？拆解修复两只PS2手柄》前半段组装柄中的双摇杆子板。两个机芯连在同一块拆机小板上，从背面穿过原有两个中部固定孔锁在上盖螺柱上。
https://www.gcores.com/articles/150570
本模型按照片估算轴距 {AXIS_PITCH:g} mm，轴线 Y={STICK_Y:g} mm。打样前用手头子板实测轴距、固定孔、定位孔、板厚与轴高，再确定螺钉规格。
本文件为机械设计样机。摇杆摆角、USB 线材兼容性、接线、打印公差及握持感受需用实物验证。
""")
bpy.context.window.scene=rear
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=None
for sc in bpy.data.screens:
    for area in sc.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active
            sp.clip_end=3200
            sp.overlay.show_overlays=True
            sp.overlay.show_floor=False
            sp.overlay.show_axis_x=False
            sp.overlay.show_axis_y=False
            sp.overlay.show_extras=False
            sp.overlay.show_relationship_lines=False
            sp.overlay.show_cursor=False
            sp.shading.type='SOLID'
            sp.shading.color_type='MATERIAL'
            sp.shading.light='STUDIO'
            sp.shading.show_cavity=True
            sp.shading.cavity_type='WORLD'
            r=sp.region_3d
            r.view_rotation=rear_camera.rotation_euler.to_quaternion()
            r.view_perspective='CAMERA'
            r.view_camera_zoom=10
            r.view_distance=238
            r.view_location=(0,-7,0)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'M12-R12.blend'),compress=True)
