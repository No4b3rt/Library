"""Rest-pose proportion metrics for candidate MakeHuman target sets (v3 body diagnosis)."""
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
import sys, json, math
R3D = _R3D + ''
sys.path.insert(0, R3D); sys.path.insert(0, R3D + '/v2')
import bpy, numpy as np
from mhbody import build_human
from athlete import ATHLETE
import look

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

CANDS = {}
v2 = list(ATHLETE['extra']) + [
    ('macrodetails/proportions/male-young-maxmuscle-minweight-idealproportions.target', 0.6),
    ('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions.target', 0.4),
    ('torso/torso-vshape-incr.target', 0.35), ('measure/measure-shoulder-dist-incr.target', 0.35)]
CANDS['v2'] = dict(muscle=1.0, weight=0.30, extra=v2)
lean = [('stomach/stomach-tone-incr.target', 1.0), ('pelvis/pelvis-tone-incr.target', 0.5),
        ('macrodetails/proportions/male-young-maxmuscle-minweight-idealproportions.target', 0.6),
        ('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions.target', 0.4)]
def LR(p, k): return [(f'armslegs/{s}-{p}.target', k) for s in ('l', 'r')]
c1 = lean + [('torso/torso-vshape-incr.target', 0.25), ('torso/torso-muscle-pectoral-incr.target', 0.35),
             ('torso/torso-muscle-dorsi-incr.target', 0.2), ('measure/measure-waist-circ-decr.target', 0.15),
             ('neck/neck-scale-horiz-incr.target', 0.3)] + LR('upperarm-muscle-incr', 0.3) + LR('upperarm-shoulder-muscle-incr', 0.4) + \
     LR('lowerarm-muscle-incr', 0.5) + LR('upperleg-muscle-incr', 0.3) + LR('lowerleg-muscle-incr', 0.5)
CANDS['c1_noShoulderDist'] = dict(muscle=1.0, weight=0.30, extra=c1)
c2 = c1 + [('measure/measure-shoulder-dist-decr.target', 0.4), ('measure/measure-upperarm-length-incr.target', 0.6),
           ('measure/measure-neck-height-incr.target', 0.5), ('torso/torso-scale-vert-incr.target', 0.3)] + LR('hand-scale-incr', 0.5)
CANDS['c2'] = dict(muscle=1.0, weight=0.30, extra=c2)
c3 = c1 + [('measure/measure-shoulder-dist-decr.target', 0.8), ('measure/measure-upperarm-length-incr.target', 1.0),
           ('measure/measure-neck-height-incr.target', 1.0), ('torso/torso-scale-vert-incr.target', 0.5),
           ('measure/measure-upperarm-circ-decr.target', 0.3)] + LR('hand-scale-incr', 1.0)
CANDS['c3'] = dict(muscle=1.0, weight=0.30, extra=c3)
CANDS['c3_muscle0.8'] = dict(muscle=0.8, weight=0.30, extra=c3)
res = {}
for name, kw in CANDS.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    kw = dict(kw); kw['extra'] = list(kw['extra']) + look.face_targets()
    b, r, _j = build_human(**kw)
    res[name] = metrics(b, r)
    print('CAND', name, json.dumps(res[name], default=float))
