"""Seated dumbbell overhead press: integrated v3 render (body_v3 + anatomy_v3 + anatomy_style_v3 + look_v3 + staging_v3).

Pipeline
  body_v3.build(extra=look.face_targets())                      (lean MakeHuman CC0 physique, axilla reweight)
  -> anatomy_v3.compute(body, rig, post=_post_ref)              (v3 atlas evaluated on the v2-shaped reference mesh;
       _post_ref runs anatomy_style_v3.restyle + shape_fields on the reference coordinates)
  -> relief = disp * part scale * DISP along rest normals, soft dome ceiling
  -> delt_bulge / pec_flat / axilla correctives, look_v3 head masks + limb darkening, shorts, body material
  -> staging_v3.build_stage (girdle calibration + stg_k2 shoulder corrective) + setup_camera
  -> look_v3.setup_render/setup_lights (EXPOSURE as light gain, tone curve) -> pose_press(k) -> render
  -> look_v3.composite_on_bg (BG 252, soften 0.6 px)

Run
  B=${BLENDER:-blender}
  $B -b -t 4 --python v3/render_press_v3.py -- --mode stills --res 1080x1350 --spp 128 --ss 2 --out out/v3/press
  $B -b -t 4 --python v3/render_press_v3.py -- --mode frames --res 540x675 --spp 32 --nf 24 --out out/v3/press_frames
Options as v2 (--ks, --cam, --params, --tag, --threads, --blend, --look, --disp, --exposure ...) plus
  --body JSON (body_v3.build kwargs), --pecflat JSON, --style 0|1, --soften PX, --bg R,G,B, --limb JSON,
  --stylep JSON (anatomy_style_v3 globals), --lookp JSON (look_v3 globals), --fallback (v2 modules).
stills writes OUT/TAG_kNNN.png (composited) + OUT/raw/TAG_kNNN_raw.png (RGBA);
frames writes OUT/fNNN.png (transparent RGBA) + OUT/comp/fNNN.png (composited).
"""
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
import argparse
import json
import math
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, ROOT)
sys.path.insert(0, os.path.join(ROOT, 'v2'))
sys.path.insert(0, HERE)
V2 = os.path.join(ROOT, 'v2')

import bpy
import numpy as np
from mathutils import Vector

import anatomy
import body_v2

FALLBACKS = []        # modules that failed to import and were replaced by their v2 counterpart
try:
    import anatomy_v3
    import body_v3
    BODY = 'v3'
except Exception as e:  # pragma: no cover
    FALLBACKS.append('body_v3/anatomy_v3 -> body_v2/anatomy (%s)' % e)
    anatomy_v3 = body_v3 = None
    BODY = 'v2'
try:
    import look_v3 as look
    LOOK = 'v3'
except Exception as e:  # pragma: no cover
    FALLBACKS.append('look_v3 -> v2 look (%s)' % e)
    import look
    LOOK = 'v2'
try:
    import anatomy_style_v3 as style
except Exception as e:  # pragma: no cover
    FALLBACKS.append('anatomy_style_v3 -> none (%s)' % e)
    style = None
try:
    import staging_v3 as staging
except Exception as e:  # pragma: no cover
    FALLBACKS.append('staging_v3 -> v2 staging (%s)' % e)
    import staging

# secondary tint: the same hue as the primary orange at ~75 % strength (a highlight, not peach skin)
SEC_TINT = (1.16, 0.40, 0.16)
ARGS = None
BG_ = None
# camera (staging_v3 defaults; kept explicit here so refit_camera uses the same values)
CAM_DEFAULTS = dict(yaw=42.0, lens=95.0, cam_h=1.0, pitch=5.0)
PARAM_DEFAULTS = dict()  # v3 staging: all pose defaults live in staging_v3.DEFAULTS
staging.DB_DIMS['handle_len'] = 0.115  # v3 hand breadth ~10.5 cm: the fist fills the gap
# v3 look (look agent it17); gw/shoulder/shoulder_k/core_k go to crisp_grooves
# PC it1 (Dec 2026, vs the user's Hevy screenshots): deeper grooves/cavities and striations (v3 read flat)
# PC it2: big-form dome shading (dome_*): detail ~ Hevy's (tone_stats grad p50 13.5 vs 13.8)
# PC it3: smoother dome (DOME_SMOOTH 16) with a stronger bump (no facet stairs on stretched triangles), lighter rims
LOOK_DEFAULTS = dict(dome_k=0.75, dome_gamma=2.0, dome_bump=6.0, dome_dist=0.012, groove_k=0.6, rim_w=0.72, rim_min=0.32, gw=0.0018, shoulder=0.020, shoulder_k=0.45, core_k=0.6,
                     ao_dist=0.03, ao_min=0.3, cav_min=0.25, stri_k=0.4, stri_spacing=0.0036, lit_stri=0.55, limb_rim_min=0.22,
                     limb_rim_w=1.0)
DISP_DEFAULT = 2.0   # restyled (broad-dome) relief: p90 ~5.8 mm, below the 6.2 mm the body agent approved with v2 fields at 1.4
# soft ceiling of the outward relief (world metres, after all scales): form from grooves + shading, not volume
DOME_KNEE, DOME_ROOM = 0.0045, 0.0025
# shorts: body agent's shorter mid-thigh hem + look agent's fold/crease/offset settings
SHORTS = dict(hem=0.48, flare=0.004, fold_amp=0.0015, fold_scale=1.9, hip_crease=0.15, thickness=0.0025,
              waist_front=0.024, snap_hem=True, offset=0.003)
# muscle 'dome' field for the look's big-form shading (PC it2): per-part weight (name prefix -> w, first match
# wins, others DOME_W_OTHER). Big superficial muscles read as rounded domes in Hevy; small / flat ones barely.
DOME_W = (('pectoralis', 1.0), ('deltoid', 1.0), ('latissimus', 0.9), ('rectus_abdominis', 0.8),
          ('external_oblique', 0.7), ('serratus', 0.6), ('trapezius', 0.7), ('biceps_femoris', 0.8),
          ('biceps', 1.0), ('triceps', 1.0), ('brachialis', 0.7), ('brachioradialis', 0.8),
          ('rectus_femoris', 1.0), ('vastus', 1.0), ('sartorius', 0.4), ('adductors', 0.7), ('gracilis', 0.5),
          ('gastrocnemius', 1.0), ('soleus', 0.6), ('tibialis', 0.6), ('gluteus', 0.8),
          ('sternocleidomastoid', 0.2), ('extensor', 0.4), ('flexor', 0.4))
DOME_W_OTHER = 0.5
DOME_DEPTH_PCT = 92     # tile depth percentile that counts as the dome top (per part)
DOME_SMOOTH = 16       # PC it3 (it2: 4 -> bump facet stairs on the bent thigh)
GSD_SMOOTH = 3          # Laplacian iterations on the groove sign fields (no staircase cracks)
PRIM_EMIT = (0.004, 0.0005, 0.0)
SEC_EMIT = (0.030, 0.008, 0.003)
PRIMARY = {'shoulders'}                  # anterior + lateral deltoid
SECONDARY = set()                        # hero: prime movers only; --secondary shoulders_rear,traps,serratus
# re-keyed parts (anatomy key -> highlight key used here)
REKEY = {'deltoid_posterior': 'shoulders_rear', 'serratus_anterior_1': 'serratus', 'serratus_anterior_2': 'serratus',
         'serratus_anterior_3': 'serratus', 'serratus_anterior_4': 'serratus'}
# corrective smooth (delta mush) after the Armature modifier: spheres around the shoulder and knee joints
CSMOOTH = dict(iterations=20, scale=1.0, shoulder_r=(0.12, 0.24), knee_r=(0.075, 0.13), elbow_r=(0.05, 0.10), k0=0.70)


# ------------------------------------------------------------------------------------------------ helpers
def _log(*a):
    print('[render_press]', *a, flush=True)


def _rest(body):
    me = body.data
    n = len(me.vertices)
    P = np.empty(n * 3)
    N = np.empty(n * 3)
    me.vertices.foreach_get('co', P)
    me.vertices.foreach_get('normal', N)
    return P.reshape(-1, 3), N.reshape(-1, 3)


def _fade_along(P, a, b, t0, t1, floor, rmax):
    """1 -> floor along the segment a->b between parameters t0 and t1 (only within rmax of the axis)."""
    a, b = np.asarray(a), np.asarray(b)
    ax = b - a
    L2 = ax @ ax
    t = (P - a) @ ax / L2
    r = np.linalg.norm(P - a - np.outer(t, ax), axis=1)
    x = np.clip((t - t0) / (t1 - t0), 0, 1)
    f = 1 - (1 - floor) * x * x * (3 - 2 * x)
    return np.where((r < rmax) & (t > -0.15) & (t < 1.25), f, 1.0)


def shape_fields(r, P, N, rig):
    """Post-process the anatomy fields: navel pit in the relief; groove strength fading into the
    tendons toward the wrists (forearm bundles) and ankles (shin/calf, open into the Achilles)."""
    B = rig.data.bones
    # navel: small pit on the midline at the level just below the third tendinous intersection
    front = N[:, 1] < -0.5
    # (no raised rim: it read as a protruding knob) a deeper, wider pit whose floor sits ~2 mm below the
    # centre, so the upper lip overhangs and shades it, the lower lip is a soft slope
    d = np.hypot(P[:, 0] * 1.15, (P[:, 2] - 0.256) * 0.85)
    pit = front * np.exp(-(d / 0.009) ** 2)
    pit_low = front * np.exp(-(np.hypot(P[:, 0] * 1.4, P[:, 2] - 0.254) / 0.0055) ** 2)
    r['disp'] = r['disp'] - 0.0055 * pit - 0.0025 * pit_low
    g = r['gstr'].astype(np.float64)
    for s in ('L', 'R'):
        g *= _fade_along(P, B[f'lowerarm01.{s}'].head_local, B[f'wrist.{s}'].head_local, 0.45, 0.80, 0.2, 0.07)
        g *= _fade_along(P, B[f'lowerleg01.{s}'].head_local, B[f'foot.{s}'].head_local, 0.55, 0.85, 0.25, 0.09)
    r['gstr'] = g.astype(np.float32)


# per-part relief scale (name prefix -> factor, first match wins). Merged table: the body agent's values for
# arms / lats / pecs (lean natural physique) + anatomy_style_v3.PART_DISP_V3 for the parts the body table
# leaves at 1 (calves, shins, neck, adductors ...). Lats raised 0.35 -> 0.45 (the side wall under the arm
# read as a plain grey plane).
PART_DISP = (('extensor_digitorum_longus', 0.9), ('biceps_femoris', 0.9),
             ('biceps', 0.55), ('brachialis', 0.55), ('triceps', 0.55), ('latissimus', 0.45), ('teres', 0.35),
             ('pectoralis', 0.6),
             ('brachioradialis', 0.8), ('extensor', 0.8), ('flexor', 0.8), ('pronator', 0.8), ('anconeus', 0.6),
             ('palmaris', 0.6), ('abductor_pollicis', 0.6), ('infraspinatus', 0.8),
             ('gastrocnemius', 0.8), ('soleus', 0.7), ('tibialis', 0.7), ('peroneus', 0.6),
             ('sternocleidomastoid', 0.6), ('adductors', 0.7), ('gracilis', 0.6), ('sartorius', 0.6))


def dome_field(r, m):
    """0..1 per vertex: 0 on a muscle's outline -> 1 at its thickest part (rounded sine profile), blended
    toward 1 by the part's DOME_W weight, 1 on bare skin (label -1). The look shades it as a broad bump plus
    a soft darkening toward each outline (Hevy's 'every muscle is a sphere' shading)."""
    S = r['s_all']
    n = S.shape[0]
    top = np.argmax(S, axis=1)
    s1 = S[np.arange(n), top]
    S2 = np.array(S, copy=True)
    S2[np.arange(n), top] = -1
    s2 = S2.max(axis=1)
    del S2
    d = np.where(s1 > 0, np.minimum(s1, 0.5 * (s1 - s2)), 0.0)
    lab = r['label']
    names = r['names']
    dome = np.ones(n)
    for i, nme in enumerate(names):
        sel = np.where(lab == i)[0]
        if len(sel) < 8:
            continue
        w = next((f for pre, f in DOME_W if nme.startswith(pre)), DOME_W_OTHER)
        dmax = max(np.percentile(d[sel], DOME_DEPTH_PCT), 0.003)
        prof = np.sin(0.5 * np.pi * np.clip(d[sel] / dmax, 0, 1)) ** 0.8
        dome[sel] = 1.0 - w * (1.0 - prof)
    return np.clip(m.smooth(dome, DOME_SMOOTH, 0.5), 0, 1).astype(np.float32)


def part_disp_scale(r, m, table=None):
    """Per-vertex relief factor from PART_DISP (smoothed so tile borders do not step)."""
    table = table or PART_DISP
    names = r['names']
    lab = r['label']
    fac = np.ones(len(names) + 1)
    for i, nme in enumerate(names):
        for pre, f in table:
            if nme.startswith(pre):
                fac[i] = f
                break
    f = fac[np.where(lab >= 0, lab, len(names))]
    return m.smooth(f.astype(np.float64), 6, 0.5)


def _post_ref(m_topo, use_style):
    """anatomy_v3 post hook: runs on the v2-shaped reference rest mesh (the atlas' own coordinates).
    restyle (Hevy-like domes / per-boundary grooves / striation weights), then shape_fields (navel pit in
    absolute z, groove fade into the wrist / ankle tendons; it must come after restyle, which rewrites
    disp and gstr). m_topo supplies the topology for smoothing (identical vertex indices)."""
    import copy

    def post(r, P, N, rr):
        r['disp_v2'] = np.array(r['disp'], copy=True)
        if use_style and style is not None:
            mm = copy.copy(m_topo)
            mm.P, mm.N = np.asarray(P, float), np.asarray(N, float)
            style.restyle(r, mm, anatomy_v3.atlas_v3(), head_z=rr.data.bones['head'].head_local.z - 0.035)
        shape_fields(r, P, N, rr)
    return post


def muscle_attributes(body, rig, disp_scale=1.0, primary=PRIMARY, secondary=SECONDARY):
    """anatomy fields on the rest mesh, write every per-vertex field the look material reads,
    apply the relief along the rest normals. Returns (anatomy result, number of gsd bits)."""
    t = time.time()
    use_style = bool(ARGS is None or ARGS.style) and style is not None
    m0 = anatomy.mesh_from_blender(body, rig)
    if BODY == 'v3':
        r = anatomy_v3.compute(body, rig, post=_post_ref(m0, use_style))
    else:
        r = anatomy.compute(body, rig)
        r['disp_v2'] = np.array(r['disp'], copy=True)
        if use_style:
            style.restyle(r, m0, anatomy.ATLAS, head_z=rig.data.bones['head'].head_local.z - 0.035)
        P_, N_ = _rest(body)
        shape_fields(r, P_, N_, rig)
    _log('anatomy', round(time.time() - t, 1), 's', 'style' if use_style else 'v2 fields')
    # posterior deltoid is a synergist in the overhead press -> secondary, not primary
    key_of = dict(r['key_of'])
    key_of.update({k: v for k, v in REKEY.items() if k in key_of})
    hp, hs = anatomy.highlight(dict(r, key_of=key_of), primary, secondary)
    P, N = _rest(body)
    pds = part_disp_scale(r, m0)

    def clamp(dd):
        if DOME_KNEE:
            dd = np.where(dd > DOME_KNEE, DOME_KNEE + DOME_ROOM * np.tanh((dd - DOME_KNEE) / DOME_ROOM), dd)
        return dd
    dd = clamp(r['disp'] * pds * disp_scale)
    ref = clamp(r['disp_v2'] * pds * 1.4)
    _log('relief max %.4f p99 %.4f p90 %.4f min %.4f | v2-field relief at DISP 1.4: max %.4f p99 %.4f p90 %.4f'
         % (dd.max(), np.percentile(dd, 99), np.percentile(dd, 90), dd.min(), ref.max(),
            np.percentile(ref, 99), np.percentile(ref, 90)))
    co = P + N * dd[:, None]
    r['dd'] = dd
    body.data.vertices.foreach_set('co', co.ravel())
    body.data.update()
    for k in ('groove', 'fib', 'fibw', 'gstr'):
        look.write_attr(body, k, r[k])
    nb = r['gsd'].shape[1]
    # light smoothing of the sign fields: zero crossings do not stair-step on stretched triangles
    m = m0
    for b in range(nb):
        f = m.smooth(r['gsd'][:, b].astype(np.float64), GSD_SMOOTH, 0.5).astype(np.float32)
        look.write_attr(body, f'gsd{b}', f)
    look.write_attr(body, 'hp', hp)
    look.write_attr(body, 'dome', dome_field(r, m0))
    look.write_attr(body, 'hs', hs)
    names = r['names']
    S = r['s_all']
    M = len(names)
    cols = [i for i, nme in enumerate(names) if nme.startswith('deltoid')]
    pcols = [i for i, nme in enumerate(names) if nme.startswith('pectoralis')]
    r['pec_in'] = np.max(np.concatenate([S[:, pcols], S[:, [c + M for c in pcols]]], 1), axis=1)
    r['delt_in'] = np.max(np.concatenate([S[:, cols], S[:, [c + M for c in cols]]], 1), axis=1)
    return r, nb


def add_delt_bulge(body, r, amp=0.010, width=0.022):
    """Pose-corrective shape key 'delt_bulge': the deltoid bellies pushed out along the rest normals
    (0 at the muscle outline, full `amp` from `width` inside), driven by k in render_k. Overhead, linear
    skinning stretches the deltoid into a flat sail between arm and clavicle; the bulge rounds it."""
    if amp <= 0:
        return None
    P, N = _rest(body)
    d = np.clip(r['delt_in'] / width, 0, 1)
    w = d * d * (3 - 2 * d)
    if body.data.shape_keys is None:
        body.shape_key_add(name='Basis', from_mix=False)
    sk = body.shape_key_add(name='delt_bulge', from_mix=False)
    sk.data.foreach_set('co', (P + N * (w * amp)[:, None]).ravel())
    sk.value = 0.0
    _log('delt bulge on', int((w > 0.01).sum()), 'verts')
    return sk


PEC_FLAT = dict(keep=1.0, extra=0.0, width=0.025)  # PC it1: off (Hevy keeps full pec domes at lockout)


def add_pec_flat(body, r, cfg=None):
    """Pose-corrective shape key 'pec_flat' (driven by k^2): at lockout the pectorals are stretched flat.
    Removes (1 - keep) of the pec relief plus `extra` metres of dome (0 at the outline, full `width` inside)."""
    c = dict(PEC_FLAT, **(cfg or {}))
    P, N = _rest(body)
    d = np.clip(r['pec_in'] / c['width'], 0, 1)
    w = d * d * (3 - 2 * d)
    off = w * ((1 - c['keep']) * np.maximum(r['dd'], 0) + c['extra'])
    if body.data.shape_keys is None:
        body.shape_key_add(name='Basis', from_mix=False)
    sk = body.shape_key_add(name='pec_flat', from_mix=False)
    sk.data.foreach_set('co', (P - N * off[:, None]).ravel())
    sk.value = 0.0
    _log('pec flat on', int((w > 0.01).sum()), 'verts, max', round(float(off.max()), 4))
    return sk


AXILLA = dict(amp=0.016, r=0.050, center=(0.0, 0.0, 0.0))  # centre offset (x unused, y back, z up) from the auto axilla point


def add_axilla_hollow(body, rig, cfg=None):
    """Pose-corrective shape key 'axilla' (driven by k in render_k): overhead, linear skinning fills the
    armpit with a smooth balloon between pec, lat and arm; this pushes the skin of the axilla inward along
    the rest normals (soft ellipsoid around a point below/behind the gleno-humeral joint), so a hollow
    appears between the anterior (pec) and posterior (lat) axillary folds."""
    c = dict(AXILLA, **(cfg or {}))
    if c['amp'] <= 0:
        return None
    P, N = _rest(body)
    w = np.zeros(len(P))
    # axilla centre = centroid of the skin shared between the arm and the trunk below the joint
    gi = {g.name: g.index for g in body.vertex_groups}
    for s, sx in (('L', 1.0), ('R', -1.0)):
        h = np.array(rig.data.bones[f'upperarm01.{s}'].head_local)
        ids = {gi[f'upperarm01.{s}'], gi[f'upperarm02.{s}']}
        near = np.nonzero((np.linalg.norm(P - h, axis=1) < 0.14) & (P[:, 2] < h[2] - 0.03) & (P[:, 0] * sx < h[0] * sx))[0]
        wa = np.array([sum(g.weight for g in body.data.vertices[int(i)].groups if g.group in ids) for i in near])
        sel = near[(wa > 0.2) & (wa < 0.8)]
        if len(sel) == 0:
            continue
        ctr = P[sel].mean(axis=0) + np.array([0.0, c['center'][1], c['center'][2]])
        _log('axilla centre', s, np.round(ctr, 3), 'joint', np.round(h, 3))
        d = (P - ctr) / np.array([1.0, 1.4, 0.8])
        t = np.clip(np.linalg.norm(d, axis=1) / c['r'], 0, 1)
        w = np.maximum(w, (1 - t * t) ** 2)
    if body.data.shape_keys is None:
        body.shape_key_add(name='Basis', from_mix=False)
    sk = body.shape_key_add(name='axilla', from_mix=False)
    sk.data.foreach_set('co', (P - N * (w * c['amp'])[:, None]).ravel())
    sk.value = 0.0
    _log('axilla hollow on', int((w > 0.01).sum()), 'verts')
    return sk


def add_corrective_smooth(body, rig, cfg=None):
    """Delta-mush style Corrective Smooth after the Armature modifier, limited to a soft vertex group
    around the gleno-humeral joints (deltoid, upper triceps, axilla) and the knees (popliteal crease).
    Rest source ORCO = the relief-displaced rest mesh, so the muscle relief is preserved.
    Returns the modifier (its factor is driven by k in render_k)."""
    c = dict(CSMOOTH, **(cfg or {}))
    P, _ = _rest(body)
    w = np.zeros(len(P))

    def sphere(center, r0, r1):
        d = np.linalg.norm(P - np.asarray(center), axis=1)
        t = np.clip((d - r0) / (r1 - r0), 0, 1)
        return 1 - t * t * (3 - 2 * t)
    for s in ('L', 'R'):
        gh = rig.data.bones[f'upperarm01.{s}'].head_local
        w = np.maximum(w, sphere(gh, *c['shoulder_r']))
        kn = rig.data.bones[f'lowerleg01.{s}'].head_local
        w = np.maximum(w, sphere(kn, *c['knee_r']))
        if c.get('elbow_r'):
            el = rig.data.bones[f'lowerarm01.{s}'].head_local
            w = np.maximum(w, sphere(el, *c['elbow_r']))
    # keep the head/face out of it
    hz = rig.data.bones['head'].head_local.z
    w *= np.clip((hz - 0.02 - P[:, 2]) / 0.04, 0, 1)
    vg = body.vertex_groups.get('cs_mask') or body.vertex_groups.new(name='cs_mask')
    nz = np.nonzero(w > 1e-3)[0]
    for i in nz:
        vg.add([int(i)], float(w[i]), 'REPLACE')
    mod = body.modifiers.new('CorrSmooth', 'CORRECTIVE_SMOOTH')
    mod.rest_source = 'ORCO'
    mod.iterations = int(c['iterations'])
    mod.scale = float(c['scale'])
    mod.smooth_type = 'LENGTH_WEIGHTED'
    mod.vertex_group = 'cs_mask'
    mod.use_only_smooth = False
    mod.use_pin_boundary = False
    body['cs_k0'] = float(c['k0'])
    _log('corrective smooth on', len(nz), 'verts')
    return mod


def crisp_grooves(mat, nbits, gw=0.0026, shoulder=0.010, shoulder_k=0.28, core_k=1.0):
    """Replace the per-vertex 'groove' input of the look material by a sub-vertex groove built from the
    anatomy colour-bit distance fields: narrow sharp core (gw) plus a soft wide shoulder that blends into
    the muscle dome. groove = gstr * max_b(core_b + shoulder_k * wide_b), clipped to 1."""
    nt = mat.node_tree
    src = nt.nodes.get('attr_groove')
    if src is None or nbits == 0:
        return
    g = look._G(nt)

    def smooth01(x, w):  # 1 - smoothstep(0, w, x)
        t = g.math('MINIMUM', g.math('DIVIDE', x, w), 1.0)
        return g.math('SUBTRACT', 1.0, g.math('MULTIPLY', g.math('MULTIPLY', t, t),
                                               g.math('SUBTRACT', 3.0, g.math('MULTIPLY', t, 2.0))))
    best = None
    for b in range(nbits):
        a = g.math('ABSOLUTE', g.attr(f'gsd{b}'))
        v = g.math('ADD', g.math('MULTIPLY', smooth01(a, gw), core_k), g.math('MULTIPLY', smooth01(a, shoulder), shoulder_k))
        best = v if best is None else g.math('MAXIMUM', best, v)
    grv = g.math('MINIMUM', g.math('MULTIPLY', best, g.attr('gstr')), 1.0)
    for lk in list(nt.links):
        if lk.from_node == src:
            to = lk.to_socket
            nt.links.remove(lk)
            nt.links.new(grv, to)


def tune_props():
    """Prop materials: the reference's glossy black plates/pad and light-grey painted frame."""
    def p(name, **kw):
        m = bpy.data.materials.get(name)
        if not m:
            return
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        for k, v in kw.items():
            b.inputs[k].default_value = v
    # v3: light-grey matte painted frame (look agent), matte deep-black pad / plates (look + staging agents agree)
    p('Bench_Steel', **{'Base Color': (*staging.BENCH_STEEL, 1), 'Roughness': 0.60})
    p('Bench_Pad', **{'Base Color': (0.015, 0.015, 0.016, 1), 'Roughness': 0.50})
    p('DB_Plate', **{'Base Color': (0.010, 0.010, 0.011, 1), 'Roughness': 0.45, 'Specular IOR Level': 0.3})


def build_scene(args, W, H):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    t0 = time.time()
    if BODY == 'v3':
        body, rig = body_v3.build(extra=look.face_targets(), **json.loads(args.body))
    else:
        body, rig = body_v2.build(extra=look.face_targets())
    _log('body', len(body.data.vertices), 'verts', round(time.time() - t0, 1), 's')
    if args.pre:
        # look experiments that change the rest shape (e.g. limb proportions) must run before any
        # rest-space attribute, the shorts and the IK staging read it
        import runpy
        runpy.run_path(args.pre)['pre'](bpy.context.scene, body, rig, args)
    sec = set(filter(None, args.secondary.split(','))) if args.secondary is not None else SECONDARY
    r, nb = muscle_attributes(body, rig, args.disp, PRIMARY, sec)
    add_delt_bulge(body, r, args.bulge)
    add_axilla_hollow(body, rig, json.loads(args.axilla))
    add_pec_flat(body, r, json.loads(args.pecflat))
    hm = look.head_masks(body, rig)
    if hasattr(look, 'limb_darkening'):
        hm['tdark'] = look.limb_darkening(body, json.loads(args.limb) if args.limb else None)
        hm['limb'] = look.limb_mask(body)
    for k, v in hm.items():
        look.write_attr(body, k, v)
    if not args.no_shorts:
        so, smask = look.make_shorts(body, rig, **SHORTS)
        look.write_attr(body, 'shorts', smask)
    lk = dict(LOOK_DEFAULTS, **json.loads(args.look))
    look.SEC_TINT = tuple(lk.pop('sec_tint', SEC_TINT))
    look.SEC_EMIT = tuple(lk.pop('sec_emit', SEC_EMIT))
    look.PRIM_EMIT = tuple(lk.pop('prim_emit', PRIM_EMIT))
    gk = {k: lk.pop(k) for k in ('gw', 'shoulder', 'shoulder_k', 'core_k') if k in lk}
    mat = look.body_material(body=body, **lk)
    crisp_grooves(mat, nb, **gk)
    params = dict(PARAM_DEFAULTS, **json.loads(args.params))
    t = time.time()
    stage = staging.build_stage(body, rig, params, **json.loads(args.stage))
    if args.csmooth != 'off':
        add_corrective_smooth(body, rig, json.loads(args.csmooth or '{}'))
    _log('stage', round(time.time() - t, 1), 's pad_top', round(stage['pad_top'], 4))
    cam = staging.setup_camera(W, H, stage, **dict(CAM_DEFAULTS, **json.loads(args.cam)))
    _log('camera fill %.3f width %.3f dist %.2f' % (cam['fill'], cam['width_fill'], cam['distance']))
    tune_props()
    # look_v3: exposure is applied as light gain (the view curve runs before the view exposure); set it
    # before setup_lights and keep the view exposure at 0
    look.EXPOSURE = args.exposure
    sc = look.setup_render(W, H, args.spp, threads=args.threads)
    sc.view_settings.exposure = 0.0 if getattr(look, 'TONE_CURVE', None) else args.exposure
    pts = np.asarray(stage['subject_points'])
    pts = pts[np.isfinite(pts).all(axis=1)]
    center = Vector(((pts.min(axis=0) + pts.max(axis=0)) / 2).tolist())
    look.setup_lights(center, cam)
    sc.camera = cam
    _log('scene built', round(time.time() - t0, 1), 's')
    return body, rig, stage, cam


def refit_camera(body, stage, cam, W, H, k):
    """Stills: re-solve distance + lens shift for the pose at k alone (body + dumbbells + bench), keeping
    the camera direction, so a standalone start-position still fills the frame like the lockout one."""
    pts = [staging.evaluated_points(body, step=7)]
    for s in ('L', 'R'):
        pts.append(staging.evaluated_points(stage['dumbbells'][s], step=3))
    pts.append(staging.evaluated_points(stage['bench'], step=1))
    tmp = staging.setup_camera(W, H, dict(subject_points=np.concatenate(pts)),
                               **dict(CAM_DEFAULTS, **json.loads(ARGS.cam)), name='FitCam')
    cam.matrix_world = tmp.matrix_world.copy()
    cam.data.shift_x, cam.data.shift_y = tmp.data.shift_x, tmp.data.shift_y
    _log('refit k=%.2f fill %.3f' % (k, tmp['fill']))
    cd = tmp.data
    bpy.data.objects.remove(tmp)
    bpy.data.cameras.remove(cd)
    bpy.context.scene.camera = cam
    bpy.context.view_layer.update()


def render_k(body, rig, stage, k, raw, fit=None):
    staging.pose_press(body, rig, k, stage['params'])
    if body.data.shape_keys and 'delt_bulge' in body.data.shape_keys.key_blocks:
        body.data.shape_keys.key_blocks['delt_bulge'].value = k
    if body.data.shape_keys and 'axilla' in body.data.shape_keys.key_blocks:
        body.data.shape_keys.key_blocks['axilla'].value = k * k
    if body.data.shape_keys and 'pec_flat' in body.data.shape_keys.key_blocks:
        body.data.shape_keys.key_blocks['pec_flat'].value = k * k
    cs = body.modifiers.get('CorrSmooth')
    if cs is not None:
        k0 = body.get('cs_k0', 0.55)
        cs.factor = k0 + (1 - k0) * k
    bpy.context.view_layer.update()
    if fit is not None:
        refit_camera(body, stage, *fit, k)
    try:
        _log('contacts', json.dumps({a: (round(b, 4) if isinstance(b, float) else b)
                                     for a, b in staging.check_contacts(body, rig, stage).items()}))
    except Exception as e:  # diagnostics only
        _log('check_contacts failed', e)
    os.makedirs(os.path.dirname(raw), exist_ok=True)
    bpy.context.scene.render.filepath = raw
    t = time.time()
    bpy.ops.render.render(write_still=True)
    _log('rendered k=%.3f' % k, round(time.time() - t, 1), 's ->', raw)


def contact_shadows(body, stage, W, H, depth=0.07):
    """Faint contact shadows (pixel ellipses) under the soles and the bench floor feet at the current pose."""
    sc = bpy.context.scene
    cam = sc.camera
    out = []

    def add(pts, dep, ry_frac=0.22, pad=6.0):
        u, v = staging._project(cam, np.asarray(pts, float), sc)
        x, y = u * W, (1 - v) * H
        rx = (x.max() - x.min()) / 2 + pad
        out.append((float(x.mean()), float(y.max()), float(rx), float(max(rx * ry_frac, 3.0)), dep))
    V = staging.evaluated_points(body, deform_only=True)
    M = staging._masks(body)
    for s in ('L', 'R'):
        F = V[M['foot_' + s]]
        low = F[F[:, 2] < F[:, 2].min() + 0.012]
        if len(low):
            low = low.copy()
            low[:, 2] = 0.0
            add(low, depth)
    b = stage['bench']
    hw, hl = b['pad_half']
    inset = stage['bench_inset']
    mw = np.array(b.matrix_world)
    for sy in (-1, 1):
        for sx in (-1, 1):
            p = np.array([sx * 0.18, sy * (hl - inset), 0.0, 1.0])
            q = (mw @ p)[:3]
            seg = np.array([q + np.array([dx, dy, 0]) for dx in (-0.035, 0.035) for dy in (-0.025, 0.025)])
            add(seg, depth * 0.9, ry_frac=0.35, pad=4.0)
    return out


def verify(png, has_secondary=False):
    """Tone / highlight metrics on a composited still (logged; asserts are reported, not raised)."""
    try:
        from PIL import Image
    except ImportError:
        import subprocess
        code = ('import sys; sys.path.insert(0, %r); import render_press_verify as v; v.run(%r, %r)'
                % (V2, png, has_secondary))
        subprocess.run([_r3d_paths.system_python(), '-I', '-c', code])
        return
    sys.path.insert(0, V2)
    import render_press_verify as v
    v.run(png, has_secondary)


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument('--device', default='auto', choices=('auto', 'cpu', 'gpu'), help='Cycles device, read by core/device.py')
    ap.add_argument('--mode', default='stills', choices=('stills', 'frames'))
    ap.add_argument('--res', default='1260x2000')
    ap.add_argument('--spp', type=int, default=128)
    ap.add_argument('--nf', type=int, default=24)
    ap.add_argument('--ks', default='0,1')
    ap.add_argument('--out', default=os.path.join(ROOT, 'out', 'v3', 'press'))
    ap.add_argument('--ss', type=int, default=1)
    ap.add_argument('--threads', type=int, default=0)
    ap.add_argument('--cam', default='{}')
    ap.add_argument('--params', default='{}')
    ap.add_argument('--disp', type=float, default=DISP_DEFAULT)
    ap.add_argument('--tag', default='press')
    ap.add_argument('--secondary', default=None, help='comma list of secondary highlight keys ("" = none)')
    ap.add_argument('--stage', default='{}', help='build_stage kwargs, e.g. {"bench_front":0.6}')
    ap.add_argument('--exposure', type=float, default=0.55)  # PC it2 (with the dome shading; it1 0.2, v3 0.6)
    ap.add_argument('--style', type=int, default=1, help='1 = anatomy_style_v3 restyle, 0 = raw atlas fields')
    ap.add_argument('--soften', type=float, default=None, help='composite soften sigma (delivery px)')
    ap.add_argument('--bg', default='', help='background R,G,B (default look_v3.BG)')
    ap.add_argument('--limb', default='', help='JSON overrides of look_v3.LIMB_DARK')
    ap.add_argument('--stylep', default='{}', help='JSON overrides of anatomy_style_v3 globals')
    ap.add_argument('--lookp', default='{}', help='JSON overrides of look_v3 globals')
    ap.add_argument('--stagep', default='{}', help='JSON overrides of staging_v3 globals (BENCH_STEEL ...)')
    ap.add_argument('--rpp', default='{}', help='JSON overrides of this module\'s globals (DOME_SMOOTH, DOME_W ...)')
    ap.add_argument('--bulge', type=float, default=0.016, help='deltoid corrective bulge at k=1 (m)')
    ap.add_argument('--axilla', default='{}', help='JSON overrides of AXILLA ({"amp":0} = off)')
    ap.add_argument('--csmooth', default='', help='"off" or JSON overrides of CSMOOTH')
    ap.add_argument('--blend', action='store_true')
    ap.add_argument('--body', default='{}', help='body_v3.build kwargs (JSON), e.g. {"targets":{...}}')
    ap.add_argument('--pecflat', default='{}', help='JSON overrides of PEC_FLAT')
    ap.add_argument('--bodyver', default=globals()['BODY'], help='v3 | v2 (A/B)')
    ap.add_argument('--look', default='{}', help='body_material kwargs + gw/shoulder/shoulder_k/sec_tint')
    ap.add_argument('--border', default='', help='x0,y0,x1,y1 render-border fractions (iteration crops)')
    ap.add_argument('--shared-cam', action='store_true', help='stills: keep the motion camera (no per-still fit)')
    ap.add_argument('--pre', default='', help='python file with pre(scene, body, rig, args), run right after the body '
                    'is built, before muscle attributes, shorts and staging (rest-shape experiments)')
    ap.add_argument('--no-shorts', action='store_true', help='skip make_shorts (a --post hook builds its own garment)')
    ap.add_argument('--post', default='', help='python file with post(scene, body, rig, stage, cam, W, H, args), '
                    'run once after the scene is built (look experiments, e.g. an external preset)')
    args = ap.parse_args(argv)
    global ARGS, BODY, BG_
    ARGS = args
    BODY = args.bodyver if body_v3 is not None else 'v2'
    for k, v in json.loads(args.stylep).items():
        setattr(style, k, tuple(map(tuple, v)) if k.startswith('PART_DISP') or k.startswith('FIBW') else v)
    for k, v in json.loads(args.rpp).items():
        globals()[k] = tuple(map(tuple, v)) if k == 'DOME_W' else v
    for k, v in json.loads(args.lookp).items():
        setattr(look, k, tuple(v) if isinstance(v, list) else v)
    for k, v in json.loads(args.stagep).items():
        setattr(staging, k, tuple(v) if isinstance(v, list) else v)
    BG_ = tuple(int(v) for v in args.bg.split(',')) if args.bg else look.BG
    for f in FALLBACKS:
        _log('FALLBACK', f)
    _log('modules: body', BODY, 'look', LOOK, 'style', style is not None, 'staging', staging.__name__)
    W, H = (int(x) for x in args.res.lower().split('x'))
    out = os.path.abspath(args.out)
    os.makedirs(out, exist_ok=True)
    body, rig, stage, cam = build_scene(args, W * args.ss, H * args.ss)
    if args.post:
        import runpy
        runpy.run_path(args.post)['post'](bpy.context.scene, body, rig, stage, cam, W * args.ss, H * args.ss, args)
    if args.border:
        x0, y0, x1, y1 = (float(v) for v in args.border.split(','))
        sc = bpy.context.scene
        sc.render.use_border = True
        sc.render.use_crop_to_border = True
        sc.render.border_min_x, sc.render.border_max_x = x0, x1
        sc.render.border_min_y, sc.render.border_max_y = 1 - y1, 1 - y0
    if args.blend:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, args.tag + '.blend'))
    if args.mode == 'stills':
        for k in (float(x) for x in args.ks.split(',')):
            name = '%s_k%03d' % (args.tag, int(round(k * 100)))
            raw = os.path.join(out, 'raw', name + '_raw.png')
            render_k(body, rig, stage, k, raw, fit=None if args.shared_cam else (cam, W * args.ss, H * args.ss))
            sh = [] if args.border else contact_shadows(body, stage, W * args.ss, H * args.ss)
            look.composite_on_bg(raw, os.path.join(out, name + '.png'), bg=BG_, downscale=args.ss, shadows=sh, soften=args.soften)
            verify(os.path.join(out, name + '.png'),
                   bool(set(filter(None, args.secondary.split(','))) if args.secondary is not None else SECONDARY))
    else:
        nf = max(args.nf, 2)
        for i in range(nf):
            k = i / (nf - 1)
            raw = os.path.join(out, 'f%03d.png' % i)
            render_k(body, rig, stage, k, raw)
            sh = contact_shadows(body, stage, W * args.ss, H * args.ss)
            look.composite_on_bg(raw, os.path.join(out, 'comp', 'f%03d.png' % i), bg=BG_, downscale=args.ss, shadows=sh, soften=args.soften)
    _log('done')


if __name__ == '__main__':
    main()
