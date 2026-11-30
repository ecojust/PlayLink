"""Build the S11 structural variant from the saved S01 compact assembly."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import feet
import shell


def underside(assembly):
    """Open the model at the design change, with the full assembly still editable."""
    scene = bpy.data.scenes.new('09  ·  Underside supports · S11')
    for collection in assembly.collection.children:
        if not collection.name.startswith('Studio'):
            scene.collection.children.link(collection)
    scene.unit_settings.system = assembly.unit_settings.system
    scene.unit_settings.scale_length = assembly.unit_settings.scale_length
    scene.render.engine = 'BLENDER_WORKBENCH'
    shade = scene.display.shading
    shade.color_type = 'MATERIAL'
    shade.light = 'STUDIO'
    shade.show_cavity = True
    shade.cavity_type = 'WORLD'
    scene.render.resolution_x = 1440
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    camera = bpy.data.objects.new('Camera · S11 back', bpy.data.cameras.new('S11 back'))
    scene.collection.objects.link(camera)
    camera.location = (96, -176, -155)
    target = Vector((0, -2, -5))
    camera.rotation_euler = (target-camera.location).to_track_quat('-Z', 'Y').to_euler()
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 223
    camera.data.clip_end = 1200
    scene.camera = camera
    bpy.context.window.scene = scene
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.region_3d.view_perspective = 'CAMERA'
            space.region_3d.view_camera_zoom = 2
            space.region_3d.view_location = target
            space.region_3d.view_distance = 192
            space.region_3d.view_rotation = camera.rotation_euler.to_quaternion()
            space.overlay.show_overlays = False
            space.shading.color_type = 'MATERIAL'


def build(label):
    bpy.ops.wm.open_mainfile(filepath=str(HERE.parent/'S01'/'M12-S01.blend'))
    assembly = next(s for s in bpy.data.scenes if s.name.startswith('01'))
    bpy.context.window.scene = assembly
    shell.apply()
    feet.apply()
    label(assembly, {'id': 'S11'})
    for scene in bpy.data.scenes:
        scene.name = scene.name.replace('S01', 'S11')
        if scene.name[:2] in ('01', '02', '03', '07', '08'):
            ground = next(o for o in scene.objects if o.name.startswith('Backdrop'))
            ground_z = (ground.matrix_world @ Vector(ground.bound_box[0])).z
            ground.location.z += shell.TABLE_Z - .05 - ground_z
    assembly['Grip design'] = 'S11 · ESP32 槽支撑与可拆握把脚'
    notes = next(t for t in bpy.data.texts if '阅读我' in t.name)
    spec = notes.as_string().split('pureTV M12-S01｜', 1)[1].replace('裸壳最大厚度 31.8 mm。', '')
    notes.clear()
    notes.name = '阅读我 · M12-S11'
    notes.write('S11 · ESP32 槽支撑与可拆握把脚\n'
                '09 为底壳装配视图。选中 Detachable grip foot L 或 R 可独立查看左右支脚。\n'
                '肩侧 ESP32 槽底与两只支脚共面。中段底壳向上收薄。\n\npureTV M12-S11｜' + spec)
    underside(assembly)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'M12-S11.blend'), compress=True)
