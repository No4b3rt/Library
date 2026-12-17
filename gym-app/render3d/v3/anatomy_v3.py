"""Anatomy atlas for the v3 body by vertex-index transfer from the v2 reference shape.

v2/anatomy.py draws its 58-muscle atlas in absolute rest-space coordinates of the v2 body (body_v2.build).
The v3 body (v3/body_v3.py) has the same MakeHuman topology and subdivision but different proportions
(narrower shoulders, longer torso/neck/upper arm), so evaluating the atlas directly on it would misplace
pecs, abs and delts.  Instead:

  1. build the v2-shaped reference mesh with the same extra targets and subdivision (identical vertex order),
  2. evaluate the (v3-tuned) atlas on it,
  3. return the per-vertex fields, which apply 1:1 to the v3 mesh (same indices).

v3 atlas tuning (gap list): narrower rectus abdominis (lateral border x * RA_SCALE; oblique start points
follow), flatter rectus blocks, much flatter quads (amp (0.006,0.010) -> (0.003,0.004)) and a softer
vastus medialis groove (1.15 -> 0.8).

    import anatomy_v3
    r = anatomy_v3.compute(body, rig, post=lambda r, P, N, ref_rig: ...)   # post runs on the reference
"""
import copy
import json
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
for p in (ROOT, os.path.join(ROOT, 'v2'), HERE):
    if p not in sys.path:
        sys.path.insert(0, p)

import bpy
import numpy as np

import anatomy as A2
from anatomy import highlight, mesh_from_blender  # noqa: F401  (re-exported)

RA_SCALE = 0.82
RA_AMP = (0.0025, 0.0025)
RA_AMP_LOW = (0.002, 0.0012)
AMP = {
    'rectus_femoris': (0.003, 0.004),
    'vastus_lateralis': (0.003, 0.004),
    'vastus_medialis': (0.003, 0.004),
}
GROOVE = {'vastus_medialis': 0.8}


def atlas_v3(ra_scale=RA_SCALE):
    """Deep copy of the v2 ATLAS with the v3 changes."""
    atlas = copy.deepcopy(A2.ATLAS)
    old = list(A2._RA_LAT)
    try:
        A2._RA_LAT[:] = [(z, x * ra_scale) for z, x in old]
        blocks = {f'rectus_abdominis_{k + 1}': A2._ra_block(k) for k in range(4)}
    finally:
        A2._RA_LAT[:] = old
    new_lat = [(z, x * ra_scale) for z, x in old]
    for p in atlas:
        n = p['name']
        if n in blocks:
            p['shapes'] = [('front', blocks[n])]
            p['amp'] = RA_AMP if n != 'rectus_abdominis_4' else RA_AMP_LOW
        elif n == 'external_oblique':
            # the oblique's medial edge follows the rectus lateral border (last 4 front-view points)
            chart, pts = p['shapes'][0]
            pts = list(pts)
            src = {round(old[i][1] - 0.004, 6): new_lat[i][1] - 0.004 for i in (1, 3, 5, 7)}
            out = []
            for q in pts:
                if isinstance(q, tuple) and len(q) == 3 and q[0] == 'f' and round(q[1], 6) in src:
                    out.append(('f', src[round(q[1], 6)], q[2]))
                else:
                    out.append(q)
            # first points of the oblique (top medial corner) move inward with the rectus too
            out = [('f', q[1] * (ra_scale + (1 - ra_scale) * 0.5), q[2]) if (isinstance(q, tuple) and q[0] == 'f'
                   and q[2] > 0.40 and q[1] < 0.10) else q for q in out]
            p['shapes'] = [(chart, out)]
        if n in AMP:
            p['amp'] = AMP[n]
        if n in GROOVE:
            p['groove'] = GROOVE[n]
    return atlas


def _remove(objs):
    for o in objs:
        data = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if data is not None and data.users == 0:
            if isinstance(data, bpy.types.Mesh):
                bpy.data.meshes.remove(data)
            elif isinstance(data, bpy.types.Armature):
                bpy.data.armatures.remove(data)


def reference(body):
    """Build the v2-shaped reference (body, rig) matching body's subdivision and extra targets."""
    import body_v2
    extra = json.loads(body.get('extra_targets', '[]'))
    sub = int(body.get('body_subdiv', 2))
    act = bpy.context.view_layer.objects.active
    rb, rr = body_v2.build(subdiv=sub, extra=[tuple(e) for e in extra])
    bpy.context.view_layer.objects.active = act
    if len(rb.data.vertices) != len(body.data.vertices):
        _remove([rb, rr])
        raise RuntimeError('anatomy_v3: reference vertex count %d != body %d'
                           % (len(rb.data.vertices), len(body.data.vertices)))
    return rb, rr


def compute(body, rig, post=None, verbose=False, direct=False):
    """Anatomy fields (same dict as v2 anatomy.compute) for a v3 body.

    direct=True evaluates the atlas on the body itself (only sensible for the v2 shape).
    post(r, P_ref, N_ref, ref_rig) runs on the reference rest mesh before it is deleted (for fields
    defined in absolute v2 coordinates, e.g. render_press.shape_fields' navel pit)."""
    t = time.time()
    if direct or body.get('body_version', 'v2') != 'v3':
        r = A2.compute_arrays(A2.mesh_from_blender(body, rig), atlas=atlas_v3(), verbose=verbose)
        if post:
            me = body.data
            P = np.empty(len(me.vertices) * 3)
            N = np.empty(len(me.vertices) * 3)
            me.vertices.foreach_get('co', P)
            me.vertices.foreach_get('normal', N)
            post(r, P.reshape(-1, 3), N.reshape(-1, 3), rig)
        return r
    rb, rr = reference(body)
    try:
        m = A2.mesh_from_blender(rb, rr)
        r = A2.compute_arrays(m, atlas=atlas_v3(), verbose=verbose)
        if post:
            post(r, m.P, m.N, rr)
    finally:
        _remove([rb, rr])
    if verbose:
        print('[anatomy_v3] transfer compute', round(time.time() - t, 1), 's')
    return r
