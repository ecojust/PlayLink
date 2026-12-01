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

top_group, base_group, board_group, buttons_group, wire_group, fastener_group, plug_group = [
    collection(name) for name in ('Top shell', 'Back shell', 'ESP32 DevKitC V4 reference', '11 panel switches', 'Representative wire routing', 'Fasteners and board retainers', 'Silicone snap-in plugs')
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
       (76,-67),(67,-64),(58,-64.2),(48,-66.2),(33,-67.8),(16,-67.8),(0,-67.8)]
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
top=shell('Top shell | integral 25-bore deck',[(8,13),(4,12.3),(1.1,10),(0,7),(0,.25),(2.5,.25),(2.5,6.4),(3.4,7.5),(6.6,8.8)],upper,top_group)
base=shell('Back shell | locating lip',[(7.0,-26),(3.5,-25.1),(1,-22.2),(0,-17),(0,0),(2.83,0),(2.83,2.6),(4.16,2.6),(4.16,-17),(4.7,-20),(6.1,-22.7),(7,-23.4)],lower,base_group)

PITCH_X=20.5
PITCH_Y=18.5
CENTER_Y=8
HOLE_RADIUS=6.15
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
boolean(top,rounded_prism('Internal M12 seat relief',192.,59.,6.,7.,10.4))
grouped_boolean(top, [
    cyl('Integral Ø12.3 mounting bore',x,y,7.,15.,HOLE_RADIUS)
    for x,y in grid.values()
])
# Two ribs bridge the full relieved span and tie into its thicker ends.
for rib_y in (CENTER_Y - PITCH_Y/2, CENTER_Y + PITCH_Y/2):
    rib=cub('Deck cross rib', (0,rib_y,9.12),(195.,1.5,2.68))
    bevel=rib.modifiers.new('Rounded rib edges','BEVEL')
    bevel.width=.45
    bevel.segments=3
    bpy.context.view_layer.objects.active=rib
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    boolean(top,rib,'UNION')
AXIS_PITCH = 44.5  # mm, center-to-center design datum
STICK_Y = -46.5
joystick_centers = [(-AXIS_PITCH/2, STICK_Y), (AXIS_PITCH/2, STICK_Y)]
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
# The front surface continues across the former separate part boundary.
for px,py in [(0,39.12),(0,-23.12),(101.12,8),(-101.12,8)]:
    hit,point,*_=top.ray_cast((px,py,16),(0,0,-1),distance=5)
    assert hit and abs(point.z-13)<.01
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
    assert top.ray_cast((4.48*PITCH_X,y,15),(0,0,-1),distance=6)[0]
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

# Place top markings on the horizontal part of the lid.
print_mark('Product makers mark','PlayLink',-84,43.0,13.035,6.6,top_group,ink,boldfont)
print_mark('Series mark','M12   /   R5',89,43.0,13.045,6.1,top_group,ink,boldfont,'RIGHT',1.06)
for i,h in enumerate((2.0,3.5,5.1)):
    stripe=cub('Signal mark',(-91.7+i*1.65,42.5,13.045),(1.02,h,.07),saffron)
    move(stripe,top_group)
for row,y in enumerate((26.5,8,-10.5)):
    print_mark('Grid row index','ABC'[row],-96,y,13.03,3.1,top_group,ink,monofont,'CENTER')
    print_mark('Grid row capacity',('08','09','08')[row],96,y,13.03,2.65,top_group,ink,monofont,'CENTER')
"""Sony DualShock 2 donor PCB SA1Q74A. Measurements inferred from teardown photography.

The board carries both soldered sticks, controller IC, flex connector contacts and
controller cable. Its outline and apertures are sampled from the solder side.
XY in mm relative to the midpoint between axes. +Y toward the cable / shoulders.
Original photo by iFixit contributor, not bundled. No OEM drawing or Z measurement.
"""
GUIDE = "https://www.ifixit.com/Teardown/DualShock+2+Teardown+How+It+Works/107082#s204475"
PHOTO = "https://guide-images.cdn.ifixit.com/igi/gXUtDa6ZuS2fEh5M.full"
ALT_PHOTO = "https://guide-images.cdn.ifixit.com/igi/xvWKZE3WCKErHfIl.full"
FOOTPRINT = "https://github.com/sparkfun/SparkFun-Eagle-Libraries/blob/2354daeed58cd6bcfcb97f2669765dce8ef2aaf0/SparkFun-Switches.lbr#L6165-L6207"
COMPONENT_FACE = "https://guide-images.cdn.ifixit.com/igi/dqAIpXHCZEKwlQBS.full"
BOARD_MARKING = "SA1Q74A"
SHAFT_CENTERS_MM = [(-22.25, 0.0), (22.25, 0.0)]
# Points follow the photographed substrate edge anticlockwise in the solder-side
# picture, starting at the far shoulder edge on the left. Curved arcs sampled.
BOARD_OUTLINE_MM = [
    (-41.3,28.5), (-41.5,7.4), (-41.1,6.2), (-40.6,5.7), (-39.8,5.4),
    (-37.8,5.3), (-37.8,-5.5), (-34.5,-5.5),
    (-33.8,-7.2), (-32.9,-8.6), (-31.7,-9.9), (-30.4,-11.0),
    (-28.9,-11.9), (-28.3,-12.0), (-15.7,-12.0), (-14.3,-11.5),
    (-13.0,-10.8), (-11.6,-9.7), (-10.4,-8.4), (-9.6,-7.1),
    (-9.0,-5.6), (-8.7,-4.0), (-8.6,-1.8), (-8.6,5.7),
    (-3.5,5.7), (-2.9,5.1), (-2.3,4.2), (-1.6,3.8),
    (2.2,3.8), (2.2,-0.3), (8.7,-0.3), (8.9,-2.5),
    (9.2,-4.4), (9.9,-6.5), (10.8,-8.1), (11.9,-9.6),
    (13.3,-10.8), (14.8,-11.7), (15.8,-11.9), (28.6,-11.7),
    (29.5,-11.2), (30.9,-10.2), (32.1,-8.7), (33.3,-7.2),
    (34.0,-5.5), (37.4,-5.0), (37.7,-4.5), (37.7,5.5),
    (38.7,5.9), (39.4,6.5), (40.1,7.4), (40.5,8.4),
    (40.5,28.8), (39.8,29.0), (-40.8,28.7)
]
# All three holes also appear on the component-face photograph; original use as screw mounts is unconfirmed.
# Diameters are estimated on the solder-side photograph, not gauge measurements.
BOARD_HOLES_MM = [(-33.5,25.9,2.2), (-6.0,25.9,2.1), (5.0,2.2,2.1)]
# Small edges for design study. Clamping pads must clear joints and traces on
# both faces of the actual purchased donor. Avoid all four corner tabs per stick.
SUPPORT_POINTS_MM = [(-33.5,27.9), (-6.0,27.9)]
# Practical drawing / photo uncertainty, per XY dimension is about 1 mm.
# Thickness is unmeasured. If a model uses 1.6 mm it must say so.


adapter_group = collection("SA1Q74A · donor assembly and fitting screws")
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

brown=coat(mat('Donor | brown component side',(.255,.122,.038)),(.255,.122,.038),.61)
mask=coat(mat('Donor | green solder mask',(.032,.156,.068)),(.032,.156,.068),.50)
nylon=coat(mat('Mounting hardware | insulating nylon',(.72,.70,.59)),(.72,.70,.59),.43)
pot_material=coat(mat('Donor | sensor housing',(.025,.214,.173)),(.025,.214,.173),.49)
points=[(x,y+axis_y) for x,y in BOARD_OUTLINE_MM]
n=len(points)
verts=[(x,y,z) for z in (pcb_bottom,pcb_top) for x,y in points]
faces=[tuple(reversed(range(n))),tuple(range(n,n*2))]
faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
substrate=bpy.data.meshes.new('Photo-traced intact donor outline')
substrate.from_pydata(verts,[],faces)
substrate.update()
recalc(substrate)
donor_board=bpy.data.objects.new('SA1Q74A | intact original board reference',substrate)
adapter_group.objects.link(donor_board)
material(donor_board,brown)
material(donor_board,mask)
for pg in substrate.polygons:
    if pg.normal.z<-.9: pg.material_index=1
# These three holes already exist on the photographed board. No modification
# is made to the physical donor. The screw design depends on verifying them.
board_mounts=[(x,y+axis_y,d) for x,y,d in BOARD_HOLES_MM]
grouped_boolean(donor_board,[cyl('Observed donor aperture',x,y,pcb_bottom-.5,pcb_top+.5,d/2,n=48)
                              for x,y,d in board_mounts])
donor_board['Donor']='Sony DualShock 2 SA1Q74A · intact controller PCB with two original sticks'
donor_board['Source photograph']=PHOTO
donor_board['Component & solder faces']='Component side facing front housing; green solder side faces the lower shell.'
donor_board['Reference status']='XY traced and scaled from teardown photographs. ±1 mm outline uncertainty; holes and Z dimensions require actual donor measurement.'
donor_board['Nominal PCB thickness (mm)']=1.6
donor_board['Existing hole coordinates (mm)']=str([(round(x,2),round(y,2),d) for x,y,d in board_mounts])
donor_board['Mechanical installation']='Three M1.6×6 insulating nylon screws from solder side into front-shell bosses. Verify actual finished hole and clearance on both board faces.'
donor_board['Electrical condition']='Unmodified original electronics. Interface adaptation to ESP32 has not been established.'

# Replace upstream generic modules with the two mechanisms supplied on the donor.
for obj in list(joysticks.objects):
    if 'shaft envelope' in obj.name:
        move(obj,adapter_group)
        obj.name=('L' if obj.location.x<0 else 'R')+' | analog lever extension · fit envelope'
    elif 'thumb cap' not in obj.name:
        bpy.data.objects.remove(obj,do_unlink=True)
for x,y in joystick_centers:
    side=1 if x>0 else -1
    tag='R' if side>0 else 'L'
    cage=donor_part(tag+' | OEM stick cage envelope',(x,y,1.50),(14.1,14.1,10.80),metal,.45)
    boolean(cage,cyl('Visible pivot recess',x,y,3.0,7.5,5.4,n=64))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=4.15,location=(x,y,3.15))
    pivot=bpy.context.object
    pivot.name=tag+' | polymer ball pivot · reference'
    material(pivot,black)
    for pg in pivot.data.polygons: pg.use_smooth=True
    move(pivot,adapter_group)
    donor_part(tag+' | X sensor envelope',(x-8.10*side,y,.32),(2.9,9.6,8.36),pot_material,.48)
    donor_part(tag+' | Y sensor envelope',(x,y+7.98*side,.32),(9.6,2.9,8.36),pot_material,.48)
    donor_part(tag+' | press contact envelope',(x+8.65*side,y,-1.75),(3.9,5.6,4.3),white,.30)

# Components that influence mounting. Positions come from both sides of
# the teardown; heights and detailed package geometry are working envelopes.
chip=donor_part('Donor underside | controller IC envelope',(6,axis_y+17,pcb_bottom-.80),(11.3,11.3,1.6),black,.22)
chip.rotation_euler.z=math.pi/4
# Model the visibly exposed flex-contact area as a single region; no new
# circuitry or connector layout is introduced.
pad=donor_part('Donor underside | membrane contact zone',(-18.85,axis_y+21.5,pcb_bottom-.026),(21.2,5.30,.052),gold,.02)
pad['Note']='Observed contact region, not an electrical footprint.'
socket_y=axis_y+19.
socket=donor_part('Donor | original cable receptacle envelope',(37,socket_y,pcb_top+2.35),(4.75,17.6,4.7),white,.34)
boolean(socket,cub('Cable receptacle opening',(37,socket_y,pcb_top+4.05),(3.13,15.75,2.0)))
capacitor=donor_cylinder('Donor | horizontal electrolytic envelope',0,0,-4,4,1.95,black,48)
capacitor.rotation_euler.y=math.pi/2
capacitor.location=(26,axis_y+27.5,pcb_top+1.95)
donor_part('Donor | indicator LED envelope',(-.6,axis_y+3.6,pcb_top+1.55),(2.0,3.3,3.1),white,.40)
# The two original insulated links stay close to the component side.
for i,(sx,sy,ex,ey) in enumerate([(20.,26.,12.,7.),(18.7,25.5,10.7,6.5)]):
    a=Vector((sx,axis_y+sy,pcb_top+.52))
    b=Vector((ex,axis_y+ey,pcb_top+.52))
    rod=donor_cylinder('Donor | original insulated link '+str(i+1),0,0,-(b-a).length/2,(b-a).length/2,.38,black,20)
    rod.location=(a+b)/2
    rod.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()

# Original board marking on the visible solder side; geometry is an installation reference.
print_mark('OEM board marking','SA1Q74A',-19.8,axis_y+6.0,pcb_bottom-.045,2.35,adapter_group,ink,monofont,'CENTER')
bpy.context.object.rotation_euler.y=math.pi
# Each screw uses an existing aperture. The only new pilots are in the lid.
# Nylon heads and plastic posts avoid metal bearing directly on copper.
boss_r=2.0
hardware=[]
for i,(x,y,d) in enumerate(board_mounts,1):
    assert d>=1.9,('Nominal clearance, verify real donor',d)
    boolean(top,cyl('Integrated donor screw boss',x,y,pcb_top,11.18,boss_r,n=56),'UNION')
    boolean(top,cyl('M1.6 tapping pilot in housing',x,y,pcb_top-.35,1.55,.63,n=40))
    screw=service_round_edges(cyl(f'D{i} | insulating M1.6×6 donor screw',x,y,pcb_bottom-1.22,pcb_bottom,1.52,nylon,n=48),.11)
    boolean(screw,cyl('Nylon screw shank',x,y,pcb_bottom-.1,pcb_bottom+6,.8,n=32),'UNION')
    boolean(screw,cub('Slotted drive',(x,y,pcb_bottom-1.11),(3.45,.45,.65)))
    move(screw,adapter_group)
    hardware.append(screw)
    assert not world_ray(donor_board,(x,y,pcb_bottom-.20),(0,0,1),2.)
    assert not world_ray(top,(x,y,pcb_top-.05),(0,0,1),5.35)
    assert world_ray(top,(x+1.4,y,pcb_top-.05),(0,0,1),.12)
    # A thin-walled 16.6-mm socket remains clear of every permanent boss.
    assert min(math.hypot(x-bx,y-by) for bx,by in grid.values())>8.3+boss_r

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
donor_tree=service_bvh(donor_board)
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
for slot,(x,y) in grid.items():
    keep=test_cylinder(x,y,-8.60,7.79,6.0)
    for o,t in fitted:
        assert not t.overlap(keep),('M12 long-body envelope',slot,o.name)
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
print('OEM SA1Q74A: 3 existing holes, intact board; all 25 long M12 moving-position envelopes clear; sampled substrate to lower shell:',round(gap,3),'mm.',flush=True)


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
print('Donor board fitted; USB plug envelope clears rear shell.')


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

for obj in (top, base):
    validate(obj)
assert len([o for o in buttons_group.objects if o.parent is None])==11
for row in range(3):
    assert abs(sum(x for (r,c),(x,y) in grid.items() if r==row))<1e-6
# Check nominal full-radius nut clearance along length of stiffeners.
assert PITCH_Y/2 - .75 - 7.95 >= .54
for x in (-82,0,82):
    for y in (CENTER_Y - PITCH_Y/2,CENTER_Y + PITCH_Y/2):
        hit,loc,*_=top.ray_cast((x,y,4),(0,0,1))
        assert hit and loc.z < 8

for datablock, tag in [(upper,'01  |  Spruce enamel'),(lower,'02  |  Basalt nylon'),(rubber,'04  |  Sage silicone')]:
    datablock.name=tag
for grp,newname in [(top_group,'03   Front housing & palm pads'),(base_group,'07   Lower housing'),(buttons_group,'01a   M12 keys  ·  select bezel to move'),(plug_group,'01b   Silicone blanks'),(shoulder_group,'06   Shoulder keys'),(board_group,'08   ESP32 DevKitC'),(wire_group,'09   Harness references'),(fastener_group,'08b   Board retainers'),(joysticks,'04a   Thumbsticks'),(adapter_group,'04b   PS2 donor board and fixings')]:
    grp.name=newname

scene.name='01  ·  Assembled'
dest=Path(__file__).resolve().parent
scene['Source']='ecojust/PlayLink • reference/joystick-design • M12 Modular Grid'
scene['Shell width / length (mm)']=[round(base.dimensions.x,2),round(base.dimensions.y,2)]
scene['Model scale']='1 BU = 1 mm'
scene['M12 deck']='Integral with upper housing; 25 through bores, 2.6 mm clamp seats'
scene['Dedicated deck screws']=0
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
for group,offset in [(base_group,(0,-12,0)),(shoulder_group,(0,-12,0)),(board_group,(0,-12,15)),(fastener_group,(0,-12,15)),(top_group,(0,12,55)),(buttons_group,(0,18,82)),(plug_group,(0,18,82)),(joysticks,(0,12,55)),(adapter_group,(0,10,44))]:
    instance(exploded,group,offset)
rear=new_scene('03  ·  USB & shoulder access')
for group in list(scene.collection.children):
    rear.collection.children.link(group)
service_view=new_scene('04  ·  Bare integral upper housing')
# Display the actual upper mesh upside down, as it would lie on a workbench.
bare_lid = bpy.data.collections.new('Bare lid for inspection')
bare_lid.objects.link(top)
inspection=instance(service_view,bare_lid,(0,0,-13.05))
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
setup(service_view,(35,-158,249),(0,-10,-15),271,(1500,950),True)
# Use the original assembly's meshes and rotate the lid to show the screw heads.
stick_view = new_scene('05  ·  Donor board installed')
for group in (bare_lid, adapter_group):
    unit=instance(stick_view,group,(0,0,-13.05))
    unit.rotation_euler.y=math.pi
setup(stick_view,(28,-121,224),(0,STICK_Y+7,-7),118,(1400,900),True)
for x,y in joystick_centers:
    for sample in range(72):
        a=math.tau*sample/72
        ok, pos, *_=top.ray_cast((x+12.9*math.cos(a),y+12.9*math.sin(a),18),(0,0,-1),distance=8)
        assert ok and abs(pos.z-13)<.02, ('Dust boot bearing surface',x,y,sample)
scene['Dual-stick shaft pitch (mm)']=AXIS_PITCH
scene['Donor PCB reference']='SA1Q74A, intact PS2 board, photo-estimated mechanical envelope'
readme=bpy.data.texts.new('阅读我  ·  M12-R5')
readme.write(f"""PlayLink M12-R5｜模块化 Wi-Fi 手柄
基于 ecojust/PlayLink 的 M12-Modular-Grid 模型与生成脚本改型。
https://github.com/ecojust/PlayLink/tree/master/reference/joystick-design

01 整机，02 分解，03 USB 与肩键，04 一体上盖背面，05 原装摇杆板安装。各场景均已有渲染相机。
每 Blender 单位代表 1 mm。实物维护时，拆开底壳并断开相应按钮接线，从内侧松开按钮螺母，再将按钮从正面抽出；如拆机板妨碍工具操作，可松开固定螺钉，整板取下。
拆换按键时，在 01a 集合选取 bezel（外圈）父对象并移动，整颗按钮会随动；同时对调目标位置的堵头，按新接线设置固件功能。
25 孔承托区和上盖为同一件；承压处厚度 2.6 mm。横距 20.5 mm，排距 18.5 mm。安装孔 Ø12.3 mm，两条背筋位于相邻孔排中间。三枚系统键从左至右为 SELECT、START、MODE。
R5 以板号 SA1Q74A 的 PS2 拆机板为安装参考，原机两颗摇杆随整板装入。本文件中的板形和元件仅用于复核安装与空间，无需制作 PCB。
孔位和外廓根据拆机照片估算。建模轴距 {AXIS_PITCH:g} mm，两轴 Y={STICK_Y:g} mm。打印前用实物复核板号、固定孔、厚度及轴高，另行确认原板接口和 ESP32 接线。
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
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'M12-R5.blend'),compress=True)
