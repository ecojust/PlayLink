"""Bake the produce cabinet, prep board and serving counter into game sprites."""

import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio import save, setup


def material(name, color, metallic, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    surface = mat.node_tree.nodes.get("Principled BSDF")
    surface.inputs["Base Color"].default_value = (*color, 1)
    surface.inputs["Metallic"].default_value = metallic
    surface.inputs["Roughness"].default_value = roughness
    return mat


def directional_noise(mat, stretch):
    tree = mat.node_tree
    coords = tree.nodes.new('ShaderNodeTexCoord')
    scale = tree.nodes.new('ShaderNodeVectorMath')
    scale.operation = 'MULTIPLY'
    scale.inputs[1].default_value = stretch
    tree.links.new(coords.outputs['Object'], scale.inputs[0])
    noise = tree.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 1
    noise.inputs['Detail'].default_value = 2
    tree.links.new(scale.outputs[0], noise.inputs['Vector'])
    return noise.outputs['Fac']


def wood(name, dark, light):
    mat = material(name, light, 0, .51)
    tree = mat.node_tree
    grain = directional_noise(mat, (4, 93, 64))
    ramp = tree.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*dark, 1)
    ramp.color_ramp.elements[1].color = (*light, 1)
    tree.links.new(grain, ramp.inputs[0])
    tree.links.new(ramp.outputs['Color'], tree.nodes['Principled BSDF'].inputs['Base Color'])
    return mat


def block(name, center, size, mat, bevel=.01):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    rounding = obj.modifiers.new('Folded edges', 'BEVEL')
    rounding.width = bevel
    rounding.segments = 3
    obj.modifiers.new('Surface normals', 'WEIGHTED_NORMAL')
    return obj


def handle(x, y, z, width):
    for side in (-1, 1):
        block('Pull fixing', (x+side*(width/2-.025), y+.012, z),
              (.047, .055, .048), steel)
    block('Rounded pull', (x, y-.015, z), (width, .042, .045), bright, .019)


def cabinet(x):
    # Rubber feet, folded enclosure and independently inset drawer.
    for dx in (-.327, .327):
        for dy in (-.234, .234):
            block('Isolation foot', (x+dx, dy, .051), (.09,.09,.102), seal)
            block('Foot collar', (x+dx, dy, .097), (.095,.095,.038), steel)
    block('Marine enamel enclosure', (x,0,.255), (.823,.581,.312), enamel, .03)
    block('Drawer gasket', (x,-.29,.258), (.75,.021,.219), seal)
    block('Brushed drawer front', (x,-.305,.255), (.731,.024,.196), steel, .014)
    handle(x,-.344,.272,.225)
    block('Worktop underlay', (x,0,.414), (.84,.629,.034), seal, .012)
    block('Rolled countertop', (x,0,.441), (.884,.658,.054), bright, .018)


def produce(x):
    cabinet(x)
    block('Timber crate bottom', (x,0,.481), (.75,.509,.044), walnut)
    for dx in (-.353,.353):
        block('Crate end', (x+dx,0,.548), (.038,.524,.16), ash)
    for dy in (-.245,.245):
        for z in (.508,.574):
            block('Ventilated crate slat', (x,dy,z), (.725,.037,.052), ash, .006)
        for dx in (-.32,.32):
            block('Folded crate band', (x+dx,dy,.54), (.043,.05,.164), steel, .006)


def prep(x):
    cabinet(x)
    # The board has a solid perimeter and a routed juice groove.
    block('Solid maple cutting board', (x,0,.49), (.704,.49,.055), maple, .02)
    for dy in (-.198,.198):
        block('Board groove', (x,dy,.5175), (.623,.01,.002), ash, .001)
    for dx in (-.306,.306):
        block('Board groove', (x+dx,0,.5175), (.01,.393,.002), ash, .001)
    for idx in range(6):
        incision=block('Knife mark', (x-.173+idx*.027,.025,.5188),
                       (.002,.115,.001), ash, .0002)
        incision.rotation_euler.z = -.48 - (idx%3)*.15


def counter(x):
    cabinet(x)
    # End-grain strips encased in a steel rim; a fiddle rail at the far edge.
    for i in range(5):
        block('Laminated top', (x,(i-2)*.099,.48), (.788,.1,.045),
              maple if i%2 else ash, .004)
    for dx in (-.32,.32):
        block('Rail stanchion', (x+dx,.269,.53), (.037,.037,.115), bright)
    block('Tray stop', (x,.269,.576), (.68,.038,.037), bright, .016)


setup(600,224,100,162,160,samples=128)
steel = material('Directional satin stainless', (.68,.74,.77), .97, .32)
surface = steel.node_tree.nodes['Principled BSDF']
surface.inputs['Anisotropic'].default_value = .44
roughness = steel.node_tree.nodes.new('ShaderNodeMapRange')
roughness.inputs['To Min'].default_value = .23
roughness.inputs['To Max'].default_value = .42
steel.node_tree.links.new(directional_noise(steel, (4,70,135)), roughness.inputs[0])
steel.node_tree.links.new(roughness.outputs[0], surface.inputs['Roughness'])
bright = material('Rolled stainless edge', (.73,.77,.79), 1, .195)
enamel = material('Petrol enamel', (.04,.112,.123), .06, .28)
enamel.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = .33
seal = material('Neoprene gasket', (.012,.018,.022), 0, .7)
maple = wood('Maple', (.29,.142,.051), (.78,.49,.22))
ash = wood('Oiled ash', (.147,.064,.027), (.53,.293,.119))
walnut = wood('Crate bottom', (.067,.032,.017), (.257,.122,.048))

produce(0)
prep(1.25)
counter(2.5)
root = Path(__file__).resolve().parents[2]
save(root/'game-library/web/harbor-kitchen/worktops.webp')
