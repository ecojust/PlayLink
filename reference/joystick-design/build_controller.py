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
       (76,-67),(61,-58),(45,-44),(29,-36),(15,-34),(0,-34)]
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
    (0,4):('SELECT',white,'SELECT'),(1,4):('START',white,'START'),(2,4):('MODE',white,'MODE'),
}
grid={(row,col):((col-4)*PITCH_X+(PITCH_X/4 if row!=1 else -PITCH_X/4),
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
joystick_centers=[(-67,-34.5),(67,-34.5)]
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
boolean(base,cub('USB plug clearance cutout',(0,50,-18.1),(14,31,8)))

grouped_boolean(top,[cyl('Upper screw tower',x,y,-5,11.1,3.85) for x,y in mounts],'UNION')
grouped_boolean(top,[cyl('M2.5 pilot',x,y,-5.4,5,1.03,n=40) for x,y in mounts])
grouped_boolean(base,[cyl('Lower screw tower',x,y,-24.5,-5.25,3.7) for x,y in mounts],'UNION')
grouped_boolean(base,[cyl('M2.5 pass-through',x,y,-27,-4.7,1.45,n=40) for x,y in mounts])
grouped_boolean(base,[cyl('Screw head counterbore',x,y,-28,-22.2,2.65,n=48) for x,y in mounts])

rails=[]
for side in (-1,1):
    rails.extend([cub('PCB side ledge',(side*13.65,13,-22.05),(1.5,47,3.5)),
                  cub('PCB side fence',(side*15.15,13,-21.2),(1.7,47,5.8))])
for x in (-12.9,12.9):
    rails.append(cub('PCB front stop',(x,-13.05,-21.3),(3.1,1.9,5.2)))
# Each rail component is fused sequentially to prevent overlap between cutters.
for o in rails: boolean(base,o,'UNION')
for x in (-18,18):
    boolean(base,cyl('Board retainer screw boss',x,25,-24.0,-18.45,2.6),'UNION')
    boolean(base,cyl('M2 retainer pilot',x,25,-22.7,-17.6,.83,n=40))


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
    move(cyl('Analog shaft envelope',x,y,5.5,14.2,2.7,metal),joysticks)
    move(cub(f'Analog {i} • joystick can reference',(x,y,1.5),(13.2,13.2,10.0),metal),joysticks)
    move(cub(f'Analog {i} • PCB envelope',(x,y,-4.7),(28,25,1.6),pcb),joysticks)
    move(cub(f'Analog {i} • plug envelope',(x,y+9.5,-2.7),(10,4.8,2.9),white),joysticks)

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
                                    (side*15,end,-7.5),(side*11.45,end+shift/4,-10.4)],m)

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

def camera(target_scene, eye, target, scale):
    d=bpy.data.cameras.new('Orthographic')
    c=bpy.data.objects.new('Orthographic',d)
    target_scene.collection.objects.link(c)
    c.location=eye
    c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler()
    d.type='ORTHO'
    d.ortho_scale=scale
    d.clip_end=1200
    target_scene.camera=c

def style(s):
    s.render.engine='BLENDER_WORKBENCH'
    s.render.resolution_x=1440
    s.render.resolution_y=1040
    s.render.resolution_percentage=100
    sh=s.display.shading
    sh.light='STUDIO'
    sh.studiolight_rotate_z=.4
    sh.color_type='MATERIAL'
    sh.show_cavity=True
    sh.cavity_type='BOTH'
    sh.show_shadows=True
    sh.show_specular_highlight=True
    sh.background_type='WORLD'
    s.world=bpy.data.worlds.new('Studio background')
    s.world.color=(.34,.38,.43)

style(scene)
camera(scene,(13,-156,294),(0,-8,0),263)
exploded=bpy.data.scenes.new('02 Exploded assembly')
exploded.unit_settings.system='METRIC'
exploded.unit_settings.scale_length=.001
exploded.unit_settings.length_unit='MILLIMETERS'
for source, offset in [
    (base_group,(0,-29,0)),(shoulder_group,(0,-29,0)),(board_group,(0,-29,22)),(fastener_group,(0,-29,22)),
    (top_group,(0,32,50)),(grid_group,(0,32,68)),(buttons_group,(0,32,80)),
    (plug_group,(0,32,82)),(joysticks,(0,32,56)),(wire_group,(0,-29,22))]:
    group=bpy.data.collections.new(source.name+' • exploded')
    exploded.collection.children.link(group)
    for item in source.objects:
        duplicate=item.copy()
        group.objects.link(duplicate)
        duplicate.location+=Vector(offset)
style(exploded)
detail=bpy.data.scenes.new('03 Switch close-up')
detail.unit_settings.system='METRIC'
detail.unit_settings.scale_length=.001
detail.unit_settings.length_unit='MILLIMETERS'
style(detail)
detail.render.resolution_x=1320
detail.render.resolution_y=880
for key, position, rotation in [
    ('A',Vector((-13,0,-10)),Matrix.Rotation(math.radians(9),4,'Y')),
    ('B',Vector((14,0,10)),Matrix.Rotation(math.radians(157),4,'X')),
]:
    selected=[o for o in buttons_group.objects if o.name.startswith(key+' • ')]
    origin=next(o.location.copy() for o in selected if 'bezel' in o.name)
    for o in selected:
        clone=o.copy()
        detail.collection.objects.link(clone)
        clone.matrix_world=Matrix.Translation(position) @ rotation @ Matrix.Translation(o.location-origin)
camera(detail,(9,-75,51),(0,-3,0),62)
camera(exploded,(15,-254,232),(0,0,30),343)
bare=bpy.data.scenes.new('04 All 25 openings')
bare.unit_settings.system='METRIC'
bare.unit_settings.scale_length=.001
solo=plate.copy()
bare.collection.objects.link(solo)
style(bare)
bare.render.resolution_y=675
camera(bare,(0,8,200),(0,8,0),224)

rear=bpy.data.scenes.new('05 USB and shoulder buttons')
rear.unit_settings.system='METRIC'
rear.unit_settings.scale_length=.001
rear.unit_settings.length_unit='MILLIMETERS'
for group in scene.collection.children:
    rear.collection.children.link(group)
style(rear)
rear.render.resolution_y=765
camera(rear,(0,234,42),(0,10,-5),254)

def set_view(s):
    if bpy.context.window: bpy.context.window.scene=s
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.clip_end=1500
                space.overlay.show_floor=False
                space.overlay.show_axis_x=False
                space.overlay.show_axis_y=False
                space.shading.color_type='MATERIAL'
                region=space.region_3d
                region.view_distance=56 if s==detail else (343 if s==exploded else 258)
                region.view_rotation=s.camera.rotation_euler.to_quaternion()
                region.view_location=(0,-3,0) if s==detail else ((0,10,-5) if s==rear else (0,0,20))
                region.view_perspective='ORTHO'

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
assert len(joysticks.objects)==10
for plug in plug_group.objects:
    x,y,_=plug.location
    for dx,dy in ((0,0),(4,0),(0,4),(-4,0),(0,-4)):
        hit,contact,*_=plug.ray_cast((dx,dy,15),(0,0,-1),distance=2)
        assert hit and abs(contact.z-13.48)<.001, plug.name
validate(next(iter(plug_group.objects)))
assert len(grid)==25 and len(plug_group.objects)==14
for y in (CENTER_Y+PITCH_Y,CENTER_Y-PITCH_Y):
    assert plate.ray_cast((4.25*PITCH_X,y,15),(0,0,-1),distance=6)[0]
assert all(math.hypot(x-u,y-v)>=17.5 for i,(x,y) in enumerate(grid.values())
           for u,v in list(grid.values())[i+1:])
print('Verified: 3 staggered rows, 25 through-holes, 11 switches and 14 plug positions.',flush=True)
print('Shell extent [mm]:',tuple(round(a,2) for a in base.dimensions),flush=True)
set_view(rear)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'M12-Modular-Grid.blend'))
for s, name in [(scene,'assembled'),(exploded,'exploded'),(bare,'empty-panel'),(rear,'shoulder-buttons')]:
    s.render.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True,scene=s.name)
