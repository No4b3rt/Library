import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
import bpy, numpy as np
from mhbody import build_human
from athlete import ATHLETE
bpy.ops.wm.read_factory_settings(use_empty=True)
body, rig, joints = build_human(**ATHLETE)
for b in rig.data.bones:
    if any(x in b.name for x in ('finger','toe','metacarpal','oculi','jaw','tongue','oris','levator','orbicularis','risorius','temporalis','special','eye')): continue
    print(f"{b.name:16s} head {np.round(b.head_local,3)} tail {np.round(b.tail_local,3)}")
co = np.array([v.co for v in body.data.vertices])
print('min', co.min(0).round(3), 'max', co.max(0).round(3), 'rig z', rig.location.z)
