"""Export the three S11 printable parts in mm from the open Blender assembly.

blender -b S11/M12-S11.blend --python-exit-code 1 -P S11/export_print.py
An optional directory after -- overrides the default S11/print/.
"""
import math
from pathlib import Path
import sys

import bpy
from mathutils import Matrix


def export_part(original, rotation_x, destination, scene):
    # An unparented copy keeps the manufacturer's assembly datums untouched.
    part = original.copy()
    part.parent = None
    scene.collection.objects.link(part)
    transform = Matrix.Rotation(math.radians(rotation_x), 4, 'X') @ original.matrix_world
    # Use mesh vertices: rotated bounding-box corners need not touch the part.
    coords = [transform @ v.co for v in original.data.vertices]
    low = [min(p[i] for p in coords) for i in range(3)]
    high = [max(p[i] for p in coords) for i in range(2)]
    part.matrix_world = Matrix.Translation((-(low[0]+high[0])/2, -(low[1]+high[1])/2, -low[2])) @ transform
    try:
        bpy.ops.object.select_all(action='DESELECT')
        part.select_set(True)
        bpy.context.view_layer.objects.active = part
        bpy.context.view_layer.update()
        bpy.ops.wm.stl_export(filepath=str(destination), check_existing=False,
                              export_selected_objects=True, use_scene_unit=False)
    finally:
        bpy.data.objects.remove(part, do_unlink=True)


def main():
    output = (Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv
              else Path(__file__).resolve().parent/'print')
    scene = next(s for s in bpy.data.scenes if s.name.startswith('01'))
    bpy.context.window.scene = scene
    shell = next(o for o in scene.objects if o.name.startswith('Back shell |'))
    parts = [(shell, shell['Print rotation X (deg)'], 'S11-lower-shell.stl')]
    parts.extend((scene.objects['Detachable palm grip '+side], 0, 'S11-grip-'+side+'.stl')
                 for side in ('L','R'))
    output.mkdir(parents=True, exist_ok=True)
    for obj, rotation, filename in parts:
        export_part(obj, rotation, output/filename, scene)


if __name__ == '__main__':
    main()
