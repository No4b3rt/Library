import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy, numpy as np, math
bpy.ops.wm.read_factory_settings(use_empty=True)
import staging
from body_v2 import build
body, rig = build(subdiv=0)
stage = staging.build_stage(body, rig)
cam = staging.setup_camera(528, 660, stage)
f = -np.array(cam.matrix_world.col[2][:3])
print('cam loc', tuple(round(x, 3) for x in cam.matrix_world.translation), 'forward', tuple(round(x, 3) for x in f))
print('yaw of forward from +y axis (deg)', round(math.degrees(math.atan2(f[0], f[1])), 1), 'pitch', round(math.degrees(math.asin(f[2])), 1))
sc = bpy.context.scene
P = np.array([rig.matrix_world @ rig.pose.bones[b].head for b in ('upperarm01.L', 'upperarm01.R')])
u, v = staging._project(cam, P, sc)
print('shoulder screen dx px', round((u[0] - u[1]) * 528, 1), 'true width m', round(np.linalg.norm(P[0] - P[1]), 3))
print('bench rot', tuple(round(math.degrees(x), 1) for x in stage['bench'].rotation_euler))
