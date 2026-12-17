"""v3 body: lean, natural 'men's physique' fitness model on the MakeHuman (CC0) mesh.

Same topology, same vertex-group names and the same default MakeHuman skeleton as body_v2.build, so
v2/render_press.py, v2/staging.py, v2/look.py and the anatomy atlas keep working.

Differences from v2 (see the v3 BODY gap list):
  * narrower shoulders/upper body (no shoulder-dist-incr; shoulder-dist-decr, smaller v-shape / pecs / lats,
    torso-scale-horiz-decr), lighter arms and thighs, moderate waist reduction
  * longer torso and neck, longer upper arm, bigger hands and wrists, slightly bigger head, ears pinned back
  * optional axilla re-weighting: torso skin (pec / lat / serratus) medial to the axillary line follows the
    upper arm less (fixes the LBS 'balloon' at lockout)

The anatomy atlas (v2/anatomy.py) is written in absolute rest-space coordinates of the v2 body.  Because the
topology is identical, use anatomy_v3.compute(body, rig) which evaluates the atlas on the v2-shaped mesh and
transfers every per-vertex field by vertex index (see v3/anatomy_v3.py).

    import body_v3
    body, rig = body_v3.build(subdiv=2, extra=look.face_targets())
    body, rig = body_v3.build(subdiv=0, targets={'torso/torso-vshape-incr.target': 0.3})   # overrides
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
for p in (ROOT, os.path.join(ROOT, 'v2'), HERE):
    if p not in sys.path:
        sys.path.insert(0, p)

import bpy
import numpy as np

from mhbody import build_human

MACRO = dict(muscle=1.0, weight=0.30)


def _lr(part, k):
    return [(f'armslegs/{s}-{part}.target', k) for s in ('l', 'r')]


def default_targets():
    """Ordered target list (rel path, weight) of the v3 physique."""
    t = [
        ('macrodetails/proportions/male-young-maxmuscle-minweight-idealproportions.target', 0.6),
        ('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions.target', 0.4),
        # upper body width: lean 'men's physique' V-taper instead of an IFBB one
        # PC it1: fuller chest / wider lats (v3 read thin and flat-chested next to Hevy)
        ('torso/torso-vshape-incr.target', 0.40),
        ('torso/torso-muscle-pectoral-incr.target', 1.0),
        ('torso/torso-muscle-dorsi-incr.target', 0.6),
        ('measure/measure-shoulder-dist-decr.target', 0.4),
        ('torso/torso-scale-horiz-decr.target', 0.20),
        ('stomach/stomach-tone-incr.target', 1.0),
        ('pelvis/pelvis-tone-incr.target', 0.5),
        # longer torso and neck (Hevy's long-torso figure)
        ('measure/measure-neck-height-incr.target', 0.4),
        ('torso/torso-scale-vert-incr.target', 0.5),
        ('neck/neck-scale-horiz-incr.target', 0.5),
        # arm segments: longer upper arm, bigger hands / wrists
        ('measure/measure-upperarm-length-incr.target', 0.8),
        ('measure/measure-wrist-circ-incr.target', 0.4),
        # PC it3: bigger head, less long face (Hevy's head is larger relative to the body)
        ('head/head-scale-horiz-incr.target', 0.80),
        ('head/head-scale-depth-incr.target', 0.60),
        ('head/head-scale-vert-incr.target', 0.40),
        ('head/head-square.target', 0.30),
    ]
    # PC it3: thicker arms (Hevy): more arm muscle + upper/lower arm girth
    t += _lr('upperarm-scale-horiz-incr', 0.8) + _lr('upperarm-scale-depth-incr', 0.8) + \
        _lr('lowerarm-scale-horiz-incr', 0.4) + _lr('lowerarm-scale-depth-incr', 0.3)
    t += _lr('upperarm-shoulder-muscle-incr', 0.8) + _lr('upperarm-muscle-incr', 1.0) + \
        _lr('lowerarm-muscle-incr', 1.0) + _lr('upperleg-muscle-incr', 0.5) + _lr('lowerleg-muscle-incr', 0.6) + \
        _lr('hand-scale-incr', 0.6)
    t += [(f'ears/{s}-ear-wing-decr.target', 0.6) for s in ('l', 'r')]
    t += [(f'ears/{s}-ear-scale-decr.target', 0.2) for s in ('l', 'r')]
    return t


def v2_targets():
    """The v2 target list (for the anatomy reference mesh, see anatomy_v3)."""
    from athlete import ATHLETE
    return list(ATHLETE['extra']) + [
        ('macrodetails/proportions/male-young-maxmuscle-minweight-idealproportions.target', 0.6),
        ('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions.target', 0.4),
        ('torso/torso-vshape-incr.target', 0.35),
        ('measure/measure-shoulder-dist-incr.target', 0.35),
    ]


def _merge(base, overrides):
    """Apply {path: weight} overrides (weight 0 removes the target) to an ordered target list."""
    if not overrides:
        return list(base)
    out, seen = [], set()
    for p, k in base:
        if p in overrides:
            if p in seen:
                continue
            seen.add(p)
            k = overrides[p]
        if k:
            out.append((p, k))
    out += [(p, k) for p, k in overrides.items() if p not in seen and k and p not in dict(base)]
    return out


# ------------------------------------------------------------------------------------------- weights
def _vg_arrays(body):
    """Dense (n, G) weight matrix of the mesh."""
    me = body.data
    n, G = len(me.vertices), len(body.vertex_groups)
    W = np.zeros((n, G), np.float32)
    for v in me.vertices:
        for g in v.groups:
            W[v.index, g.group] = g.weight
    return W


def _edges(body):
    E = np.empty(len(body.data.edges) * 2, np.int64)
    body.data.edges.foreach_get('vertices', E)
    return E.reshape(-1, 2)


def _smooth_cols(W, E, cols, mask, it=3, lam=0.5):
    n = W.shape[0]
    deg = np.bincount(E.ravel(), minlength=n).astype(np.float32)
    deg[deg == 0] = 1
    for _ in range(it):
        for c in cols:
            f = W[:, c]
            acc = np.bincount(E[:, 0], f[E[:, 1]], n) + np.bincount(E[:, 1], f[E[:, 0]], n)
            W[mask, c] = (f + lam * (acc / deg - f))[mask]
    return W


def reweight_axilla(body, rig, factor=0.4, iterations=3, keep_front=0.03, verbose=False):
    """Torso skin medial to the axillary line (pec, lat, serratus, lateral chest wall) follows the
    upper arm less: upperarm01/02 weight * factor, the remainder given to shoulder01 (top / front-back
    near the joint) and spine02 (lower), then a few Laplacian smoothing passes on the edited groups.

    The axillary line is the boundary where the arm cylinder meets the trunk: vertices whose radial
    distance from the humeral axis line is larger than the arm radius and that lie medial (|x| smaller)
    than the gleno-humeral joint + a small margin."""
    me = body.data
    n = len(me.vertices)
    P = np.empty(n * 3)
    me.vertices.foreach_get('co', P)
    P = P.reshape(-1, 3)
    W = _vg_arrays(body)
    gi = {g.name: g.index for g in body.vertex_groups}
    E = _edges(body)
    edited = np.zeros(n, bool)
    cols_all = set()
    for s, sx in (('L', 1.0), ('R', -1.0)):
        B = rig.data.bones
        gh = np.array(B[f'upperarm01.{s}'].head_local)
        el = np.array(B[f'lowerarm01.{s}'].head_local)
        ax = (el - gh) / np.linalg.norm(el - gh)
        ua = [gi[f'upperarm01.{s}'], gi[f'upperarm02.{s}']]
        sh = gi[f'shoulder01.{s}']
        sp = gi['spine02'] if 'spine02' in gi else gi['spine03']
        wa = W[:, ua].sum(1)
        # medial of the joint (trunk side) and below its top; fade in over 2-4 cm medial of the joint
        xm = (gh[0] - P[:, 0]) * sx           # >0: medial of the joint
        t_med = np.clip((xm - 0.005) / 0.035, 0, 1)
        # rule out the arm itself: points near the humeral axis beyond the joint
        rel = P - gh
        tt = rel @ ax
        rr = np.linalg.norm(rel - np.outer(tt, ax), axis=1)
        on_arm = (tt > 0.02) & (rr < 0.06)
        below = np.clip((gh[2] + 0.02 - P[:, 2]) / 0.03, 0, 1)
        if keep_front:
            # pectoral side (in front of the joint) keeps following the arm: at lockout the pec stretches up
            # to the humerus and its lower border runs obliquely up to the armpit (Hevy); only the lat /
            # serratus / lateral chest wall behind it is released
            below = below * np.clip((P[:, 1] - (gh[1] - keep_front)) / 0.03, 0, 1)
        sel = (wa > 1e-3) & ~on_arm & (P[:, 0] * sx > 0)
        f = np.where(sel, 1 - (1 - factor) * t_med * below, 1.0)
        removed = wa * (1 - f)
        if not sel.any():
            continue
        for c in ua:
            W[:, c] *= f
        # remainder: upper part -> shoulder01, lower part -> spine02 (blend over 6-14 cm below the joint)
        dz = gh[2] - P[:, 2]
        lo = np.clip((dz - 0.06) / 0.08, 0, 1)
        W[:, sh] += removed * (1 - lo)
        W[:, sp] += removed * lo
        edited |= removed > 1e-4
        cols_all |= set(ua) | {sh, sp}
        if verbose:
            print('[body_v3] axilla reweight', s, int((removed > 1e-4).sum()), 'verts, max removed', float(removed.max()))
    if not edited.any():
        return 0
    # smoothing region: edited verts + 2 rings
    reg = edited.copy()
    for _ in range(3):
        nb = np.zeros(n, bool)
        nb[E[reg[E[:, 0]], 1]] = True
        nb[E[reg[E[:, 1]], 0]] = True
        reg |= nb
    cols = sorted(cols_all)
    tot0 = W[reg].sum(1)
    W = _smooth_cols(W, E, cols, reg, iterations)
    # renormalise to the original per-vertex total
    tot1 = W[reg].sum(1)
    W[reg] *= (tot0 / np.maximum(tot1, 1e-6))[:, None]
    # write back the changed columns
    idx = np.nonzero(reg)[0]
    for c in cols:
        vg = body.vertex_groups[c]
        for i in idx:
            w = float(W[i, c])
            if w > 1e-4:
                vg.add([int(i)], w, 'REPLACE')
            else:
                vg.remove([int(i)])
    return int(edited.sum())


# ---------------------------------------------------------------------------------------------- build
def build(subdiv=2, extra=(), targets=None, macro=None, axilla_reweight=0.4, keep_front=0.03, verbose=False, **opts):
    """Build the v3 body.  extra: additional (target, weight) list appended (e.g. look.face_targets());
    targets: {path: weight} overrides of default_targets(); macro: overrides of MACRO (muscle/weight);
    axilla_reweight: upperarm weight factor on the trunk skin medial to the axilla (None/1 = off).
    Returns (body_obj, rig) like body_v2.build."""
    kw = dict(MACRO, **(macro or {}))
    kw['extra'] = _merge(default_targets(), targets) + list(extra)
    body, rig, joints = build_human(**kw)
    arm_mod = body.modifiers['Armature']
    body.modifiers.remove(arm_mod)
    if subdiv:
        bpy.context.view_layer.objects.active = body
        sub = body.modifiers.new('Sub', 'SUBSURF')
        sub.levels = subdiv
        sub.render_levels = subdiv
        bpy.ops.object.modifier_apply(modifier=sub.name)
    if axilla_reweight is not None and axilla_reweight < 1:
        reweight_axilla(body, rig, axilla_reweight, keep_front=keep_front, verbose=verbose)
    mod = body.modifiers.new('Armature', 'ARMATURE')
    mod.object = rig
    for p in body.data.polygons:
        p.use_smooth = True
    body['body_version'] = 'v3'
    body['body_subdiv'] = int(subdiv)
    body['extra_targets'] = json.dumps([list(e) for e in extra])
    return body, rig


if __name__ == '__main__':
    import time
    bpy.ops.wm.read_factory_settings(use_empty=True)
    t = time.time()
    b, r = build(verbose=True)
    print('verts', len(b.data.vertices), 'groups', len(b.vertex_groups), round(time.time() - t, 1), 's')
