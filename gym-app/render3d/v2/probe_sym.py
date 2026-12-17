import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE)); sys.path.insert(0, HERE)
import bpy, numpy as np
from mathutils import Matrix
import body_v2, look, staging
bpy.ops.wm.read_factory_settings(use_empty=True)
body, rig = body_v2.build(extra=look.face_targets())
stage = staging.build_stage(body, rig, {})
M = Matrix.Diagonal((-1, 1, 1))
# rest symmetry
for b in ['clavicle', 'shoulder01', 'upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist']:
    L = rig.data.bones[b + '.L'].matrix_local.to_3x3(); R = rig.data.bones[b + '.R'].matrix_local.to_3x3()
    Rm = M @ R @ M
    print('rest', b, 'head L', tuple(round(x, 3) for x in rig.data.bones[b + '.L'].head_local),
          'R', tuple(round(x, 3) for x in rig.data.bones[b + '.R'].head_local),
          'ang', round(math.degrees((L.to_quaternion().rotation_difference(Rm.to_quaternion())).angle), 1))
for k in (0.0, 1.0):
    res = staging.pose_press(body, rig, k, stage['params'])
    print('k', k, 'twist L', round(res['L']['twist_deg'], 1), 'R', round(res['R']['twist_deg'], 1))
    for b in ['clavicle', 'shoulder01', 'upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist']:
        L = rig.pose.bones[b + '.L'].matrix.to_3x3(); R = rig.pose.bones[b + '.R'].matrix.to_3x3()
        Rm = M @ R @ M
        # relative to rest
        Lr = L @ rig.data.bones[b + '.L'].matrix_local.to_3x3().inverted()
        Rr = R @ rig.data.bones[b + '.R'].matrix_local.to_3x3().inverted()
        print('  ', b, 'mirror diff', round(math.degrees(L.to_quaternion().rotation_difference(Rm.to_quaternion()).angle), 1),
              'rot L', round(math.degrees(Lr.to_quaternion().angle), 1), 'rot R', round(math.degrees(Rr.to_quaternion().angle), 1))
