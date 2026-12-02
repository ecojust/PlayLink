"""Shared orthographic camera and dock lighting for the Harbor Kitchen PBR bakes.

Run each asset generator from the repository root with Blender 4.3 or later,
for example: blender -b -t 2 -P tools/harbor-kitchen/ship.py
"""

import math
from pathlib import Path

import bpy
from mathutils import Vector


def area(name, position, target, color, power, width, length):
    light = bpy.data.lights.new(name, 'AREA')
    light.shape = 'RECTANGLE'
    light.size = width
    light.size_y = length
    light.energy = power
    light.color = color
    obj = bpy.data.objects.new(name, light)
    bpy.context.collection.objects.link(obj)
    obj.location = position
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def setup(width, height, origin_x, origin_y, scale=80, samples=24):
    """Frame a horizontal deck. At scale 80, X/Y/Z project to 80/59/54 px."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 5
    scene.render.film_transparent = True
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.view_settings.view_transform = 'AgX'

    elevation = math.asin(59 / 80)
    screen_up = Vector((0, math.sin(elevation), math.cos(elevation)))
    toward_camera = Vector((0, -math.cos(elevation), math.sin(elevation)))
    target = Vector(((width / 2 - origin_x) / scale, 0, 0))
    target += screen_up * ((origin_y - height / 2) / scale)
    camera = bpy.data.cameras.new('Galley orthographic camera')
    camera.type = 'ORTHO'
    camera.ortho_scale = max(width, height) / scale
    obj = bpy.data.objects.new(camera.name, camera)
    scene.collection.objects.link(obj)
    obj.location = target + toward_camera * 24
    obj.rotation_euler = (-toward_camera).to_track_quat('-Z', 'Y').to_euler()
    scene.camera = obj

    # A cool sky, a bright horizon and a dark underside give curved metal
    # something to reflect between the large, physically sized dock lights.
    world = bpy.data.worlds.new('Harbor twilight')
    scene.world = world
    world.use_nodes = True
    nodes, links = world.node_tree.nodes, world.node_tree.links
    coords = nodes.new('ShaderNodeTexCoord')
    axis = nodes.new('ShaderNodeSeparateXYZ')
    links.new(coords.outputs['Generated'], axis.inputs[0])
    signed = nodes.new('ShaderNodeMapRange')
    signed.inputs['From Min'].default_value = -1
    links.new(axis.outputs['Z'], signed.inputs[0])
    sky = nodes.new('ShaderNodeValToRGB')
    ramp = sky.color_ramp
    stops = [(0, (.034,.063,.083)), (.42,(.09,.16,.21)), (.52,(1.2,1.42,1.55)),
             (.64,(.32,.44,.57)), (1,(.16,.24,.38))]
    for i, (level, rgb) in enumerate(stops):
        stop = ramp.elements[0] if i == 0 else ramp.elements.new(level) if i < len(stops)-1 else ramp.elements[-1]
        stop.position = level
        stop.color = (*rgb, 1)
    links.new(signed.outputs[0], sky.inputs[0])
    links.new(sky.outputs[0], nodes['Background'].inputs['Color'])
    nodes['Background'].inputs['Strength'].default_value = .6

    area('Long port softbox', (-4, -4, 7), (0, 0, 0),
         (.77,.89,1), 780, 7.5, 2.1)
    area('Amber dock light', (4.7, 3.5, 4.7), (1, 0, 0),
         (1,.54,.24), 590, 4.5, 1.15)
    area('Wheelhouse strip', (-3, 3.8, 4.8), (0, 0, 0),
         (.65,.84,1), 550, 5.2, .82)
    area('Starboard reflection', (7.8, -3, 2.5), (1, 0, .2),
         (.81,.94,1), 270, 3, .7)
    return scene


def save(path):
    scene = bpy.context.scene
    path = Path(path).resolve()
    path.parent.mkdir(parents=True, exist_ok=True)
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.quality = 96
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def save_hull_surface(path):
    """Bake view-space normals and the metallic/roughness range as raw data.

    R/G store the two screen-facing normal components. B reserves the lower
    half for dielectric roughness and the upper half for conducting surfaces.
    The geometry, bevels, bump noise and roughness are shared with the beauty pass.
    """
    for mat in bpy.data.materials:
        if not mat.use_nodes:
            continue
        nodes = mat.node_tree.nodes
        shader = nodes.get('Principled BSDF')
        if shader is None:
            continue
        link = mat.node_tree.links.new
        normal_input = shader.inputs['Normal']
        normal = (normal_input.links[0].from_socket if normal_input.is_linked
                  else nodes.new('ShaderNodeNewGeometry').outputs['Normal'])
        to_camera = nodes.new('ShaderNodeVectorTransform')
        to_camera.vector_type = 'NORMAL'
        to_camera.convert_from = 'WORLD'
        to_camera.convert_to = 'CAMERA'
        link(normal, to_camera.inputs[0])
        axes = nodes.new('ShaderNodeSeparateXYZ')
        link(to_camera.outputs[0], axes.inputs[0])
        rgb = nodes.new('ShaderNodeCombineColor')
        for axis in range(2):
            encode = nodes.new('ShaderNodeMath')
            encode.operation = 'MULTIPLY_ADD'
            link(axes.outputs[axis], encode.inputs[0])
            encode.inputs[1].default_value = .5
            encode.inputs[2].default_value = .5
            link(encode.outputs[0], rgb.inputs[axis])
        rough = shader.inputs['Roughness']
        code = nodes.new('ShaderNodeMath')
        code.operation = 'MULTIPLY_ADD'
        if rough.is_linked:
            link(rough.links[0].from_socket, code.inputs[0])
        else:
            code.inputs[0].default_value = rough.default_value
        code.inputs[1].default_value = .47
        code.inputs[2].default_value = .52 if shader.inputs['Metallic'].default_value >= .5 else .02
        link(code.outputs[0], rgb.inputs[2])
        emit = nodes.new('ShaderNodeEmission')
        link(rgb.outputs[0], emit.inputs['Color'])
        link(emit.outputs[0], nodes.get('Material Output').inputs['Surface'])

    scene = bpy.context.scene
    scene.cycles.samples = 4
    scene.view_settings.view_transform = 'Raw'
    scene.render.dither_intensity = 0
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.color_depth = '8'
    scene.render.filepath = str(Path(path).resolve())
    bpy.ops.render.render(write_still=True)
