"""Probe: rest-pose bone geometry and local axes (armature space)."""
import os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
from body_v2 import build
t = time.time()
body, rig = build(subdiv=int(os.environ.get('SUB', '0')))
print('build', round(time.time() - t, 1), 'rig loc', tuple(rig.location), 'verts', len(body.data.vertices))
for b in rig.data.bones:
    if b.name.endswith('.R'):
        continue
    m = b.matrix_local
    print(f"{b.name:14s} h={tuple(round(x,3) for x in b.head_local)} t={tuple(round(x,3) for x in b.tail_local)} "
          f"X={tuple(round(x,2) for x in m.col[0][:3])} Z={tuple(round(x,2) for x in m.col[2][:3])} par={b.parent.name if b.parent else None}")
zs = [v.co.z for v in body.data.vertices]
print('zmin', min(zs), 'zmax', max(zs))
