"""Debug the grip solver: closure, inscribed radius, final clearance per group."""
# --- r3d portable paths (inserted by tools/port_scratch.py) ------------------------------------------------
import os as _os  # noqa: E402
import sys as _sys  # noqa: E402
_R3D = _os.path.dirname(_os.path.abspath(__file__))
while not _os.path.isfile(_os.path.join(_R3D, 'core', 'paths.py')) and _os.path.dirname(_R3D) != _R3D:
    _R3D = _os.path.dirname(_R3D)
if _R3D not in _sys.path:
    _sys.path.insert(0, _R3D)
import core.paths as _r3d_paths  # noqa: E402  (MH data dir, out/, ref/, Blender-local Pillow in .pydeps)
# --- end r3d -------------------------------------------------------------------------------------------------
import os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy, numpy as np, math
from collections import Counter
bpy.ops.wm.read_factory_settings(use_empty=True)
import staging
from body_v2 import build
body, rig = build(subdiv=int(os.environ.get('SUB', '0')))
import json
P = staging._p(json.loads(os.environ.get('PAR', '{}')))
body.modifiers['Armature'].use_deform_preserve_volume = True
t = time.time()
g = staging._ensure_grip(rig, body, P)
print('solve', round(time.time() - t, 1))
print('thick', {k: [round(x, 4) for x in v] for k, v in g['thick_L'].items()})
for s in 'L':
    print('angles', {k: [round(x) for x in v] for k, v in g['angles_' + s].items()}, 'thumb', [round(x, 4) for x in g['thumb_' + s]], 'gaps', {k: [round(x, 4) for x in v] for k, v in g['gaps_' + s].items()})
staging._reset(rig)
staging._apply_grip(rig, g)
M = staging._masks(body)
dom = np.array(staging._dominant_groups(body))
V = staging.evaluated_points(body, deform_only=True)
inv = np.array(rig.matrix_world.inverted()); V = V @ inv[:3, :3].T + inv[:3, 3]
for s in 'L':
    G = staging.grip_matrix(rig, s)
    c = np.array(G.translation); ax = np.array(G.col[0][:3])
    sel = M['hand_' + s]
    rad, al = staging._radial(V[sel], c, ax)
    on = np.abs(al) < 0.075
    bad = on & (rad < P['handle_r'])
    print('bad', bad.sum(), Counter(dom[sel][bad]).most_common(8))
    for f in ['finger1', 'finger2', 'finger3', 'finger4', 'finger5']:
        fs = np.char.startswith(dom[sel].astype(str), f) & on
        print(f, 'min gap', round(float(rad[fs].min() - P['handle_r']), 4))
for f in ['finger1', 'finger2', 'finger3', 'finger4', 'finger5']:
    angs = []
    for j in (1, 2, 3):
        q = rig.pose.bones[f'{f}-{j}.L'].rotation_quaternion
        angs.append(round(math.degrees(q.angle), 1))
    print('ang', f, angs)
G = staging.grip_matrix(rig, 'L'); c = G.translation; ax = G.col[0].to_3d()
for f in ['finger2', 'finger3', 'finger5']:
    row = []
    for j in (1, 2, 3):
        pb = rig.pose.bones[f'{f}-{j}.L']
        row.append((round(staging._line_dist(pb.head, c, ax), 4), round(staging._seg_min_dist(pb.head, pb.tail, c, ax), 4), round(pb.length, 4)))
    print('geo', f, row)
# 2D section of joints for each finger + circles
G = staging.grip_matrix(rig, 'L'); c = np.array(G.translation); ax = np.array(G.col[0][:3]); e1 = np.array(G.col[1][:3]); e2 = np.cross(ax, e1)
pts = {}
for f in ['finger2', 'finger3', 'finger4', 'finger5', 'finger1']:
    js = [np.array(rig.pose.bones[f'{f}-1.L'].head)] + [np.array(rig.pose.bones[f'{f}-{j}.L'].tail) for j in (1, 2, 3)]
    pts[f] = [[(p - c) @ e1, (p - c) @ e2, (p - c) @ ax] for p in js]
V = staging.evaluated_points(body, deform_only=True)
inv = np.array(rig.matrix_world.inverted()); V = V @ inv[:3, :3].T + inv[:3, 3]
H = V[M['hand_L']] - c
sel = np.abs(H @ ax) < 0.01
json.dump({'pts': pts, 'skin': np.stack([H[sel] @ e1, H[sel] @ e2], 1).tolist(), 'thick': {k: list(v) for k, v in g['thick_L'].items()}},
          open(_R3D + '/out/v2/staging/tmp/sec.json', 'w'))
