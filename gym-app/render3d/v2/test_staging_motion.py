"""Motion continuity check: twist, elbow, grip path and contact checks over k in [0, 1]."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy, numpy as np, math
bpy.ops.wm.read_factory_settings(use_empty=True)
import staging
from body_v2 import build
body, rig = build(subdiv=int(os.environ.get('SUB', '0')))
stage = staging.build_stage(body, rig)
prev = None
for k in np.linspace(0, 1, 11):
    r = staging.pose_press(body, rig, k, stage['params'])
    ck = staging.check_contacts(body, rig, stage)
    gL = rig.matrix_world @ r['L']['grip']
    gR = rig.matrix_world @ r['R']['grip']
    ax = gL.col[0].to_3d()
    head = rig.matrix_world @ rig.pose.bones['head'].head
    sh = rig.matrix_world @ rig.pose.bones['upperarm01.L'].head
    print('k %.1f twistL %6.1f elbowL %s gripL %s gap %.3f axisL %s plate_pen %d/%d hand_pen %d gripZ-earZ %.3f' % (
        k, r['L']['twist_deg'], tuple(round(x, 3) for x in (rig.matrix_world @ r['L']['elbow'])),
        tuple(round(x, 3) for x in gL.translation), (gL.translation - gR.translation).length,
        tuple(round(x, 2) for x in ax), ck['plate_pen_L'], ck['plate_pen_R'], ck['hand_pen_L'] + ck['hand_pen_R'],
        gL.translation.z - (head.z + 0.04)))
