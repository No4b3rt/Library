import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy, numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
import staging
from body_v2 import build
body, rig = build(subdiv=0)
s, sx = 'L', 1.0
staging._reset(rig)
u, n, a = staging._hand_frame_rest(rig, s, sx)
print('u', tuple(round(x,3) for x in u), 'n', tuple(round(x,3) for x in n), 'a', tuple(round(x,3) for x in a))
signs = staging._curl_signs(rig, s, n)
print('signs', signs)
w = staging._rest_head(rig, f'wrist.{s}')
for t in (0.0, 0.5, 1.0):
    staging._set_curl(rig, s, signs, t)
    for b in ('finger3-1', 'finger3-2', 'finger3-3'):
        p = rig.pose.bones[f'{b}.{s}'].tail - w
        print(t, b, 'u %.3f n %.3f a %.3f' % (p.dot(u), p.dot(n), p.dot(a)))
# mesh check: thumb side
V = np.array([v.co for v in body.data.vertices])
M = staging._masks(body)
dom = np.array(staging._dominant_groups(body))
for g in ('finger1-3.L', 'metacarpal2.L', 'finger3-1.L'):
    P = V[dom == g] - np.array(w)
    print(g, 'mean n %.4f  n-range %.4f..%.4f' % ((P @ np.array(n)).mean(), (P @ np.array(n)).min(), (P @ np.array(n)).max()))
