import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE)); sys.path.insert(0, HERE)
import bpy, numpy as np
from body_v2 import build
import test_anatomy_rig as R
bpy.ops.wm.read_factory_settings(use_empty=True)
body, rig = build()
body.modifiers.remove(body.modifiers['Armature']); body.parent = None
n = len(body.data.vertices)
for k in ('groove', 'fib', 'fibw'):
    R.set_attr(body, k, np.zeros(n))
body.data.materials.append(R.skin_material())
R.setup(res=420, samples=12)
for view, tgt, sc in (('front', (0, 0, 0.35), 1.0), ('back', (0, 0, 0.35), 1.0), ('side', (0, 0, 0.35), 1.0)):
    R.camera(view, (0, 0, 0.05), ortho=1.9)
    R.lights_for(view, (0, 0, 0.05))
    R.render(os.path.join(R.OUT, f'plain_{view}.png'))
