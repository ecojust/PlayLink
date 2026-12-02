"""Bake the original galley workstations. Run with blender -b -P stations.py."""
import math
import sys
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from studio import setup, save

OUTPUT = HERE.parents[1] / "game-library/web/harbor-kitchen/stations.webp"


def finish(name, material):
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material)
    return obj


def material(name, rgb, metallic, roughness, *, brushed=False, coat=0, emission=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*rgb, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Coat Weight"].default_value = coat
    if emission:
        bsdf.inputs["Emission Color"].default_value = (*rgb, 1)
        bsdf.inputs["Emission Strength"].default_value = emission
    if brushed:
        bsdf.inputs["Anisotropic"].default_value = .35
        uv = tree.nodes.new("ShaderNodeTexCoord")
        coordinates = tree.nodes.new("ShaderNodeVectorMath")
        coordinates.operation = "MULTIPLY"
        coordinates.inputs[1].default_value = (2, 100, 100)
        noise = tree.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 3
        noise.inputs["Detail"].default_value = 2
        ramp = tree.nodes.new("ShaderNodeMapRange")
        ramp.inputs["To Min"].default_value = max(.06, roughness - .1)
        ramp.inputs["To Max"].default_value = roughness + .1
        tree.links.new(uv.outputs["Generated"], coordinates.inputs[0])
        tree.links.new(coordinates.outputs[0], noise.inputs["Vector"])
        tree.links.new(noise.outputs["Fac"], ramp.inputs["Value"])
        tree.links.new(ramp.outputs[0], bsdf.inputs["Roughness"])
    return mat


def box(name, pos, size, mat, bevel=.015):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    obj = finish(name, mat)
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        edge = obj.modifiers.new("Machined edge", "BEVEL")
        edge.width = min(bevel, min(size)*.45)
        edge.segments = 3
        obj.modifiers.new("Planar face normals", "WEIGHTED_NORMAL")
    return obj


def cylinder(name, pos, radius, height, mat, *, front=False):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=radius, depth=height, location=pos)
    obj = finish(name, mat)
    if front:
        obj.rotation_euler.x = math.pi/2
    for poly in obj.data.polygons:
        poly.use_smooth = len(poly.vertices) == 4
    edge = obj.modifiers.new("Soft machined lip", "BEVEL")
    edge.width = min(.009, height/3, radius/5)
    edge.segments = 3
    obj.modifiers.new("End cap normals", "WEIGHTED_NORMAL")
    return obj


def tube(name, points, radius, mat, curved=False):
    data = bpy.data.curves.new(name, "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = radius
    data.bevel_resolution = 3
    data.resolution_u = 8
    data.use_fill_caps = True
    if curved:
        spline = data.splines.new("BEZIER")
        spline.bezier_points.add(len(points)-1)
        for pt, xyz in zip(spline.bezier_points, points):
            pt.co = xyz
            pt.handle_left_type = pt.handle_right_type = "AUTO"
    else:
        spline = data.splines.new("POLY")
        spline.points.add(len(points)-1)
        for pt, xyz in zip(spline.points, points):
            pt.co = (*xyz, 1)
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    data.materials.append(mat)
    return obj


def lathe(name, x, y, profile, mat):
    # Radius/height cross-section models both the outer and inner wall.
    count = 64
    verts = [(x+r*math.cos(i*math.tau/count), y+r*math.sin(i*math.tau/count), z)
             for r,z in profile for i in range(count)]
    faces = []
    for j in range(len(profile)-1):
        for i in range(count):
            a, b = j*count+i, j*count+(i+1)%count
            faces.append((a,b,b+count,a+count))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for poly in mesh.polygons:
        poly.use_smooth = True
    return obj


def rolled_ring(name, x, y, z, r, gauge, mat):
    profile = [(r+gauge*math.cos(i*math.tau/12), z+gauge*math.sin(i*math.tau/12))
               for i in range(13)]
    lathe(name, x, y, profile, mat)


def casework(x, body, *, front=True):
    for side in (-1, 1):
        for end in (-1, 1):
            cylinder("Adjustable foot", (x+side*.34,end*.24,.073), .038,.108,steel)
            cylinder("Rubber foot", (x+side*.34,end*.24,.025), .049,.045,rubber)
    box("Hull of cabinet", (x,0,.258), (.83,.61,.34), body,.034)
    if front:
        box("Recess shadow", (x,-.311,.252), (.72,.018,.21), rubber)
        box("Service door", (x,-.327,.253), (.692,.022,.19), body,.015)
        box("Rolled pull", (x,-.351,.292), (.26,.043,.027),chrome)
    box("Counter rim", (x,0,.43), (.90,.68,.045), steel,.023)


def stove(x):
    casework(x, navy, front=False)
    box("Sloping switch panel", (x,-.31,.29), (.75,.034,.15), charcoal)
    for dx in (-.242, .242):
        cylinder("Dial bezel", (x+dx,-.34,.285),.061,.024,chrome,front=True)
        cylinder("Bakelite dial", (x+dx,-.365,.285),.047,.032,rubber,front=True)
        box("Index marker", (x+dx,-.382,.305), (.01,.006,.025),cream,.002)
    for dx in (-.07,.02,.11):
        box("Louvred vent", (x+dx,-.333,.28), (.048,.012,.026),black)
    cylinder("Pilot lamp", (x-.335,-.34,.33),.014,.02,amber,front=True)
    box("Burner surround", (x,0,.456), (.74,.56,.018), cast_iron,.03)
    cylinder("Drip tray", (x,0,.477),.267,.026,chrome)
    cylinder("Gas ring", (x,0,.492),.227,.022,cast_iron)
    for i in range(4):
        a=i*math.pi/2
        grate=box("Cast trivet", (x+.23*math.cos(a),.23*math.sin(a),.516),
                  (.16,.038,.047),cast_iron,.009)
        grate.rotation_euler.z = a
    profile = [(.001,.526),(.187,.526),(.214,.537),(.237,.566),
               (.244,.611),(.244,.817),(.239,.831),(.229,.832),
               (.225,.817),(.224,.619),(.202,.579),(.175,.562),(.001,.562)]
    lathe("Stock pot",x,0,profile,steel)
    rolled_ring("Rolled pot lip",x,0,.826,.239,.012,chrome)
    for side in (-1,1):
        S=lambda d: x+side*d
        tube("Loop handle",[(S(.231),-.097,.748),(S(.29),-.092,.758),
                            (S(.329),-.065,.771),(S(.329),.065,.771),
                            (S(.29),.092,.758),(S(.231),.097,.748)],.021,chrome,True)
        for dy in (-.097,.097):
            box("Handle weld", (S(.24),dy,.747),(.025,.059,.061),chrome)
    # The JS renderer inserts animated soup just below the rolled lip.


def basin(x):
    # Nested rounded rectangles form a recessed, open stainless-steel bowl.
    sections=[(.356,.253,.440,.04),(.352,.248,.465,.046),(.328,.223,.471,.055),
              (.309,.209,.454,.055),(.290,.191,.378,.06),(.235,.141,.341,.064)]
    verts=[]
    for hx,hy,z,r in sections:
        for sx,sy,angle in [(1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)]:
            for step in range(8):
                a=math.radians(angle+90*step/7)
                verts.append((x+sx*(hx-r)+r*math.cos(a),sy*(hy-r)+r*math.sin(a),z))
    n=len(verts)//len(sections)
    faces=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i)
           for j in range(len(sections)-1) for i in range(n)]
    faces.append(tuple(range(len(verts)-n,len(verts))))
    mesh=bpy.data.meshes.new("Pressed basin")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(steel)
    obj=bpy.data.objects.new("Pressed basin",mesh)
    bpy.context.collection.objects.link(obj)
    for poly in mesh.polygons:
        poly.use_smooth = True


def sink(x):
    # Split countertop and cabinet sides around the real sink opening.
    for dx in (-.393,.393):
        box("Edge of sink counter", (x+dx,0,.429),(.095,.68,.045),steel)
        box("Sink cabinet side", (x+dx,0,.226),(.06,.60,.37),navy)
    for dy in (-.292,.292):
        box("Basin surround", (x,dy,.429),(.72,.10,.045),steel)
        box("Cabinet panel", (x,dy,.237),(.79,.04,.334),navy)
    box("Kick plate", (x,0,.062),(.76,.54,.07),rubber)
    for i in (-1,1):
        box("Brushed door", (x+i*.194,-.321,.236),(.369,.025,.276),steel)
        box("Sink door pull", (x+i*.066,-.351,.293),(.10,.038,.027),chrome)
    basin(x-.006)
    cylinder("Strainer", (x-.035,.008,.346),.052,.010,chrome)
    for i in range(7):
        a=i*math.tau/7
        cylinder("Drain hole", (x-.035+.026*math.cos(a),.008+.026*math.sin(a),.352),.008,.003,black)
    # Tall goose-neck with swivel base and separate hot/cold handles.
    cylinder("Tap flange",(x+.15,.272,.455),.062,.037,chrome)
    tube("Gooseneck",[(x+.15,.272,.469),(x+.15,.272,.696),
                      (x+.148,.244,.779),(x+.138,.179,.814),
                      (x+.124,.098,.788),(x+.12,.074,.732)],.026,chrome,True)
    cylinder("Aerator", (x+.12,.074,.728),.033,.036,steel)
    for dx,valve in ((-.22,blue),(-.04,red)):
        cylinder("Valve", (x+dx,.27,.483),.043,.06,chrome)
        box("Valve grip", (x+dx,.27,.526),(.102,.038,.026),valve)


def bowls(x):
    casework(x, cream, front=False)
    box("Open shelf shadow", (x,-.312,.244),(.72,.026,.224),charcoal,.012)
    box("Shelf bottom", (x,-.317,.14),(.74,.079,.03),steel)
    box("Mid shelf", (x,-.332,.238),(.71,.065,.025),steel)
    for i in range(8):
        box("Draining slat",(x-.303+i*.087,0,.468),(.053,.43,.028),teak,.01)
    for side in (-1,1):
        tube("Protective drying rail",[(x+side*.375,-.234,.452),
                                       (x+side*.375,-.234,.536),
                                       (x+side*.375,.234,.536),
                                       (x+side*.375,.234,.452)],.015,chrome)


def serve(x):
    casework(x, navy)
    box("Warming tray",(x,0,.458),(.72,.5,.03),brass,.026)
    box("Enamel inset",(x,-.01,.478),(.664,.425,.018),green,.023)
    for dx in (-.335,.335):
        cylinder("Support foot",(x+dx,.217,.461),.042,.026,brass)
        cylinder("Gantry support",(x+dx,.217,.697),.021,.48,chrome)
    box("Overhead gantry",(x,.217,.919),(.714,.072,.051),brass)
    for dx in (-.170,.170):
        tube("Lamp arm",[(x+dx,.217,.915),(x+dx,.055,.915),
                         (x+dx,.025,.881)],.018,brass)
        profile=[(.032,.895),(.04,.881),(.056,.847),(.11,.805),(.119,.784),(.116,.772)]
        lathe("Spun copper shade", x+dx,.025,profile,copper)
        rolled_ring("Shade lip",x+dx,.025,.774,.116,.008,brass)
        cylinder("Lamp diffuser", (x+dx,.025,.775),.104,.008,amber)
    box("Tray handle", (x,-.285,.474), (.25,.035,.024),brass)


def trash(x):
    box("Pedestal",(x,0,.045),(.68,.59,.09),navy,.052)
    profile=[(.001,.086),(.218,.086),(.246,.102),(.27,.154),
             (.283,.605),(.289,.623),(.294,.644),(.288,.656),(.258,.651),
             (.250,.622),(.236,.154),(.21,.125),(.001,.125)]
    lathe("Steel waste hopper",x,0,profile,steel)
    rolled_ring("Heavy top rim",x,0,.648,.28,.018,chrome)
    rolled_ring("Lower reinforcing hoop",x,0,.162,.263,.016,steel)
    for i in range(16):
        a=i*math.tau/16
        tube("Stamped flute",[(x+.258*math.cos(a),.258*math.sin(a),.186),
                              (x+.28*math.cos(a),.28*math.sin(a),.585)],.012,steel)
    hinge_y=.220
    center=bpy.data.objects.new("Hinged lid",None)
    bpy.context.collection.objects.link(center)
    center.location=(x,hinge_y,.663)
    lid=cylinder("Open lid", (0,-.23,0),.28,.025,steel)
    lid.parent=center
    handle=box("Lid grip",(0,-.314,.039),(.136,.036,.056),rubber)
    handle.parent=center
    center.rotation_euler.x=math.radians(-77)
    box("Foot pedal",(x,-.298,.112),(.196,.102,.030),chrome)
    box("Pedal grip",(x,-.315,.131),(.168,.066,.014),rubber)


if __name__ == "__main__":
    scene = setup(1000,224,100,162,160, samples=128)
    scene.cycles.sample_clamp_indirect = 2.5
    steel=material("Satin 316 stainless",(.68,.74,.77),.99,.29,brushed=True)
    chrome=material("Polished rim and taps",(.85,.89,.91),1,.15)
    navy=material("Deep teal enamel",(.036,.16,.18),.10,.28,coat=.42)
    cast_iron=material("Cast iron",(.055,.068,.075),.8,.48)
    rubber=material("Rubber and bakelite",(.025,.031,.034),0,.44)
    charcoal=material("Graphite enamel",(.046,.063,.064),.12,.38,coat=.25)
    black=material("Dark recess",(.011,.013,.013),0,.55)
    cream=material("Ivory enamel",(.75,.69,.56),.06,.29,coat=.42)
    brass=material("Brushed brass",(.85,.49,.17),.97,.24,brushed=True)
    copper=material("Polished copper",(.92,.38,.18),.99,.22)
    amber=material("Warm lamp glass",(1,.53,.14),0,.2,emission=1.5)
    green=material("Sea-green enamel",(.085,.29,.23),.10,.28,coat=.35)
    teak=material("Oiled teak",(.36,.17,.075),0,.42)
    red=material("Hot valve marker",(.62,.082,.048),.1,.33)
    blue=material("Cold valve marker",(.049,.26,.49),.1,.33)
    for index,build in enumerate((stove,sink,bowls,serve,trash)):
        build(index*1.25)
    save(OUTPUT)
