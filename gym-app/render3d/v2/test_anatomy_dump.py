"""Dump the rest-pose body_v2 mesh data (positions, normals, faces, weights, bones) to an npz for fast numpy iteration."""
import os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import bpy, numpy as np
from body_v2 import build
OUT = os.path.join(os.path.dirname(HERE), 'out', 'v2', 'anatomy')
bpy.ops.wm.read_factory_settings(use_empty=True)
t = time.time()
body, rig = build()
print('build', time.time() - t)
me = body.data
n = len(me.vertices)
P = np.zeros(n * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
N = np.zeros(n * 3); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3)
nl = np.zeros(len(me.polygons), dtype=np.int32); me.polygons.foreach_get('loop_total', nl)
lv = np.zeros(len(me.loops), dtype=np.int32); me.loops.foreach_get('vertex_index', lv)
print('poly sizes', np.unique(nl))
F = lv.reshape(-1, 4) if (nl == 4).all() else None
names = [g.name for g in body.vertex_groups]
W = np.zeros((n, len(names)), np.float32)
t = time.time()
for v in me.vertices:
    for g in v.groups:
        W[v.index, g.group] = g.weight
print('weights', time.time() - t)
bn = [b.name for b in rig.data.bones]
BH = np.array([b.head_local for b in rig.data.bones]); BT = np.array([b.tail_local for b in rig.data.bones])
np.savez_compressed(os.path.join(OUT, 'rest.npz'), P=P, N=N, F=F, W=W, gnames=np.array(names), bnames=np.array(bn), BH=BH, BT=BT, rigloc=np.array(rig.location))
print('n', n, 'groups', len(names))
