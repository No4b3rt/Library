"""Render the loop frames of a baked/hand-made exercise .blend (see v3/bake_hook.py), composited on the app background.

    blender -b scene.blend --python-exit-code 1 --python tools/render_blend.py -- OUT_DIR [first last]
OUT_DIR gets fNNN.png (RGBA) + comp/fNNN.png, ready for core/encode_loop.py (ping-pong over first..last = k 0 -> 1).
"""
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'v3'))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'core'))
a = sys.argv[sys.argv.index('--') + 1:]
out = os.path.abspath(a[0])
first, last = (int(a[1]), int(a[2])) if len(a) > 2 else (1, 24)
os.makedirs(os.path.join(out, 'comp'), exist_ok=True)
sc = bpy.context.scene
p = bpy.context.preferences.addons['cycles'].preferences
p.compute_device_type = os.environ.get('TANQ_GPU_BACKENDS', 'OPTIX')
p.get_devices()
for d in p.devices:
    d.use = d.type != 'CPU'
sc.cycles.device = 'GPU'
import look_v3  # noqa: E402
for i, f in enumerate(range(first, last + 1)):
    sc.frame_set(f)
    raw = os.path.join(out, 'f%03d.png' % i)
    sc.render.filepath = raw
    bpy.ops.render.render(write_still=True)
    look_v3.composite_on_bg(raw, os.path.join(out, 'comp', 'f%03d.png' % i), bg=(31, 33, 37), soften=0)
print('[render_blend] done', last - first + 1)
