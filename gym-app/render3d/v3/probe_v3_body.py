"""Rest-pose proportion metrics: v2 vs body_v3 (subdiv 0, no relief). Usage: blender -b --python probe_v3_body.py -- [json overrides]"""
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
import sys, json, math, os
R3D = _R3D + ''
sys.path.insert(0, R3D); sys.path.insert(0, R3D + '/v2'); sys.path.insert(0, R3D + '/v3')
import bpy, numpy as np
import look, body_v2, body_v3
def metrics(body, rig):
    V = np.array([v.co[:] for v in body.data.vertices]); z = V[:, 2]
    J = {b.name: np.array(b.head_local) for b in rig.data.bones}
    H = z.max() - z.min()
    nz = J['head'][2]
    face = V[(np.abs(V[:, 0]) < 0.02) & (z > nz - 0.12) & (z < nz + 0.05)]
    fy = face[:, 1].min(); chin = face[face[:, 1] < fy + 0.04][:, 2].min()
    hh = z.max() - chin
    sh = J['upperarm01.L']
    P = V[(np.abs(z - (sh[2] - 0.04)) < 0.03)]; P = P[np.abs(P[:, 0]) < sh[0] + 0.09]
    bid = P[:, 0].max() - P[:, 0].min()
    best = 9
    for zz in np.arange(J['upperleg01.L'][2] + 0.12, sh[2] - 0.2, 0.01):
        Q = V[(np.abs(z - zz) < 0.005) & (np.abs(V[:, 0]) < 0.22)]
        best = min(best, np.ptp(Q[:, 0]))
    def L(a, b): return float(np.linalg.norm(J[b] - J[a]))
    def girth(a, b, f=0.5, slab=0.008):
        A, B = J[a], J[b]; d = (B - A) / np.linalg.norm(B - A); c = A + (B - A) * f
        Q = V[np.abs((V - c) @ d) < slab] - c; Q = Q - np.outer(Q @ d, d); Q = Q[np.linalg.norm(Q, axis=1) < 0.12]
        e1 = np.cross(d, [0, 0, 1.0]); e1 /= np.linalg.norm(e1); e2 = np.cross(d, e1)
        return round(float(max(np.ptp(Q @ e1), np.ptp(Q @ e2))), 4)
    nk = V[(np.abs(z - (J['neck03'][2] - 0.01)) < 0.006) & (np.abs(V[:, 0]) < 0.1)]
    crotch = V[(np.abs(V[:, 0]) < 0.01) & (z < J['upperleg01.L'][2]) & (z > J['upperleg01.L'][2] - 0.2)][:, 2].min()
    hand = V[np.array([any(g.group == body.vertex_groups['wrist.L'].index and g.weight > 0.3 for g in v.groups) for v in body.data.vertices])] if 'wrist.L' in body.vertex_groups else None
    r = dict(H=round(H, 3), head_h=round(hh, 4), heads=round(H / hh, 2), bidelt=round(bid, 3), bidelt_h=round(bid / hh, 2),
             GH=round(2 * sh[0], 3), waist=round(best, 3), sh_waist=round(bid / best, 2),
             neck_w=round(np.ptp(nk[:, 0]), 3), neck_len=round(J['head'][2] - J['neck01'][2], 3),
             chin_crotch_h=round((chin - crotch) / hh, 2), ua=round(L('upperarm01.L', 'lowerarm01.L'), 3), fa=round(L('lowerarm01.L', 'wrist.L'), 3),
             ua_h=round(L('upperarm01.L', 'lowerarm01.L') / hh, 2), ua_w=girth('upperarm01.L', 'lowerarm01.L'), ua_w_h=round(girth('upperarm01.L', 'lowerarm01.L') / hh, 2),
             fa_w=girth('lowerarm01.L', 'wrist.L', 0.25), wrist_w=girth('lowerarm01.L', 'wrist.L', 0.92), thigh_w=girth('upperleg01.L', 'lowerleg01.L', 0.4),
             knee_w=girth('upperleg01.L', 'lowerleg01.L', 0.92), hand_len=round(L('wrist.L', 'finger3-3.L') if 'finger3-3.L' in J else -1, 3))
    return r


argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ov = json.loads(argv[0]) if argv else {}
for name in ('v2', 'v3'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if name == 'v2':
        b, r = body_v2.build(subdiv=0, extra=look.face_targets())
    else:
        b, r = body_v3.build(subdiv=0, extra=look.face_targets(), targets=ov.get('targets'), macro=ov.get('macro'), axilla_reweight=None)
    print('CAND', name, json.dumps(metrics(b, r), default=float))

# hand breadth (MCP line) of the last body: knuckle span + one finger diameter
Jb = {bb.name: np.array(bb.head_local) for bb in r.data.bones}
V = np.array([v.co[:] for v in b.data.vertices])
ax = Jb['finger5-1.L'] - Jb['finger2-1.L']; L = np.linalg.norm(ax); ax /= L
gi = {g.name: g.index for g in b.vertex_groups}
ids = {gi[n] for n in gi if n.startswith(('metacarpal', 'finger2-1', 'finger3-1', 'finger4-1', 'finger5-1')) and n.endswith('.L')}
sel = np.array([any(g.group in ids and g.weight > 0.3 for g in v.groups) for v in b.data.vertices])
pr = (V[sel] - Jb['finger2-1.L']) @ ax
print('HAND knuckle span', round(L, 4), 'breadth', round(float(np.ptp(pr)), 4))
