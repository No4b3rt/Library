"""Read-only smoothness check of a finished scene: twist of each arm/leg bone around its own axis per frame and the biggest
skin movement near the shoulders that the joint positions do not explain.  blender -b <slug>.blend --python tools/check_twist.py"""
import math
import os

import bpy
import numpy as np

slug = os.path.splitext(os.path.basename(bpy.data.filepath))[0]
sc = bpy.context.scene
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pack_bridge.py'), encoding='utf-8').read()
N = sc.frame_end if f"'{slug}'" in src else 24  # only the cyclic exercises are named in pack_bridge.py
LIM = lambda b: 5.2 if b.startswith('lowerarm') else 3.2  # the forearm may turn a little faster
names = [b.name for b in arm.pose.bones]
bones = [n for n in names if n.split('.')[0] in ('shoulder01', 'upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'upperleg01', 'upperleg02', 'lowerleg01')]
hum = bpy.data.objects['Human']
prev, tw, sw, vel = {}, {b: [] for b in bones}, {b: [] for b in bones}, []
co0 = None
for f in (2, 1):  # warm-up: the very first evaluation can return an unsettled mesh
    sc.frame_set(f)
    len(hum.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices)
for f in range(1, N + 1):
    sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    for b in bones:
        q = (arm.matrix_world @ arm.pose.bones[b].matrix).to_quaternion()
        if b in prev:
            d = prev[b].inverted() @ q  # in the bone's own frame; its axis is Y
            t = 2 * math.degrees(math.atan2(d.y, d.w))
            t = (t + 180) % 360 - 180
            tw[b].append(t)
            sw[b].append(min(x := math.degrees(prev[b].rotation_difference(q).angle), 360 - x))
        prev[b] = q
    me = hum.evaluated_get(dg).data
    co = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    if co0 is not None:
        vel.append(np.linalg.norm(co - co0, axis=1))
    co0 = co.copy()
worst = max(bones, key=lambda b: max(map(abs, tw[b])) / LIM(b))
m = max(map(abs, tw[worst]))
print(f'TW {slug} biggest twist {m:.1f} deg/frame in {worst}', '<-- SKIN WILL SWIVEL, limit 3, forearm 5' if m > LIM(worst) else 'ok')
for b in bones:
    if max(map(abs, tw[b])) > LIM(b):
        print(f'TW {slug} {b}: twist sum {sum(tw[b]):+.0f} | per frame', ' '.join(f'{t:+.0f}' for t in tw[b]), '| turn', ' '.join(f'{t:.0f}' for t in sw[b]))
V = np.array(vel)
acc = np.abs(np.diff(V, axis=0))
print(f'TW {slug} biggest change of skin speed {acc[1:].max() * 1000:.0f} mm/frame2 at frame {acc[1:].max(1).argmax() + 3}', '<-- JUMP?' if acc[1:].max() > 0.02 else 'ok')
# the loop turns around at its ends, so the first and last step must be the small ones; a correction keyed to another value in
# frame 1 only (axilla, pec_flat, stg_k2_shoulder, CorrSmooth) makes the shoulders pop every time the film starts again
for n, a, b in (('1-2', V[0], V[1]), (f'{N - 1}-{N}', V[-1], V[-2])):
    d = (a - b).max() * 1000
    print(f'TW {slug} step {n} is at most {d:.0f} mm bigger than its neighbour', '<-- POPS AT THE LOOP END' if d > 5 and N == 24 else 'ok')
keys = hum.data.shape_keys.key_blocks if hum.data.shape_keys else []
vals = {}
for f in (1, 2, N // 2, N):
    sc.frame_set(f)
    for k in keys:
        vals.setdefault(k.name, set()).add(round(k.value, 3))
    for m in hum.modifiers:
        if hasattr(m, 'factor'):
            vals.setdefault(m.name, set()).add(round(m.factor, 3))
bad = {k: sorted(v) for k, v in vals.items() if len(v) > 1 and not k.startswith('Deltoid')}
print(f'TW {slug} corrections that change during the loop:', bad or 'none')
