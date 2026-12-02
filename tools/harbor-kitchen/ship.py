"""Bake the ferry under the galley's shared orthographic camera and studio lights.

Run from the repository root with blender -b -P tools/harbor-kitchen/ship.py.
Use a Blender build with CPU denoising or put Intel's oidnDenoise on PATH.
"""
import math
import sys
import shutil
import subprocess
import tempfile
from collections import defaultdict
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio import setup, save, save_hull_surface


def metal(name, base, metallic, rough, grain=0.0, coat=0.0, emit=0.0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*base, 1)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    link = mat.node_tree.links.new
    shader = nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*base, 1)
    shader.inputs['Metallic'].default_value = metallic
    shader.inputs['Roughness'].default_value = rough
    shader.inputs['Coat Weight'].default_value = coat
    shader.inputs['Coat Roughness'].default_value = 0.19
    if emit:
        shader.inputs['Emission Color'].default_value = (*base, 1)
        shader.inputs['Emission Strength'].default_value = emit
    if grain:
        pos = nodes.new('ShaderNodeNewGeometry')
        stretch = nodes.new('ShaderNodeVectorMath')
        stretch.operation = 'MULTIPLY'
        stretch.inputs[1].default_value = (4, 104, 79)
        link(pos.outputs['Position'], stretch.inputs[0])
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 1.9
        noise.inputs['Detail'].default_value = 2
        link(stretch.outputs[0], noise.inputs['Vector'])
        ramp = nodes.new('ShaderNodeMapRange')
        ramp.inputs['To Min'].default_value = max(0.04, rough-grain)
        ramp.inputs['To Max'].default_value = min(1.0, rough+grain)
        link(noise.outputs['Fac'], ramp.inputs[0])
        link(ramp.outputs[0], shader.inputs['Roughness'])
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = 0.12
        bump.inputs['Distance'].default_value = 0.0023
        link(noise.outputs['Fac'], bump.inputs['Height'])
        link(bump.outputs['Normal'], shader.inputs['Normal'])
    return mat


# Group disconnected hardware by finish and edge treatment. This keeps the
# fasteners, tread and strip sections inexpensive to evaluate in Blender.
batches = defaultdict(lambda: ([], []))


def mesh(mat, bevel, points, faces, smooth=False):
    verts, indices = batches[(mat, bevel, smooth)]
    start = len(verts)
    verts.extend(points)
    indices.extend(tuple(start+i for i in face) for face in faces)


def flush():
    for (mat, bevel, smooth), (verts, faces) in batches.items():
        geom = bpy.data.meshes.new(mat.name)
        geom.from_pydata(verts, [], faces)
        geom.materials.append(mat)
        geom.update()
        ob = bpy.data.objects.new(mat.name, geom)
        bpy.context.collection.objects.link(ob)
        if smooth:
            for poly in geom.polygons:
                poly.use_smooth = True
        if bevel:
            mod = ob.modifiers.new('Machined edges', 'BEVEL')
            mod.width = bevel
            mod.segments = 3
            mod.limit_method = 'ANGLE'
            mod.harden_normals = True
            normal = ob.modifiers.new('Face-weighted normals', 'WEIGHTED_NORMAL')
            normal.keep_sharp = True


def prism(mat, outline, z0, z1, bevel=0):
    count = len(outline)
    pts = [(x, y, z) for z in (z0, z1) for x,y in outline]
    faces = [tuple(reversed(range(count))), tuple(range(count, 2*count))]
    for i in range(count):
        j = (i+1) % count
        faces.append((i,j,j+count,i+count))
    mesh(mat, bevel, pts, faces)


def box(mat, x, y, z, dx, dy, dz, bevel=0):
    pts = [(x+a*dx/2, y+b*dy/2) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    prism(mat, pts, z-dz/2, z+dz/2, bevel)


def tube(mat, p0, p1, radius, count=14, radius_end=None, bevel=0):
    # Use a consistent tangent frame for cylindrical handrails and their lips.
    start, end = Vector(p0), Vector(p1)
    axis = (end-start).normalized()
    ref = Vector((0,0,1)) if abs(axis.z) < 0.9 else Vector((0,1,0))
    right = axis.cross(ref).normalized()
    up = axis.cross(right)
    points = []
    for ctr, r in [(start,radius),(end,radius if radius_end is None else radius_end)]:
        for i in range(count):
            angle = 2*math.pi*i/count
            points.append(tuple(ctr+r*(math.cos(angle)*right+math.sin(angle)*up)))
    faces = [tuple(reversed(range(count))), tuple(range(count,count*2))]
    faces += [(i,(i+1)%count,(i+1)%count+count,i+count) for i in range(count)]
    mesh(mat, bevel, points, faces)


def torus(mat, center, major, minor, axis=(0,0,1), segments=44, start=0, stop=2*math.pi):
    n = Vector(axis).normalized()
    tangent = Vector((1,0,0)) if abs(n.x)<0.8 else Vector((0,1,0))
    u = (tangent - n*tangent.dot(n)).normalized()
    v = n.cross(u)
    center = Vector(center)
    pts, faces = [], []
    rings = 10
    for i in range(segments+1):
        a = start+(stop-start)*i/segments
        radial = math.cos(a)*u+math.sin(a)*v
        for j in range(rings):
            b = 2*math.pi*j/rings
            pts.append(tuple(center+(major+minor*math.cos(b))*radial+minor*math.sin(b)*n))
        if i:
            for j in range(rings):
                k=(j+1)%rings
                faces.append(((i-1)*rings+j,i*rings+j,i*rings+k,(i-1)*rings+k))
    mesh(mat, 0, pts, faces, smooth=True)


def hull_outline(rx,ry):
    # Rounded transom to port of the picture, longer bow shoulders to starboard.
    result = []
    for cx,cy,dx,dy,angle in [(rx-.95,ry-.72,.95,.72,0),(-rx+.50,ry-.55,.50,.55,90),
                                (-rx+.50,-ry+.55,.50,.55,180),(rx-.95,-ry+.72,.95,.72,270)]:
        for n in range(9):
            t=math.radians(angle+90*n/8)
            result.append((cx+dx*math.cos(t),cy+dy*math.sin(t)))
    return result


def hull_band(mat,rx0,ry0,z0,rx1,ry1,z1,cap=False):
    lower,upper = hull_outline(rx0,ry0),hull_outline(rx1,ry1)
    count = len(lower)
    pts = [(x,y,z0) for x,y in lower]+[(x,y,z1) for x,y in upper]
    faces = [(i,(i+1)%count,(i+1)%count+count,i+count) for i in range(count)]
    if cap:
        faces.append(tuple(range(count,2*count)))
    mesh(mat,0,pts,faces)


def border_ring(mat,outer,inner,z):
    a,b = hull_outline(*outer),hull_outline(*inner)
    n = len(a)
    pts = [(x,y,z) for x,y in a+b]
    mesh(mat,0,pts,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])


def letter(value, mat, origin, size, spacing=1.0):
    text=bpy.data.curves.new('Built-up lettering', 'FONT')
    text.body=value
    text.align_x='CENTER'
    text.align_y='CENTER'
    text.size=size
    text.space_character=spacing
    text.extrude=.0015
    ob=bpy.data.objects.new(value,text)
    bpy.context.collection.objects.link(ob)
    ob.location=origin
    ob.rotation_euler.x=math.pi/2
    ob.data.materials.append(mat)


setup(1100,680,550,381,samples=18)
hull = metal('Deep ocean blue topcoat',(.018,.092,.115),.21,.29,.065,.72)
navy = metal('Blue black waterline',(.012,.032,.047),.15,.35,coat=.37)
red = metal('Oxide red boot stripe',(.34,.059,.021),.06,.35,coat=.6)
steel = metal('Passivated stainless steel',(.66,.71,.73),.98,.23,.13)
bright = metal('Polished edge',(.82,.85,.86),1.0,.145,.07)
zinc = metal('Zinc cast hardware',(.32,.37,.38),.89,.38,.15)
black = metal('Graphite rubber',(.014,.020,.024),.01,.6)
brass = metal('Amber brass',(.61,.31,.095),.91,.29,.08)
mark = metal('Ivory enamel',(.81,.77,.63),.03,.33,coat=.34)
orange = metal('Rescue orange urethane',(.86,.155,.032),.02,.36,coat=.3)
glass = metal('Amber glazing',(.75,.32,.087),.32,.15,coat=.94,emit=.9)
glass_blue = metal('Smoked glazing',(.034,.109,.134),.50,.135,coat=.9)
deck = [metal('Blasted deck steel %d'%i,(r*.47,r*.58,r*.63),.72,.49,.065)
        for i,r in enumerate((.256,.273,.246,.265))]
deck_lip=metal('Weathered checker high spots',(.31,.34,.335),.81,.39,.10)
drain=metal('Recessed drain',(.039,.059,.064),.8,.44,.05)
yellow=metal('Walkway ochre',(.58,.305,.061),.06,.60)
rope=metal('Tarred manila rope',(.30,.19,.093),.015,.87)

hull_band(navy,5.70,2.99,-.84,5.92,3.12,-.68,True)
hull_band(red,5.92,3.12,-.68,6.01,3.21,-.61)
hull_band(hull,6.01,3.21,-.61,6.13,3.26,-.05)
hull_band(steel,6.13,3.26,-.07,6.155,3.28,-.045)
hull_band(navy,6.155,3.28,-.045,6.16,3.285,.042)
hull_band(bright,6.16,3.285,.042,6.14,3.27,.074)
hull_band(zinc,6.14,3.27,.074,6.12,3.25,.095,True)
border_ring(steel,(6.12,3.25),(5.96,3.12),.098)
border_ring(black,(5.96,3.12),(5.88,3.045),.099)
prism(drain,hull_outline(5.88,3.045),.095,.10)

# Eight welded strakes made of staggered rolled plate. Very shallow grain and
# raised tread at the edges leave the walking lanes legible under kitchen props.
for row in range(8):
    y=-2.975+(.5+row)*.745
    left=-5.65
    sections=[.94,1.53,1.60,1.39,1.61,1.52,1.50,1.21] if row%2 else [1.64,1.42,1.53,1.61,1.38,1.47,1.57,.68]
    for col,w in enumerate(sections):
        x=left+w/2
        box(deck[(col*3+row*5)%4],x,y,.109,w-.014,.735,.019,.005)
        # Small pairs of drain-down screws with a cool rim.
        if (row+col)%3!=1:
            for side in [-1,1]:
                tube(zinc,(x+side*(w/2-.062),y-.299,.119),(x+side*(w/2-.062),y-.299,.125),.018,10)
        left+=w
    for side in [-1,1]:
        for k in range(9):
            x=side*(5.40+(k%3)*.065)
            yy=y-.245+(k//3)*.19
            tube(deck_lip,(x-.028,yy-.043,.119),(x+.028,yy+.043,.119),.011,6)
# Two gasketed, flush watertight hatches. Recessed lifting handles and strips
# of diamond plate distinguish these service panels from the rolled strakes.
for x,y in [(-3.31,-1.99),(3.50,1.19)]:
    box(black,x,y,.121,1.22,.63,.012,.025)
    box(zinc,x,y,.129,1.19,.60,.014,.017)
    box(deck[2],x,y,.138,1.15,.56,.012,.014)
    for side in [-1,1]:
        xx=x+side*.41
        box(drain,xx,y-.13,.146,.125,.064,.009,.012)
        box(steel,xx,y-.127,.153,.072,.024,.008,.006)
        box(yellow,x+side*.56,y+.10,.146,.018,.155,.004)
    for i in range(9):
        for j in range(3):
            xx=x-.358+i*.09
            yy=y-.13+j*.11
            direction=1 if (i+j)%2 else -1
            tube(deck_lip,(xx-.023,yy-direction*.028,.144),(xx+.023,yy+direction*.028,.144),.009,6)
# Recessed drainage channels flank the work area. Bars and pocket catch light.
for x in [-5.74,5.74]:
    for j in range(8):
        y=-2.36+j*.66
        box(drain,x,y,.107,.13,.58,.018,.008)
        for k in range(7):
            box(zinc,x,y-.24+k*.08,.12,.125,.025,.022,.004)

# Continuous aft bulwark gives the upper silhouette mass. The polished tube
# runs along the top and returns down the boat shoulders.
prism(hull,[(-5.67,2.99),(5.62,2.99),(5.48,3.18),(-5.59,3.18)],.11,.36,.026)
box(steel,0,3.006,.37,11.3,.105,.043,.02)
for z,r in [(.46,.014),(.68,.034)]:
    tube(bright,(-5.58,3.09,z),(5.48,3.09,z),r,16)
    for s in [-1,1]:
        xe=5.48 if s>0 else -5.58
        tube(steel,(xe,3.09,z),(s*5.9,2.77,z-.085),r,14)
        tube(steel,(s*5.9,2.77,z-.085),(s*6.00,2.42,z-.18),r,14)
for x in [-5.54,-4.10,-2.75,-1.38,0,1.4,2.8,4.17,5.45]:
    tube(zinc,(x,3.09,.37),(x,3.09,.67),.027)
    tube(bright,(x,3.09,.371),(x,3.09,.395),.052)
# Amber deck lights in machined protective housings.
for x in [-5.07,-2.28,.69,3.70,5.10]:
    box(black,x,2.982,.271,.261,.042,.146,.026)
    box(brass,x,2.95,.271,.243,.047,.134,.024)
    box(glass,x,2.919,.273,.194,.043,.092,.021)
    for d in [-.052,.052]:
        tube(zinc,(x+d,2.89,.222),(x+d,2.89,.32),.007,8)
# Life buoys hung on rear coaming; ivory quadrants are actual sleeve geometry.
for x in [-4.54,4.63]:
    center=(x,2.94,.555)
    torus(rope,(x,2.934,.555),.218,.013,(0,-1,0))
    torus(orange,center,.165,.054,(0,-1,0))
    for k in range(4):
        angle=math.radians(25+90*k)
        torus(mark,(x,2.937,.555),.165,.055,(0,-1,0),10,angle,angle+.43)

# Rounded hull band and inset side lights. The lowest side is visible from
# the gameplay camera, with the portlights reading as ellipses in projection.
for x in [-4.08,-3.52,-2.96,-2.4,2.40,2.96,3.52,4.08]:
    origin=(x,-3.245,-.309)
    tube(black,(x,-3.194,-.309),origin,.167,30)
    torus(bright,origin,.135,.025,(0,-1,0))
    tube(glass_blue if abs(x)>3.6 or abs(x)<2.65 else glass,(x,-3.246,-.309),(x,-3.257,-.309),.111,30)
    for i in range(6):
        a=math.tau*i/6
        xx,zz=x+.149*math.cos(a),-.309+.149*math.sin(a)
        tube(zinc,(xx,-3.247,zz),(xx,-3.271,zz),.009,8)
# Inset name board with bolts, an original hull designation and service stripe.
box(navy,0,-3.245,-.325,2.17,.065,.323,.035)
box(brass,0,-3.282,-.325,2.085,.014,.276,.015)
box(hull,0,-3.292,-.325,2.042,.015,.248,.013)
letter('EVENSTAR  ·  07',mark,(0,-3.312,-.322),.155,1.16)
for x in [-.965,.965]:
    for z in [-.4,-.25]:
        tube(bright,(x,-3.305,z),(x,-3.32,z),.014,10)
for side in [-1,1]:
    for i in range(3):
        x=side*(1.42+.14*i)
        # Shipyard racing stripes run across the front plate by the name board.
        coords=[(x+a,-3.228,z) for a,z in [(-.06,-.46),(.005,-.46),(.12,-.18),(.055,-.18)]]
        mesh(mark,0,coords,[(0,1,2,3)])
# Rounded raised bow and stern fittings; put heavy bollards and coiled rope
# in the shoulder rather than over the virtual collision grid.
for side in [-1,1]:
    x=side*5.87
    for y in [-2.28,1.94]:
        box(navy,x,y,.136,.47,.48,.072,.033)
        for off in [-.105,.105]:
            yy=y+off
            tube(zinc,(x,yy,.16),(x,yy,.30),.066,20)
            tube(bright,(x,yy,.29),(x,yy,.335),.102,24,bevel=.009)
    for i in range(3):
        torus(rope,(x,-.57,.12+i*.032),.158+.009*i,.019,segments=38)
    tube(rope,(x+.11,-.69,.152),(x+.13,-1.06,.116),.016,10)
    # Long side cap, slender rails and daylight showing through the posts.
    for yy in [-1.60,.00,1.60]:
        tube(steel,(side*6.021,yy,.101),(side*6.021,yy,.325),.023,12)
    tube(bright,(side*6.021,-1.96,.326),(side*6.021,2.1,.326),.029,16)
    # Rubber cylindrical fenders lashed to forward face at each end.
    x0=side*4.85
    p=(x0,-3.29,-.06)
    q=(x0+side*.09,-3.28,-.51)
    tube(black,p,q,.085,18,bevel=.017)
    for t in [.18,.31,.44,.57,.70,.83]:
        z=p[2]+t*(q[2]-p[2])
        xx=p[0]+t*(q[0]-p[0])
        tube(black,(xx,-3.29,z),(xx+side*.005,-3.29,z-.023),.091,16,bevel=.004)
    tube(rope,(x0,-3.25,.11),p,.019,10)
def finish_beauty(path):
    # Official Blender distributions include OIDN. The standalone CPU binary
    # also works with distribution builds that omit Blender's denoiser.
    scene = bpy.context.scene
    denoiser = shutil.which('oidnDenoise')
    scene.cycles.use_denoising = not bool(denoiser)
    save(path)
    if not denoiser:
        scene.cycles.use_denoising = False
        return

    image = bpy.data.images.load(str(path))
    width,height = image.size
    rgba = np.empty((height,width,4), dtype=np.float32)
    image.pixels.foreach_get(rgba.ravel())
    with tempfile.TemporaryDirectory() as work:
        source = Path(work)/'color.pfm'
        dest = Path(work)/'filtered.pfm'
        with source.open('wb') as stream:
            stream.write(f'PF\n{width} {height}\n-1.0\n'.encode('ascii'))
            rgba[:,:,:3].astype('<f4').tofile(stream)
        subprocess.run([denoiser,'--ldr',str(source),'-o',str(dest),'--threads','2'],check=True)
        with dest.open('rb') as stream:
            assert stream.readline().strip() == b'PF'
            assert stream.readline().split() == [str(width).encode(),str(height).encode()]
            assert float(stream.readline()) < 0
            rgba[:,:,:3] = np.fromfile(stream,dtype='<f4').reshape(height,width,3)
    image.pixels.foreach_set(rgba.ravel())
    # Loading the AgX beauty into Blender yielded display-linear pixels; only
    # convert these back to sRGB when resaving. Retain the original silhouette.
    scene.view_settings.view_transform = 'Standard'
    image.save_render(str(path),scene=scene)
    bpy.data.images.remove(image)
    scene.cycles.use_denoising = False


flush()
output = Path(__file__).resolve().parents[2]/'game-library/web/harbor-kitchen/ship.webp'
finish_beauty(output)
save_hull_surface(output.with_name('ship-surface.png'))
