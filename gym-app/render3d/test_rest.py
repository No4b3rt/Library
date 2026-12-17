import os
import sys
import time

sys.path.insert(0, os.path.dirname(__file__))
import bpy
import numpy as np

from mhbody import build_human
from studio import SKIN, add_camera, add_shadow_catcher, body_material, setup_lights, setup_render, srgb

OUT = os.path.join(os.path.dirname(__file__), 'out')
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
body, rig, joints = build_human()
n = len(body.data.vertices)
col = body.data.color_attributes.new('hl', 'FLOAT_COLOR', 'POINT')
c = np.tile(np.array([*srgb(SKIN), 1.0]), (n, 1))
col.data.foreach_set('color', c.ravel())
body.data.materials.append(body_material())
sub = body.modifiers.new('Sub', 'SUBSURF')
sub.levels = 1
sub.render_levels = 2
setup_render(res=int(sys.argv[-1]) if sys.argv[-1].isdigit() else 480, samples=32)
setup_lights((0, 0, 1.0))
add_shadow_catcher()
for name, loc in [('front', (0, -4.6, 1.05)), ('back', (0, 4.6, 1.05)), ('side', (4.6, 0, 1.05))]:
    add_camera(loc, (0, 0, 0.9), lens=50)
    bpy.context.scene.render.filepath = os.path.join(OUT, f'rest_{name}.png')
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(name, round(time.time() - t, 1), 's')
