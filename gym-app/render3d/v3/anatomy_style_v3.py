"""v3 anatomy shading style (Hevy-like): post-process the result of v2 anatomy.compute() so that

  * relief:   one continuous form with broad bellies, no steep groove walls (the v2 0.35*a1 wall term is
              dropped, dome = sin(pi/2 * d/dmax) ** DOME_EXP), smoothed SMOOTH_IT times, soft ceiling as in v2;
  * grooves:  per-boundary strength (gstr) from a small table: strong separations (linea alba, ab
              intersections, lower pec edge, delt notch, serratus, oblique ridge, lat edge, iliac line,
              knee) stay, medium ones (quad teardrop, triceps heads, forearm flexor/brachioradialis, calf)
              are halved and modulated, minor sub-bundles are removed. Medium/weak borders are broken by a
              low-frequency noise and fade out near triple junctions, so outlines never close;
  * striations: per-part fibre weight (torso fans and quads strong, forearms/calves/biceps faint).

Usage (inside Blender, after r = anatomy.compute(body, rig)):
    import anatomy_style_v3 as st
    st.restyle(r, anatomy.mesh_from_blender(body, rig), anatomy.ATLAS)
It updates r['disp'], r['gstr'], r['groove'], r['fibw'] in place and returns r.
"""
import math

import numpy as np

DOME_EXP = 1.3
SMOOTH_IT = 4
CEIL_KNEE, CEIL_ROOM = 0.007, 0.003

STRONG, MED, WEAK = 0.9, 0.6, 0.0
ARM_MED = 0.9
ARM_GROOVE_GAIN = 1.5     # arm/forearm borders (the arms are lit flatter than the torso)
ARM_PARTS = ('biceps_long', 'biceps_short', 'brachialis', 'triceps', 'brachioradialis', 'extensor_carpi', 'extensor_digitorum',
             'flexor', 'pronator', 'anconeus', 'abductor_pollicis', 'palmaris')

# per-part relief factors (name prefix -> factor, first match wins), applied by the integrator
PART_DISP_V3 = (('extensor_digitorum_longus', 0.9), ('biceps_femoris', 0.9),
                ('biceps', 0.85), ('brachialis', 0.8), ('triceps', 0.85), ('latissimus', 0.75), ('teres', 0.7),
                ('brachioradialis', 0.9), ('extensor', 0.85), ('flexor', 0.85), ('pronator', 0.8),
                ('anconeus', 0.6), ('palmaris', 0.6), ('abductor_pollicis', 0.6), ('infraspinatus', 0.8),
                ('gastrocnemius', 0.8), ('soleus', 0.7), ('tibialis', 0.7), ('peroneus', 0.6),
                ('sternocleidomastoid', 0.6), ('adductors', 0.7), ('gracilis', 0.6), ('sartorius', 0.6))

# striation weight per part (prefix -> fibw); parts not listed keep atlas fibw * FIBW_OTHER
FIBW_V3 = (('pectoralis', 1.0), ('deltoid', 1.0), ('serratus', 0.9), ('external_oblique', 0.85),
           ('rectus_femoris', 0.85), ('vastus', 0.85), ('trapezius', 0.6), ('latissimus', 0.6),
           ('biceps_femoris', 0.4), ('biceps', 0.3), ('brachialis', 0.3), ('triceps', 0.45),
           ('brachioradialis', 0.3), ('extensor', 0.3), ('flexor', 0.3), ('pronator', 0.3),
           ('gastrocnemius', 0.3), ('soleus', 0.2), ('tibialis', 0.3))
FIBW_OTHER = 0.6


def _pre(name, *prefixes):
    if name is None:
        return None in prefixes
    return any(p is not None and name.startswith(p) for p in prefixes)


def pair_strength(a, b):
    """Groove strength of the border between parts a and b (names, None = bare skin), symmetric."""
    if a == b:                                   # a part against its own mirror image
        if _pre(a, 'rectus_abdominis'):
            return 1.0                           # linea alba
        if _pre(a, 'pectoralis'):
            return 0.8                           # sternal midline
        return 0.3
    x, y = sorted([a or '', b or ''])
    A, B = (x or None), (y or None)

    def either(*p):
        return _pre(A, *p) or _pre(B, *p)

    def both(p, q):
        return (_pre(A, *p) and _pre(B, *q)) or (_pre(A, *q) and _pre(B, *p))
    # ---- removed (sub-bundles, neck, hands/feet/face)
    if both(('biceps_long',), ('biceps_short',)):
        return 0.0
    if both(('flexor', 'pronator', 'palmaris'), ('flexor', 'pronator', 'palmaris')):
        return 0.0
    if both(('extensor_carpi', 'extensor_digitorum', 'anconeus', 'abductor_pollicis'),
            ('extensor_carpi', 'extensor_digitorum', 'anconeus', 'abductor_pollicis')) and not either('extensor_digitorum_longus'):
        return 0.0
    if both(('soleus',), ('soleus',)):
        return 0.0
    if both(('adductors', 'gracilis'), ('adductors', 'gracilis')):
        return 0.0
    if either('sternocleidomastoid'):
        return 0.3
    if both(('trapezius',), ('trapezius',)):
        return 0.15
    if either('sartorius'):
        return 0.25
    if both(('rectus_abdominis',), ('rectus_abdominis',)):
        return 1.0                               # tendinous intersections
    # ---- strong
    if either('serratus'):
        return STRONG
    if either('patella'):
        return STRONG
    if both(('pectoralis_major_sternal',), ('rectus_abdominis', 'external_oblique', 'serratus', 'latissimus', None)):
        return 1.0                               # lower pec edge
    if both(('pectoralis_major_clavicular',), ('pectoralis_major_sternal',)):
        return 0.15
    if both(('deltoid',), ('biceps', 'triceps', 'brachialis')):
        return STRONG                            # delt notch
    if both(('deltoid',), ('pectoralis',)):
        return 0.8                               # delto-pectoral groove (highlight outline)
    if both(('deltoid',), ('deltoid',)):
        return 0.25
    if both(('deltoid',), ('trapezius',)):
        return 0.45
    if both(('external_oblique',), ('rectus_abdominis',)):
        return STRONG                            # linea semilunaris
    if both(('external_oblique',), ('latissimus', 'serratus')):
        return STRONG
    if either('latissimus') and not either('teres'):
        return 0.8                               # lat edge
    if both(('external_oblique', 'rectus_abdominis'), (None, 'tensor', 'gluteus', 'sartorius', 'rectus_femoris')):
        return STRONG                            # iliac / Adonis line
    # ---- medium
    if both(('vastus', 'rectus_femoris'), ('vastus', 'rectus_femoris')):
        return MED                               # teardrop
    if both(('triceps',), ('triceps',)):
        return ARM_MED
    if both(('brachioradialis',), ('flexor', 'pronator', 'palmaris', 'biceps', 'brachialis')):
        return ARM_MED
    if both(('flexor', 'pronator', 'palmaris'), ('extensor', 'anconeus', 'abductor_pollicis')):
        return 0.7                               # ulnar border between flexor and extensor masses
    if both(('brachioradialis',), ('extensor',)):
        return 0.25
    if both(('biceps', 'brachialis'), ('triceps', 'brachialis')) and not both(('brachialis',), ('brachialis',)):
        return 0.6
    if both(('tibialis',), ('gastrocnemius', 'soleus', 'peroneus', 'extensor_digitorum_longus')):
        return MED
    if both(('gastrocnemius',), ('gastrocnemius', 'soleus')):
        return MED
    if either('tibialis', 'peroneus', 'extensor_digitorum_longus', 'soleus', 'gastrocnemius'):
        return 0.35
    if either('flexor', 'pronator', 'extensor', 'anconeus', 'abductor_pollicis', 'palmaris'):
        return 0.3                               # forearm against anything else (wrist/elbow skin)
    if both(('vastus', 'rectus_femoris'), (None,)):
        return 0.4                               # knee / groin side
    if both(('adductors', 'gracilis'), ('vastus', 'rectus_femoris', None)):
        return 0.35
    if A is None or B is None:
        return 0.3
    return MED


def _lf_noise(P, scale=15.0, seed=11, n=6):
    """Low-frequency smooth noise in [0, 1] (sum of random plane waves, wavelength ~ 1/scale m)."""
    rng = np.random.default_rng(seed)
    v = np.zeros(len(P))
    for _ in range(n):
        d = rng.normal(size=3)
        d /= np.linalg.norm(d)
        k = 2 * math.pi * scale * rng.uniform(0.7, 1.3)
        v += np.sin(P @ d * k + rng.uniform(0, 2 * math.pi))
    v /= math.sqrt(n / 2)
    return np.clip(0.5 + 0.5 * np.tanh(v), 0, 1)


def _ss(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def restyle(r, m, atlas, head_z=None, noise_scale=15.0, fade_len=0.025, verbose=True):
    """Post-process anatomy.compute() results in place (see module docstring).
    m: anatomy mesh (mesh_from_blender) - provides P, smooth(); atlas: anatomy.ATLAS (same order as names);
    head_z: rest z above which every groove is removed (face / ears), optional."""
    names = r['names']
    M = len(names)
    S = r['s_all']
    n = S.shape[0]
    # top-3 tiles per vertex
    part = np.argpartition(-S, 2, axis=1)[:, :3]
    vals = np.take_along_axis(S, part, 1)
    o = np.argsort(-vals, axis=1)
    top = np.take_along_axis(part, o, 1)
    sv = np.take_along_axis(vals, o, 1)
    s1, s2, s3 = sv[:, 0].astype(np.float64), sv[:, 1].astype(np.float64), sv[:, 2].astype(np.float64)
    l1, l2, l3 = top[:, 0] % M, top[:, 1] % M, top[:, 2] % M
    label = r['label']
    d_tile = np.where(s1 > 0, np.minimum(s1, 0.5 * (s1 - s2)), -s1)

    # ---- relief: broad bellies, no groove wall
    disp = np.zeros(n)
    for i, p in enumerate(atlas):
        sel = np.nonzero(label == i)[0]
        if len(sel) == 0:
            continue
        d = d_tile[sel]
        a1, a2 = p['amp']
        dmax = max(np.percentile(d, 98), 0.004)
        dome = np.sin(0.5 * np.pi * np.minimum(d / dmax, 1)) ** DOME_EXP
        disp[sel] = (a1 + a2) * dome
    disp = m.smooth(disp, SMOOTH_IT, 0.5)
    disp = np.where(disp > CEIL_KNEE, CEIL_KNEE + CEIL_ROOM * np.tanh((disp - CEIL_KNEE) / CEIL_ROOM), disp)

    # ---- groove strength per boundary
    key = {}
    a_name = np.where(s1 > 0, l1, -1)            # vertex' own tile (-1 bare skin)
    b_name = np.where(s1 > 0, l2, l1)            # the neighbouring tile across the nearest border
    # a vertex whose second tile is far away borders bare skin
    b_name = np.where((s1 > 0) & (s2 < -0.004), -1, b_name)
    same_mirror = (s1 > 0) & (l1 == l2) & ((top[:, 0] >= M) != (top[:, 1] >= M))
    codes = (a_name.astype(np.int64) + 1) * 1000 + (b_name.astype(np.int64) + 1)
    codes = np.where(same_mirror, -(l1.astype(np.int64) + 1), codes)
    uc, inv = np.unique(codes, return_inverse=True)
    vals_ = np.zeros(len(uc))
    for j, c in enumerate(uc):
        c = int(c)
        if c < 0:      # border with its own mirror image (linea alba, sternum)
            nm = names[-c - 1]
            v = pair_strength(nm, nm)
        else:
            ai, bi = c // 1000 - 1, c % 1000 - 1
            v = pair_strength(names[ai] if ai >= 0 else None, names[bi] if bi >= 0 else None)
        key[c] = v
        vals_[j] = v
    g = vals_[inv.ravel()]
    # bare skin far from any muscle: none
    g *= (s1 > -0.012)
    # break medium / weak borders: low-frequency noise + fade near triple junctions (open outlines)
    nz = _lf_noise(m.P, noise_scale)
    weak = g < 0.75
    mod = np.where(weak, 0.3 + 0.7 * nz, 0.75 + 0.25 * nz)
    jf = _ss(0.002, fade_len, -s3)                # 0 at a junction of three tiles
    mod = mod * np.where(weak, 0.15 + 0.85 * jf, 1.0)
    g = g * mod
    arm = np.array([n.startswith(ARM_PARTS) for n in names] + [False])
    g = np.where(arm[np.where(s1 > -0.012, l1, M)], g * ARM_GROOVE_GAIN, g)
    if head_z is not None:
        g *= 1.0 - _ss(head_z - 0.01, head_z + 0.01, m.P[:, 2])
    g = m.smooth(g, 2, 0.5)
    r['gstr'] = g.astype(np.float32)
    r['groove'] = (g * (1 - _ss(0.0, 0.0032, d_tile))).astype(np.float32)
    r['disp'] = disp.astype(np.float32)

    # ---- striation weights
    fac = np.zeros(M)
    for i, nme in enumerate(names):
        f = None
        for pre, v in FIBW_V3:
            if nme.startswith(pre):
                f = v
                break
        fac[i] = f if f is not None else atlas[i]['fibw'] * FIBW_OTHER
    fw = np.where(label >= 0, fac[np.maximum(label, 0)], 0.0) * _ss(0.0012, 0.007, d_tile)
    r['fibw'] = fw.astype(np.float32)
    if verbose:
        tab = sorted(((v, k) for k, v in key.items()), reverse=True)
        print('[anatomy_style_v3] boundary classes', len(key), 'strong', sum(v >= 0.75 for v, _ in tab),
              'zero', sum(v == 0 for v, _ in tab), 'gstr mean %.3f' % float(g.mean()), flush=True)
    return r


def part_disp_scale(r, m, table=None):
    table = table or PART_DISP_V3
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
