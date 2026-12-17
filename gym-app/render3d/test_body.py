import os, sys, time
sys.path.insert(0, os.path.dirname(__file__))
import bpy, numpy as np
from mhbody import build_human
from athlete import ATHLETE
from studio import SKIN, add_camera, add_shadow_catcher, body_material, setup_lights, setup_render, srgb
OUT = os.path.join(os.path.dirname(__file__), 'out')
bpy.ops.wm.read_factory_settings(use_empty=True)
body, rig, joints = build_human(**ATHLETE)
n = len(body.data.vertices)
col = body.data.color_attributes.new('hl', 'FLOAT_COLOR', 'POINT')
col.data.foreach_set('color', np.tile(np.array([*srgb(SKIN), 1.0]), (n, 1)).ravel())
body.data.materials.append(body_material())
sub = body.modifiers.new('Sub', 'SUBSURF'); sub.levels = 1; sub.render_levels = 2
setup_render(res=500, samples=32)
setup_lights((0, 0, 1.0)); add_shadow_catcher()
for name, loc, tgt in [('front', (0.9, -2.6, 1.35), (0, 0, 1.2)), ('back', (-0.9, 2.6, 1.35), (0, 0, 1.2))]:
    add_camera(loc, tgt, lens=50)
    bpy.context.scene.render.filepath = os.path.join(OUT, f'ath_{name}.png')
    t = time.time(); bpy.ops.render.render(write_still=True); print(name, round(time.time() - t, 1))
