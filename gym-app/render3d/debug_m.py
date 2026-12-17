import os, sys, time, colorsys
sys.path.insert(0, os.path.dirname(__file__))
import bpy, numpy as np
from mhbody import build_human
from athlete import ATHLETE
from muscles import compute, M
from studio import SKIN, add_camera, add_shadow_catcher, body_material, setup_lights, setup_render, srgb
OUT = os.path.join(os.path.dirname(__file__), 'out')
bpy.ops.wm.read_factory_settings(use_empty=True)
body, rig, joints = build_human(**ATHLETE)
fields, bulge, N = compute(body, rig)
n = len(body.data.vertices)
mode = sys.argv[-1]
base = np.array(srgb(SKIN))
col = np.tile(base, (n, 1))
if mode == 'color':
    for i, (name, *_ ) in enumerate(M):
        h = (i * 0.618) % 1
        c = np.array(srgb(colorsys.hsv_to_rgb(h, 0.8, 0.9)))
        f = fields[name][:, None]
        col = col * (1 - f) + c * f
co = np.array([v.co for v in body.data.vertices]) + N * bulge[:, None]
body.data.vertices.foreach_set('co', co.ravel())
body.data.update()
a = body.data.color_attributes.new('hl', 'FLOAT_COLOR', 'POINT')
a.data.foreach_set('color', np.hstack([col, np.ones((n, 1))]).ravel())
body.data.materials.append(body_material())
sub = body.modifiers.new('Sub', 'SUBSURF'); sub.levels = 1; sub.render_levels = 2
setup_render(res=560, samples=24)
setup_lights((0, 0, 1.0)); add_shadow_catcher()
views = [('front', (0.0, -2.9, 1.25), (0, 0, 1.1), 42), ('back', (0.0, 2.9, 1.25), (0, 0, 1.1), 42), ('side', (2.9, -0.4, 1.25), (0, 0, 1.1), 42),
         ('tf', (0.8, -1.9, 1.5), (0.0, 0, 1.25), 55), ('tb', (-0.8, 1.9, 1.5), (0.0, 0, 1.25), 55), ('lg', (0.6, -2.0, 0.7), (0, 0, 0.55), 50)]
only = os.environ.get('VIEWS', 'tf,tb,lg').split(',')
for name, loc, tgt, lens in [v for v in views if v[0] in only]:
    add_camera(loc, tgt, lens=lens)
    bpy.context.scene.render.filepath = os.path.join(OUT, f'm_{mode}_{name}.png')
    bpy.ops.render.render(write_still=True)
