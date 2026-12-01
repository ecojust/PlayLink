import math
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

top_group, base_group, board_group, buttons_group, wire_group, fastener_group, grid_group, plug_group = [
    collection(name) for name in ('Top shell', 'Back shell', 'ESP32 DevKitC V4 reference', '11 panel switches', 'Representative wire routing', 'Fasteners and board retainers', '25-position removable panel', 'Silicone snap-in plugs')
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

# The plan outline is original and mirror-symmetric about X=0.
right=[(0,53),(26,53),(63,53),(91,53),(104,52),(111,48),(114,40),
       (115,26),(115,8),(113,-19),(109,-40),(101,-59),(90,-68),
       (76,-67),(67,-64),(58,-63.1),(48,-63.4),(33,-63.7),(16,-63.7),(0,-63.7)]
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
top=shell('Top shell | interchangeable panel seat',[(8,13),(4,12.3),(1.1,10),(0,7),(0,.25),(2.5,.25),(2.5,6.4),(3.4,7.5),(6.6,8.8)],upper,top_group)
base=shell('Back shell | locating lip',[(7.0,-26),(3.5,-25.1),(1,-22.2),(0,-17),(0,0),(2.83,0),(2.83,2.6),(4.16,2.6),(4.16,-17),(4.7,-20),(6.1,-22.7),(7,-23.4)],lower,base_group)

PITCH_X=20.5
PITCH_Y=18.5
CENTER_Y=8
HOLE_RADIUS=6.15
PLATE_SIZE=(202.0,62.0)
layout={
    (0,1):('UP',blue,'↑'),(2,1):('DOWN',blue,'↓'),
    (1,1):('LEFT',blue,'←'),(1,2):('RIGHT',blue,'→'),
    (0,6):('Y',yellow,'Y'),(2,6):('A',green,'A'),
    (1,6):('X',purple,'X'),(1,7):('B',red,'B'),
    (1,3):('SELECT',white,'SELECT'),(1,4):('START',white,'START'),(1,5):('MODE',white,'MODE'),
}
grid={(row,col):((col-4)*PITCH_X+(PITCH_X/2 if row!=1 else 0),
                 CENTER_Y+(1-row)*PITCH_Y) for row in range(3) for col in range(9 if row==1 else 8)}
keys=[(name,*grid[slot],m,glyph) for slot,(name,m,glyph) in layout.items()]
empty_slots=[slot for slot in sorted(grid) if slot not in layout]
mounts=[(-105.5,3),(105.5,3),(-87,-46),(87,-46)]
panel_screws=[(x,CENTER_Y+y) for x in (-97.4,97.4) for y in (-27.0,27.0)]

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

plate_finish=mat('Warm ivory | interchangeable faceplate',(.54,.66,.63))
plate=rounded_prism('Removable plate | 202 × 62 × 2.6 mm',*PLATE_SIZE,3,10.4,13,plate_finish)
move(plate,grid_group)
boolean(top,rounded_prism('Pocket',202.5,62.5,3.25,10.4,15))
boolean(top,rounded_prism('Open span',192.0,52.8,4.0,7.0,12))
grouped_boolean(plate,[cyl('M12 opening',x,y,10,14,HOLE_RADIUS) for x,y in grid.values()])
grouped_boolean(top,[cyl('Faceplate screw boss',x,y,5.2,10.4,2.5) for x,y in panel_screws],'UNION')
grouped_boolean(top,[cyl('M2 faceplate pilot',x,y,5.8,10.7,.84,n=40) for x,y in panel_screws])
grouped_boolean(plate,[cyl('M2 clearance',x,y,9.8,14,1.15,n=40) for x,y in panel_screws])
for rib_y in (CENTER_Y - PITCH_Y/2, CENTER_Y + PITCH_Y/2):
    rib=cub('Integral panel stiffener', (0,rib_y,9.12),(183,1.5,2.68))
    bevel=rib.modifiers.new('Rounded rib ends','BEVEL')
    bevel.width=.45
    bevel.segments=3
    bpy.context.view_layer.objects.active=rib
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    boolean(plate,rib,'UNION')
AXIS_PITCH = 44.5  # mm, center-to-center design datum
joystick_centers = [(-AXIS_PITCH/2, -40.0), (AXIS_PITCH/2, -40.0)]
grouped_boolean(top,[cyl('Ø24 joystick aperture',x,y,6.1,16,12.0,n=96)
                     for x,y in joystick_centers])
shoulder_sites=[('L shoulder',-78,blue),('R shoulder',78,red)]
shoulder_y=53.75
shoulder_z=-9.65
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
port = cub('Radiused USB opening', (0, 50, -17.35), (15.6, 30, 8.4))
edge = port.modifiers.new('Cable-friendly corners', 'BEVEL')
edge.width = 1.5
edge.segments = 6
bpy.context.view_layer.objects.active = port
bpy.ops.object.modifier_apply(modifier=edge.name)
boolean(base, port)
# Shallow relief and end stop for the PCB edge at the curved inner rear wall.
boolean(base, cub('PCB rear edge relief', (0, 47.45, -19.55), (28.5, 2.6, 2.2)))

grouped_boolean(top,[cyl('Upper screw tower',x,y,-5,11.1,3.85) for x,y in mounts],'UNION')
grouped_boolean(top,[cyl('M2.5 pilot',x,y,-5.4,5,1.03,n=40) for x,y in mounts])
grouped_boolean(base,[cyl('Lower screw tower',x,y,-24.5,-5.25,3.7) for x,y in mounts],'UNION')
grouped_boolean(base,[cyl('M2.5 pass-through',x,y,-27,-4.7,1.45,n=40) for x,y in mounts])
grouped_boolean(base,[cyl('Screw head counterbore',x,y,-28,-22.2,2.65,n=48) for x,y in mounts])

rails=[]
for side in (-1,1):
    rails.extend([cub('PCB side ledge',(side*13.65,20.25,-22.10),(1.5,47,3.5)),
                  cub('PCB side fence',(side*15.15,20.25,-21.2),(1.7,47,5.8))])
for x in (-12.9,12.9):
    rails.append(cub('PCB front stop',(x,-7.20,-21.3),(3.1,1.9,5.2)))
# Each rail component is fused sequentially to prevent overlap between cutters.
for o in rails: boolean(base,o,'UNION')
for x in (-18,18):
    boolean(base,cyl('Board retainer screw boss',x,32.25,-24.0,-18.45,2.6),'UNION')
    boolean(base,cyl('M2 retainer pilot',x,32.25,-22.7,-17.6,.83,n=40))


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


for x,y in panel_screws:
    screw_head=turned('M2 low profile head',[(1.75,13.0),(1.95,13.12),(1.95,13.55),(1.65,13.7)],metal,radial=48)
    part(grid_group,'M2 faceplate screw head',screw_head,(x,y,0))

joysticks=collection('2 optional lower joystick envelopes')
axis_cap=turned('Thumbstick cap reference',[(4.3,12.9),(8.2,14),(9.4,16.3),
                (9.6,17.3),(8.95,18.6),(7.5,19.4),(4.5,19.5),(.08,19.55)],black)
for i,(x,y) in enumerate(joystick_centers,1):
    part(joysticks,f'Analog {i} • thumb cap reference',axis_cap,(x,y,0))
    move(cyl('Analog shaft envelope',x,y,5.5,17.4,2.7,metal),joysticks)

# Board sits on the ledges. USB overhang and tall components are modeled by envelopes.
for o in [
    cub('PCB 54.4 × 27.9 reference',(0,14,-19.55),(27.9,54.4,1.6),pcb),
    cub('WROOM-32D module reference',(0,-2,-17.5),(18.0,25.0,2.5),metal),
    cub('Antenna zone',(0,-10,-16.15),(18.0,6.0,.2),black),
    cub('Micro USB connector envelope',(0,39.5,-17.35),(8.0,8.0,2.8),metal),
    cub('USB to UART area',(0,26.5,-17.9),(7,7,1.5),black),
]:
    move(o,board_group)
for side in (-1,1):
    move(cub('Header strip',(side*11.45,14,-17.55),(2.45,47.55,2.4),black),board_group)
    for i in range(19):
        move(cub('Header pin',(side*11.45,14+(i-9)*2.54,-14.05),(.64,.64,7.3),gold),board_group)

# Pair of removable side retainers holds the PCB edges clear of the headers.
for side in (-1,1):
    o=cub('Side retainer | M2 screw', (side*16.45,25,-17.7),(6.25,5.5,1.5),metal)
    boolean(o,cyl('M2 clearance',side*18,25,-19,-16.8,1.1,n=40))
    move(o,fastener_group)

# Shift the entire PCB and its clips together with the revised bottom supports.
for component in list(board_group.objects) + list(fastener_group.objects):
    component.location.y += 7.25

def cable(name,points,m):
    d=bpy.data.curves.new(name,'CURVE')
    d.dimensions='3D'
    d.resolution_u=16
    d.bevel_depth=.43
    d.bevel_resolution=3
    s=d.splines.new('BEZIER')
    s.bezier_points.add(len(points)-1)
    for bp,pt in zip(s.bezier_points,points):
        bp.co=pt
        bp.handle_left_type=bp.handle_right_type='AUTO'
    obj=bpy.data.objects.new(name,d)
    wire_group.objects.link(obj)
    material(obj,m)
for x,y,end in [(*grid[(1,2)],20),(*grid[(1,6)],12),(*grid[(1,4)],4)]:
    for shift,m in [(-2.3,wire),(2.3,ground)]:
        side=-1 if x<=0 else 1
        cable('Wire bend reference',[(x+shift,y,.2),(x+shift,y-1.1,-4.2),(side*18,y-1,-5.6),
                                    (side*15,end+7.25,-7.5),(side*11.45,end+7.25+shift/4,-10.4)],m)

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

for o in (top,base,plate): validate(o)

assert len(shoulder_group.objects)==16
for _,x,_ in shoulder_sites:
    assert not base.ray_cast((x,56,shoulder_z),(0,-1,0),distance=9)[0]
    assert base.ray_cast((x+7,56,shoulder_z),(0,-1,0),distance=9)[0]
    hit,seat,*_=base.ray_cast((x+7,44,shoulder_z),(0,1,0),distance=10)
    assert hit and abs(seat.y-(shoulder_y-2.6))<.01
    assert abs(x)-8.75>7
print('Two shoulder seats, through holes and USB lateral clearance verified.',flush=True)
for slot,(x,y) in grid.items():
    hole_hit=plate.ray_cast((x,y,15),(0,0,-1),distance=6)[0]
    web_hit=plate.ray_cast((x+6.7,y,15),(0,0,-1),distance=6)[0]
    assert not hole_hit and web_hit, slot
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
assert len(grid)==25 and len(plug_group.objects)==14
for y in (CENTER_Y+PITCH_Y,CENTER_Y-PITCH_Y):
    assert plate.ray_cast((4.48*PITCH_X,y,15),(0,0,-1),distance=6)[0]
assert all(math.hypot(x-u,y-v)>=17.5 for i,(x,y) in enumerate(grid.values())
           for u,v in list(grid.values())[i+1:])
print('Verified: 3 staggered rows, 25 through-holes, 11 switches and 14 plug positions.',flush=True)
print('Shell extent [mm]:',tuple(round(a,2) for a in base.dimensions),flush=True)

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
coat(plate_finish,(.65,.66,.565),.38,.12)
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
ink_dark=coat(mat('Print  |  oxide',(.07,.13,.107)),(.07,.13,.107),.5)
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

# Place top markings on the horizontal part of the lid.
print_mark('Product makers mark','PlayLink',-84,43.0,13.035,6.6,top_group,ink,boldfont)
print_mark('Series mark','M12   /   R3',89,43.0,13.045,6.1,top_group,ink,boldfont,'RIGHT',1.06)
for i,h in enumerate((2.0,3.5,5.1)):
    stripe=cub('Signal mark',(-91.7+i*1.65,42.5,13.045),(1.02,h,.07),saffron)
    move(stripe,top_group)
for row,y in enumerate((26.5,8,-10.5)):
    print_mark('Faceplate row index','ABC'[row],-96,y,13.03,3.1,grid_group,ink_dark,monofont,'CENTER')
    print_mark('Faceplate row capacity',('08','09','08')[row],96,y,13.03,2.65,grid_group,ink_dark,monofont,'CENTER')
# Replace plain cylindrical screw-head references with a hex-drive recess.
for head in list(grid_group.objects):
    if not head.name.startswith('M2 faceplate screw'): continue
    x,y,_=head.location
    boolean(head,cyl('socket cut',x,y,13.24,14.1,.82,n=6))


# A single replaceable dual-analog assembly mounts to four top-shell posts.
adapter_group = collection('Shared dual-stick PCB assembly')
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

pitch = joystick_centers[1][0] - joystick_centers[0][0]
axis_y = joystick_centers[0][1]
assert abs(joystick_centers[1][1] - axis_y) < .001 and pitch >= 40
pcb_bottom, pcb_top = -5.5, -3.9
half = pitch/2
board_half = 41.
board_back_y = -6.
board_front_y = -54.

def pcb_component(name,center,size,finish,edge=0.):
    item = cub(name,center,size,finish)
    if edge:
        service_round_edges(item,edge)
    move(item,adapter_group)
    return item

# Asymmetric copper and electronics footprints are oriented the same way
# on both sides. Keep the purchased mechanism and the through-board hardware
# spatially attached to the PCB in the exploded assembly.
for obj in list(joysticks.objects):
    if 'shaft envelope' in obj.name:
        move(obj,adapter_group)
        obj.name = ('SL' if obj.location.x<0 else 'SR') + ' | analog lever extension'
    elif 'thumb cap' not in obj.name:
        bpy.data.objects.remove(obj,do_unlink=True)

def circuit_outline():
    # DS2-inspired outline: a broad rear bridge and two palm-side lobes
    # separated by a deep notch. Radii and fixing points suit this housing.
    # Build a mirrored planar cubic path from the rear center to front center.
    pts = [(0.,board_back_y)]
    def line(point):
        pts.append(point)
    def cubic(a,b,end):
        start=Vector(pts[-1])
        a,b,end=Vector(a),Vector(b),Vector(end)
        for step in range(1,13):
            t=step/12
            p=(1-t)**3*start+3*(1-t)**2*t*a+3*(1-t)*t*t*b+t**3*end
            pts.append(tuple(p))
    line((38.5,board_back_y))
    cubic((39.88,-6.),(41.,-7.12),(41.,-8.5))
    line((41.,-42.0))
    cubic((41.,-45.2),(40.6,-48.2),(37.7,-50.0))
    cubic((34.4,-53.4),(29.7,board_front_y),(half,board_front_y))
    cubic((half-8.1,board_front_y),(half-13.7,-49.3),(half-14.,-43.0))
    line((half-14.3,-37.1))
    cubic((half-14.4,-35.5),(half-15.0,-34.9),(half-16.9,-34.9))
    line((0.,-34.9))
    pts += [(-x,y) for x,y in reversed(pts[1:-1])]
    n=len(pts)
    vs=[(x,y,z) for z in (pcb_bottom,pcb_top) for x,y in pts]
    fs=[tuple(reversed(range(n))),tuple(range(n,n*2))]
    fs.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    mesh=bpy.data.meshes.new('One-piece FR4 substrate')
    mesh.from_pydata(vs,[],fs)
    mesh.update()
    recalc(mesh)
    o=bpy.data.objects.new('DA-01 | shared dual analog PCB',mesh)
    adapter_group.objects.link(o)
    material(o,pcb)
    # Accommodate every interchangeable M12 on the front row even where the
    # board extends under the faceplate. The open edge also admits wiring.
    probes=[(x,y) for (row,col),(x,y) in grid.items() if row==2 and abs(x)<board_half-5.]
    assert len(probes)==4
    grouped_boolean(o,[cyl('M12 modular clearance',x,y,-6.1,-3.2,7.2,n=72) for x,y in probes])
    return o

shared_pcb = circuit_outline()
shared_pcb['Axis pitch (mm)']=pitch
shared_pcb['Mechanism reference']='RKJXV1224005 mechanical envelope, 17.8 × 21.3 × 11.2 mm. Illustrative pin layout.'
shared_pcb['Substrate envelope (mm)']=[2*board_half,board_back_y-board_front_y,1.6]
shared_pcb['Assembly']='One removable PCB. Four M2 × 6 screws enter from below; remove before lifting board from top-shell posts.'

pot_plastic=coat(mat('Dual analog | potentiometer mold',(.055,.265,.182)),(.055,.265,.182),.51)
copper=coat(mat('Dual analog | plated pads',(.56,.33,.09)),(.56,.33,.09),.28,.72)
solder=coat(mat('Dual analog | solder',(.45,.49,.48)),(.45,.49,.48),.30,.8)
# The four bosses are deliberately away from the cap boots and the center header.
board_mounts = [(side*(half+15.9),-45.8) for side in (-1,1)]
board_mounts += [(side*(half-9.4),-25.4) for side in (-1,1)]
shared_pcb['Mount coordinates (mm)'] = str([(round(x,2),y) for x,y in board_mounts])
openings = [cyl('PCB M2 clearance',x,y,-5.8,-3.6,1.15,n=36) for x,y in board_mounts]
pads = []

# Record each plated through hole once; the board cuts are performed as a batch.
def pcb_pin(name,x,y,hole,pad,pin_width,pin_depth,pin_z):
    openings.append(cyl('PTH',x,y,-5.8,-3.6,hole,n=24))
    pads.append((x,y,hole,pad))
    low,high=pin_z
    return pcb_component(name,(x,y,(low+high)/2),(pin_width,pin_depth,high-low),metal)

for side,(x,y) in enumerate(joystick_centers):
    ref = ('SL','SR')[side]
    # Stamped cage, open crown, gimbal and two perpendicular sensor housings.
    chassis = pcb_component(ref+' | stamped gimbal cage',(x,y,1.50),(14.1,14.1,10.8),metal,.52)
    boolean(chassis,cyl('Floating pivot aperture',x,y,3.1,7.4,5.32,n=64))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36,ring_count=20,radius=4.15,location=(x,y,3.15))
    pivot=bpy.context.object
    pivot.name=ref+' | polymer ball pivot'
    material(pivot,black)
    for f in pivot.data.polygons: f.use_smooth=True
    move(pivot,adapter_group)
    for sense in (0,1):
        if sense==0:
            center=(x+7.67,y,.54)
            dims=(2.46,10.45,8.6)
        else:
            center=(x,y+8.60,.54)
            dims=(10.45,4.08,8.6)
        pcb_component(ref+(' | X potentiometer',' | Y potentiometer')[sense],center,dims,pot_plastic,.70)
        # Exposed axis-bearing discs are perpendicular to their control axes.
        hub=cyl(ref+' | sensor pivot hub',0,0,-.22,.22,2.38,black,n=40)
        hub.rotation_euler=(math.pi/2,0,0) if sense==1 else (0,math.pi/2,0)
        hub.location=(x,y+10.48,1.05) if sense==1 else (x+8.70,y,1.05)
        move(hub,adapter_group)
        for shift in (-2.55,0,2.55):
            ux,uy=(x+7.65,y+shift) if sense==0 else (x+shift,y+8.55)
            pcb_pin(ref+' | potentiometer lead',ux,uy,.48,.82,.48,.35,(-7.3,-2.8))
    pcb_component(ref+' | stick press switch',(x,y-8.65,-1.90),(6.2,3.9,4),black,.32)
    for shift in (-2.05,2.05):
        pcb_pin(ref+' | push switch lead',x+shift,y-8.6,.47,.80,.45,.34,(-7.1,-3))
    for dx in (-6.1,6.1):
        for dy in (-5.3,5.3):
            pcb_pin(ref+' | cage retention tab',x+dx,y+dy,.78,1.12,1.12,.44,(-7.45,-2.9))
    # Two left-side folded feet establish the full housing width.
    for dy in (-4.4,4.4):
        pcb_component(ref+' | folded cage foot',(x-7.55,y+dy,-3.53),(2.70,1.8,.74),metal,.16)

# A single small-pitch service connector brings out four analog outputs and
# two push switch lines, plus shared supply and ground. Pinout is conceptual.
header_y=-21.3
header=pcb_component('J1 | keyed 8-way harness receptacle',(0,header_y,-1.16),(18.5,4.9,5.48),white,.27)
boolean(header,cub('Connector mouth',(0,header_y,.89),(16.5,3.36,4.05)))
boolean(header,cub('Latch key',(0,header_y+2.1,.70),(4.3,1.45,2.15)))
for i in range(8):
    pcb_pin('J1 | socket contact',-7+2*i,header_y,.48,.80,.46,.40,(-7.1,.62))
grouped_boolean(shared_pcb,openings)

# Shared mesh datablocks for annular copper lands and visible solder fillets.
pad_tools={}
for x,y,r0,r1 in pads:
    key=(r0,r1)
    if key not in pad_tools:
        ring=turned('Copper annulus',[(r0,0),(r1,0),(r1,.035),(r0,.035)],copper,radial=28,closed=True)
        joint=turned('Solder meniscus',[(r0*.64,-.71),(r0*.69,-.54),(r0*.76,-.36),(r1*.76,-.14),(r1*.96,-.03),(r0*.63,-.03)],solder,radial=28,closed=True)
        pad_tools[key]=(ring,joint)
    ring,joint=pad_tools[key]
    part(adapter_group,'PTH | component land',ring,(x,y,pcb_top))
    part(adapter_group,'PTH | solder land',ring,(x,y,pcb_bottom-.035))
    part(adapter_group,'PTH | solder joint',joint,(x,y,pcb_bottom))

# Direct screw retention permits the whole PCB to be replaced as a unit.
for i,(x,y) in enumerate(board_mounts):
    boolean(top,cyl('PCB fixing boss',x,y,pcb_top,9.95,3.05,n=48),'UNION')
    boolean(top,cyl('M2 pilot',x,y,pcb_top-.5,2.25,.85,n=36))
    screw = service_round_edges(cyl(f'F{i+1} | M2×6 PCB screw',x,y,-7.0,pcb_bottom,1.84,metal,n=48),.14)
    boolean(screw,cyl('M2 shank',x,y,pcb_bottom-.12,.50,1.,n=32),'UNION')
    boolean(screw,cyl('Hex socket',x,y,-7.5,-6.2,.87,n=6))
    move(screw,adapter_group)
    assert not world_ray(shared_pcb,(x,y,-6.0),(0,0,1),2.4)
    assert not world_ray(top,(x,y,pcb_top-.04),(0,0,1),5.9)
    assert world_ray(top,(x+1.6,y,pcb_top-.04),(0,0,1),.17)
    assert min(math.hypot(x-jx,y-jy) for jx,jy in joystick_centers)>13+3.05

print_mark('PCB ID silkscreen','PlayLink  /  DA-01',0,-30.15,pcb_top+.04,2.2,adapter_group,ink,boldfont,'CENTER')
print_mark('PCB interface silkscreen','J1    8P',0,-25.1,pcb_top+.04,1.5,adapter_group,ink,monofont,'CENTER')
for side,(x,y) in enumerate(joystick_centers):
    print_mark('Stick ID silkscreen',('L','R')[side],x+11.3,y-9.8,pcb_top+.04,2.4,adapter_group,ink,boldfont,'CENTER')

validate(shared_pcb)
validate(top)
validate(base)
base_tree=service_bvh(base)
pcb_tree=service_bvh(shared_pcb)
assert not pcb_tree.overlap(base_tree)
for item in adapter_group.objects:
    if item.type=='MESH':
        assert not service_bvh(item).overlap(base_tree),('Board / base interference',item.name)
bpy.context.view_layer.update()
# A tall M12 barrel can extend beyond the simplified upstream switch terminals.
# Confirm solid-free passage up to radius 6.8 at every projected lower-row slot.
for (row,col),(x,y) in grid.items():
    if row==2 and abs(x)<board_half-5:
        for i in range(32):
            rx,ry=x+6.8*math.cos(math.tau*i/32),y+6.8*math.sin(math.tau*i/32)
            assert not world_ray(shared_pcb,(rx,ry,-6.0),(0,0,1),2.6)
for part_group in (buttons_group,board_group):
    for item in part_group.objects:
        if item.type=='MESH':
            assert not service_bvh(item).overlap(pcb_tree),('PCB/component interference',item.name)
# In the board overlap region the DevKit RF module is the highest part. Test
# the actual shapes of both assemblies, including the new connector/pin tails.
component_trees = [(o.name,service_bvh(o)) for o in adapter_group.objects if o.type=='MESH']
for other in board_group.objects:
    if other.type!='MESH': continue
    other_tree=service_bvh(other)
    for component_name,component_tree in component_trees:
        assert not component_tree.overlap(other_tree),('Daughterboard/DevKit overlap',component_name,other.name)
wall_gap=min(base_tree.find_nearest(shared_pcb.matrix_world@v.co)[3] for v in shared_pcb.data.vertices)
print(f'Unified PCB verified: {pitch:g} mm axis spacing, 82 × 48 × 1.6 mm, {len(pads)} PTHs, {len(board_mounts)} M2 mounts; {wall_gap:.2f} mm sampled board-to-shell clearance, no PCB/M12/DevKit intersections.',flush=True)

# A nominal Micro-B mating reference, including an actual open front.
usb = next(o for o in board_group.objects if o.name.startswith('Micro USB connector'))
boolean(usb,cub('Micro-B mouth', (0,49.6,-17.35), (6.96,3.4,1.92)))
service_round_edges(usb, .095, 3)
move(cub('Micro-B tongue envelope',(0,49.1,-17.55),(5.3,2.6,.55),black),board_group)
usb.name = 'Micro-B shield | mating face 50.75 Y'
# Pass a 14 × 7 mm rectangular cable overmold through the enclosure wall.
for sx in (-7.,0.,7.):
    for sz in (-3.5,0.,3.5):
        assert not world_ray(base,(sx,56,-17.35+sz),(0,-1,0),7.8)
print('Shared PCB fitted; USB plug envelope clears rear shell.')


# Extend the palm horns beyond the last screw tower. The same planar mapping
# applies to every shell ring, including the lower shell's registration lip.
def palm_xy(x, y):
    w = min(1.0, max(0.0, (-y - 50.25) / 18.3))
    w = w * w * (3 - 2 * w)
    # Only the palm wings flare. Keep the rigid common PCB, circular shaft
    # apertures and central standoff contacts on the same mechanical datums.
    lateral = min(1., max(0., (abs(x) - 51.) / 17.))
    w *= lateral * lateral * (3. - 2. * lateral)
    s = -1 if x < 0 else 1
    return x + s * 2.8 * w, y - 13.0 * w

for housing in (base, top):
    for vertex in housing.data.vertices:
        vertex.co.x, vertex.co.y = palm_xy(vertex.co.x, vertex.co.y)
    housing.data.update()
bpy.context.view_layer.update()

grip_finish = mat('Grip | ribbed elastomer', (.038, .060, .055))
grip_finish.roughness = .77
# The footprint turns around the tip, staying clear of the moving analog cap.
# The surface below each sample is measured on the finished shell in mm.
pad_outline = [Vector(p) for p in [
    (103., -25.8), (107.8, -26.0), (108.2, -32.5), (105.2, -43.4),
    (99.4, -55.5), (91.3, -62.7), (84.4, -64.5), (77.4, -62.0),
    (70.2, -56.9), (70.8, -53.5), (79.6, -49.0), (87.0, -41.6),
    (94.6, -31.9)
]]
pad_center = Vector((90.4, -46.2))

def palm_outline_at(t):
    i = int(t)
    u = t - i
    a, b, c, d = [pad_outline[(i + j) % len(pad_outline)] for j in (-1, 0, 1, 2)]
    return .5 * (2*b + (-a+c)*u + (2*a-5*b+4*c-d)*u*u + (-a+3*b-3*c+d)*u*u*u)

def grip_height(side, x, y, radial):
    hit, co, normal, idx = top.ray_cast((x, y, 26), (0, 0, -1), distance=20)
    if not hit:
        raise RuntimeError(f'Palm pad exceeds shell surface at {x}, {y}')
    # Smooth narrow grooves along a family of gently bowed lines. The last
    # 1.7 mm at the perimeter rolls down to a soft continuous lip.
    fade = min(1., (1.0-radial)*11.)
    fade = fade*fade*(3.-2.*fade)
    offset_x = side*x - 87.
    phase = (y + .52*offset_x + .008*offset_x**2)/3.2
    groove = (.5 + .5*math.cos(math.tau*phase))**5
    height = .24 + (.67 + .22*(1-radial**2) - .38*groove)*fade
    return co.z, co.z + height

def palm_pad(side):
    spokes = len(pad_outline) * 12
    levels = 66
    faces = []
    verts = []
    cx, cy = palm_xy(side*pad_center.x, pad_center.y)
    _, z = grip_height(side, cx, cy, 0.)
    verts.append((cx,cy,z))
    for level in range(1, levels+1):
        r = level/levels
        for k in range(spokes):
            boundary = palm_outline_at(k*len(pad_outline)/spokes)
            p = pad_center.lerp(boundary, r)
            x, y = palm_xy(side*p.x,p.y)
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
            hit,co,_,_ = top.ray_cast((x,y,26),(0,0,-1),distance=20)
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

for obj in (top, base, plate):
    validate(obj)
assert len([o for o in buttons_group.objects if o.parent is None])==11
for row in range(3):
    assert abs(sum(x for (r,c),(x,y) in grid.items() if r==row))<1e-6
# Check nominal full-radius nut clearance along length of stiffeners.
assert PITCH_Y/2 - .75 - 7.95 >= .54
for x in (-82,0,82):
    for y in (CENTER_Y - PITCH_Y/2,CENTER_Y + PITCH_Y/2):
        hit,loc,*_=plate.ray_cast((x,y,4),(0,0,1))
        assert hit and loc.z < 8

for datablock, tag in [(upper,'01  |  Spruce enamel'),(lower,'02  |  Basalt nylon'),(plate_finish,'03  |  Mineral faceplate'),(rubber,'04  |  Sage silicone')]:
    datablock.name=tag
for grp,newname in [(grid_group,'02   Faceplate  ·  25 positions'),(top_group,'03   Front housing & palm pads'),(base_group,'07   Lower housing'),(buttons_group,'01a   M12 keys  ·  select bezel to move'),(plug_group,'01b   Silicone blanks'),(shoulder_group,'06   Shoulder keys'),(board_group,'08   ESP32 DevKitC'),(wire_group,'09   Harness references'),(fastener_group,'08b   Board retainers'),(joysticks,'04a   Thumbsticks'),(adapter_group,'04b   Dual-axis daughterboard')]:
    grp.name=newname

scene.name='01  ·  Assembled'
dest=Path(__file__).resolve().parent
scene['Source']='ecojust/PlayLink • reference/joystick-design • M12 Modular Grid'
scene['Shell width / length (mm)']=[round(base.dimensions.x,2),round(base.dimensions.y,2)]
scene['Model scale']='1 BU = 1 mm'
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
for group,offset in [(base_group,(0,-12,0)),(shoulder_group,(0,-12,0)),(board_group,(0,-12,15)),(fastener_group,(0,-12,15)),(top_group,(0,12,55)),(grid_group,(0,24,82)),(buttons_group,(0,30,104)),(plug_group,(0,30,104)),(joysticks,(0,12,55)),(adapter_group,(0,10,44))]:
    instance(exploded,group,offset)
rear=new_scene('03  ·  USB & shoulder access')
for group in list(scene.collection.children):
    rear.collection.children.link(group)
service_view=new_scene('04  ·  Faceplate underside')
for group in (grid_group,buttons_group,plug_group):
    service_view.collection.children.link(group)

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
        mesh.from_pydata([(-2000,-2000,-26.05),(2000,-2000,-26.05),(2000,2000,-26.05),(-2000,2000,-26.05)],[],[(0,1,2,3)])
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

cam=setup(scene,(40,-192,249),(0,-12,-2),293,(1600,1000),True)
setup(exploded,(80,-290,155),(0,3,43),322,(1500,1050),True)
setup(rear,(60,259,72),(0,14,-5),261,(1500,800),True)
setup(service_view,(-42,-92,-172),(0,8,9),228,(1400,800),False)
stick_view = new_scene('05  ·  Dual-stick PCB')
stick_view.collection.children.link(adapter_group)
pcb_cam = setup(stick_view,(23,-126,98),(0,-30,-1),107,(1350,800),True)
# Ground the detached assembly on the lowest part of the fastening hardware.
board_floor = next(o for o in stick_view.objects if o.name.startswith('Backdrop'))
z_bottom = min((o.matrix_world @ Vector(p)).z for o in adapter_group.objects if o.type=='MESH' for p in o.bound_box)
board_floor.location.z = 26.05 + z_bottom - .08
scene['Dual-stick shaft pitch (mm)'] = AXIS_PITCH
scene['Daughterboard dimensions (mm)'] = [82.0, 48.0, 1.6]
readme=bpy.data.texts.new('阅读我  ·  M12-R3')
readme.write(f"""PlayLink M12-R3｜模块化 Wi-Fi 手柄
基于 ecojust/PlayLink 的 M12-Modular-Grid 模型与生成脚本改型。
https://github.com/ecojust/PlayLink/tree/master/reference/joystick-design

01 整机，02 分解，03 USB 与肩键，04 面板背面，05 双摇杆共板。各场景均已有渲染相机。
每 Blender 单位代表 1 mm。拆换按键时，在 01a 集合选取 bezel（外圈）父对象并移动，整颗按钮会随动；同时对调目标位置的堵头，按新接线设置固件功能。
面板 202 × 62 × 2.6 mm，横距 20.5 mm，排距 18.5 mm。安装孔 Ø12.3 mm，两条背筋位于相邻孔排中间。三枚系统键从左至右为 SELECT、START、MODE。
R3 参照 PS2 DualShock 2 的双轴布局，左右轴位于 X=±{AXIS_PITCH/2:g}、Y=−40 mm。{AXIS_PITCH:g} mm 为本设计名义中心距。参考图和估算依据见同目录 README。
双轴共用一块定制机械参考子板，外廓 82 × 48 × 1.6 mm。板形、安装孔与 ESP32 接线为本机设计；不保证兼容索尼原板。机芯尺寸族参照 ALPS RKJXV1224005，焊盘、触点及电路须按实物和厂图核对。
本文件为机械设计样机。摇杆摆角、USB 线材兼容性、接线、打印公差及握持感受需用实物验证。
""")
bpy.context.window.scene=scene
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
            r.view_rotation=cam.rotation_euler.to_quaternion()
            r.view_perspective='CAMERA'
            r.view_camera_zoom=10
            r.view_distance=294
            r.view_location=(0,-12,-2)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'M12-R3.blend'),compress=True)
