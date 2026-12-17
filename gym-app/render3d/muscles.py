"""Procedural muscle map on the MakeHuman base body.

Each muscle is a (super)ellipse in a local 2D chart (limb cylinder or torso plane).
The same field drives (a) a small outward bulge so separate muscle bellies read as
sculpted anatomy, and (b) the highlight colour mask.
All coordinates are rest-pose mesh coordinates in metres (z up, front = -y).
Right-side vertices are mirrored onto the left (x -> |x|), so one spec covers both sides.
"""
import math

import numpy as np


def ss(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


GROUPS = {
    'arm': ['shoulder01', 'upperarm01', 'upperarm02'],
    'upperarm': ['upperarm01', 'upperarm02'],
    'forearm': ['lowerarm01', 'lowerarm02'],
    'hand': ['wrist'],
    'thigh': ['upperleg01', 'upperleg02'],
    'shin': ['lowerleg01', 'lowerleg02'],
    'foot': ['foot'],
    'torso': ['spine01', 'spine02', 'spine03', 'spine04', 'spine05', 'breast', 'pelvis', 'root', 'clavicle'],
    'neck': ['neck01', 'neck02', 'neck03', 'head'],
}

# limb charts: (joint a, joint b, front direction)
CHARTS = {
    'arm': ('upperarm01.L', 'lowerarm01.L', (0, -1, 0)),
    'forearm': ('lowerarm01.L', 'wrist.L', (0, -1, 0)),
    'thigh': ('upperleg02.L', 'lowerleg01.L', (0, -1, 0)),
    'shin': ('lowerleg01.L', 'foot.L', (0, -1, 0)),
}

# name, group (highlight key), chart, center, half-size (m), exponent, rotation deg, gate, bulge (m)
# limb chart: center = (t along bone 0..1, phi deg: 0 front, 90 lateral, 180 back, -90 medial)
# torso chart: center = (|x|, z) in metres; gate = facing ('front'|'back'|'side'|'top_back')
M = [
    # --- shoulders / arms
    ('delt_front', 'shoulders_front', 'arm', (0.04, -28), (0.090, 0.048), 2.2, 0, 'arm', 0.005),
    ('delt_side', 'shoulders', 'arm', (0.03, 55), (0.098, 0.055), 2.2, 0, 'arm', 0.006),
    ('delt_rear', 'shoulders_rear', 'arm', (0.04, 135), (0.090, 0.048), 2.2, 0, 'arm', 0.005),
    ('biceps', 'biceps', 'arm', (0.60, -12), (0.13, 0.040), 2.2, 0, 'arm', 0.005),
    ('triceps_long', 'triceps', 'arm', (0.52, -150), (0.14, 0.036), 2.2, 0, 'arm', 0.004),
    ('triceps_lat', 'triceps', 'arm', (0.48, 150), (0.13, 0.038), 2.2, 0, 'arm', 0.004),
    ('brachialis', 'biceps', 'arm', (0.70, 70), (0.07, 0.018), 2.0, 0, 'arm', 0.002),
    ('forearm_flex', 'forearms', 'forearm', (0.30, -60), (0.12, 0.035), 2.0, 0, 'forearm', 0.003),
    ('forearm_ext', 'forearms', 'forearm', (0.30, 110), (0.12, 0.035), 2.0, 0, 'forearm', 0.003),
    ('brachiorad', 'forearms', 'forearm', (0.22, 30), (0.11, 0.022), 2.0, 0, 'forearm', 0.003),
    # --- torso front
    ('pec', 'chest', 'torso', (0.088, 0.525), (0.080, 0.078), 3.0, -12, 'front', 0.006),
    ('abs1', 'abs', 'torso', (0.038, 0.408), (0.033, 0.027), 3.5, 0, 'front', 0.004),
    ('abs2', 'abs', 'torso', (0.038, 0.354), (0.034, 0.027), 3.5, 0, 'front', 0.004),
    ('abs3', 'abs', 'torso', (0.038, 0.300), (0.034, 0.027), 3.5, 0, 'front', 0.004),
    ('abs4', 'abs', 'torso', (0.036, 0.200), (0.032, 0.058), 3.0, 0, 'front', 0.003),
    ('oblique', 'obliques', 'torso', (0.118, 0.285), (0.042, 0.095), 2.2, 8, 'frontside', 0.004),
    ('serratus', 'chest_side', 'torso', (0.140, 0.425), (0.022, 0.045), 2.0, -25, 'frontside', 0.002),
    # --- torso back
    ('trap_upper', 'traps', 'torso', (0.075, 0.645), (0.090, 0.050), 2.2, -18, 'top_back', 0.005),
    ('trap_mid', 'traps', 'torso', (0.030, 0.530), (0.050, 0.110), 2.2, 0, 'back', 0.003),
    ('lat', 'lats', 'torso', (0.110, 0.440), (0.068, 0.120), 2.2, -22, 'back', 0.006),
    ('teres', 'lats', 'torso', (0.125, 0.545), (0.040, 0.025), 2.0, -30, 'back', 0.003),
    ('erector', 'lower_back', 'torso', (0.035, 0.270), (0.024, 0.090), 2.6, 0, 'back', 0.004),
    ('glute', 'glutes', 'torso', (0.078, 0.055), (0.080, 0.090), 2.4, 0, 'back', 0.006),
    # --- legs
    ('rectus_fem', 'quads', 'thigh', (0.42, 0), (0.17, 0.035), 2.2, 0, 'thigh', 0.005),
    ('vastus_lat', 'quads', 'thigh', (0.50, 65), (0.17, 0.045), 2.2, 0, 'thigh', 0.005),
    ('vastus_med', 'quads', 'thigh', (0.80, -50), (0.07, 0.040), 2.2, 0, 'thigh', 0.006),
    ('adductor', 'adductors', 'thigh', (0.28, -105), (0.13, 0.045), 2.2, 0, 'thigh', 0.003),
    ('ham_lat', 'hamstrings', 'thigh', (0.50, 145), (0.15, 0.038), 2.2, 0, 'thigh', 0.004),
    ('ham_med', 'hamstrings', 'thigh', (0.50, -150), (0.15, 0.038), 2.2, 0, 'thigh', 0.004),
    ('gastro_lat', 'calves', 'shin', (0.28, 145), (0.085, 0.030), 2.2, 0, 'shin', 0.005),
    ('gastro_med', 'calves', 'shin', (0.26, -150), (0.095, 0.032), 2.2, 0, 'shin', 0.006),
    ('tibialis', 'tibialis', 'shin', (0.35, 35), (0.13, 0.016), 2.0, 0, 'shin', 0.002),
]


def vertex_group_weights(obj):
    n = len(obj.data.vertices)
    names = {g.index: g.name for g in obj.vertex_groups}
    out = {k: np.zeros(n) for k in GROUPS}
    lookup = {}
    for k, bones in GROUPS.items():
        for b in bones:
            for side in ('', '.L', '.R'):
                lookup.setdefault(b + side, []).append(k)
    for v in obj.data.vertices:
        for g in v.groups:
            for k in lookup.get(names[g.group], ()):
                out[k][v.index] += g.weight
    return out


def limb_coords(P, a, b, front):
    ax = b - a
    L = np.linalg.norm(ax)
    ax = ax / L
    rel = P - a
    along = rel @ ax
    radial = rel - np.outer(along, ax)
    r = np.linalg.norm(radial, axis=1) + 1e-6
    f = np.array(front, float)
    f = f - (f @ ax) * ax
    f /= np.linalg.norm(f)
    lat = np.cross(ax, f)
    if lat[0] < 0:
        lat = -lat
    phi = np.degrees(np.arctan2(radial @ lat, radial @ f))
    return along / L, phi, r, L


def compute(obj, rig):
    """Return dict name -> field (0..1, 1 = inside muscle), and per-vertex bulge displacement (m)."""
    P = np.array([v.co for v in obj.data.vertices])
    N = np.array([v.normal for v in obj.data.vertices])
    side = np.sign(P[:, 0])
    Pm = P.copy()
    Pm[:, 0] = np.abs(P[:, 0])
    Nm = N.copy()
    Nm[:, 0] = N[:, 0] * np.where(side < 0, -1, 1)
    W = vertex_group_weights(obj)
    J = {b.name: np.array(b.head_local) for b in rig.data.bones}

    # gates (membership of body segments), 0..1
    gate = {
        'arm': ss(0.35, 0.7, W['arm']) * (1 - ss(0.3, 0.6, W['forearm'])),
        'forearm': ss(0.3, 0.6, W['forearm']) * (1 - ss(0.2, 0.5, W['hand'])),
        'thigh': ss(0.3, 0.7, W['thigh']) * (1 - ss(0.3, 0.6, W['shin'])),
        'shin': ss(0.3, 0.6, W['shin']) * (1 - ss(0.2, 0.5, W['foot'])),
    }
    torso_ok = (1 - ss(0.4, 0.8, W['upperarm'])) * (1 - ss(0.3, 0.6, W['neck'])) * (1 - ss(0.5, 0.9, W['thigh'] - 0.0) * (P[:, 2] < 0.0))
    ny, nx, nz = Nm[:, 1], Nm[:, 0], Nm[:, 2]
    facing = {
        'front': ss(-0.05, -0.4, ny),
        'frontside': ss(0.25, -0.15, ny) * ss(-0.1, 0.3, nx),
        'back': ss(-0.05, 0.4, ny),
        'top_back': np.maximum(ss(-0.15, 0.35, ny), ss(0.2, 0.6, nz)),
    }

    charts = {}
    for name, (a, b, front) in CHARTS.items():
        charts[name] = limb_coords(Pm, J[a], J[b], front)

    fields, bulge = {}, np.zeros(len(P))
    for name, grp, chart, c, h, p, rot, g, amp in M:
        if chart == 'torso':
            u, v = Pm[:, 0] - c[0], Pm[:, 2] - c[1]
            gw = facing[g] * torso_ok
        else:
            t, phi, r, L = charts[chart]
            dphi = (phi - c[1] + 180) % 360 - 180
            u, v = (t - c[0]) * L, np.radians(dphi) * r
            if name.startswith('delt'):
                v = v / (1 - 0.45 * np.clip(u / h[0], -1, 1))
            gw = gate[g]
        if rot:
            cr, sr = math.cos(math.radians(rot)), math.sin(math.radians(rot))
            u, v = cr * u - sr * v, sr * u + cr * v
        R = (np.abs(u / h[0]) ** p + np.abs(v / h[1]) ** p) ** (1 / p)
        f = (1 - ss(0.92, 1.0, R)) * gw
        fields[name] = f
        dome = np.clip(1 - R ** 2, 0, 1) ** 0.6 * gw
        bulge += 1.8 * amp * dome
    return fields, bulge, N

