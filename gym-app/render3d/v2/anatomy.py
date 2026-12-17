"""Anatomical muscle map for the v2 athlete body (body_v2.build(), rest pose).

All anatomy is own work (drawn from general anatomical knowledge); no third-party anatomy data.

Every superficial muscle part is drawn as one or more 2D polygons in a "chart" (a 2D parameterisation of a
body region: limb cylinders, a torso cylinder, or orthographic projections).  The signed distance to the
polygon outline is converted to an approximately metric surface distance by dividing by its surface gradient
magnitude.  All parts then compete (argmax), so neighbouring muscles tile the surface and meet along narrow
grooves.  Only the character's left side (+x) is modelled; right-side vertices are mirrored (x -> |x|).
Muscles that touch the midline (rectus abdominis, pectoralis, trapezius, ...) also compete with their own
mirror image, which produces the linea alba / sternal / spinal grooves.

Coordinates: rest-pose mesh space, metres, z up, front = -y, +x = character's left.
"""
import math

import numpy as np

# ----------------------------------------------------------------------------------------------- helpers


def ss(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def poly_sdf(q, poly):
    """Signed distance (positive inside) from 2D points q (n,2) to a closed polygon (m,2)."""
    poly = np.asarray(poly, float)
    a = poly
    b = np.roll(poly, -1, axis=0)
    n = len(q)
    d2 = np.full(n, np.inf)
    inside = np.zeros(n, bool)
    qx, qy = q[:, 0], q[:, 1]
    for (ax, ay), (bx, by) in zip(a, b):
        ex, ey = bx - ax, by - ay
        L2 = ex * ex + ey * ey + 1e-18
        t = np.clip(((qx - ax) * ex + (qy - ay) * ey) / L2, 0, 1)
        dx, dy = qx - ax - t * ex, qy - ay - t * ey
        d2 = np.minimum(d2, dx * dx + dy * dy)
        c1 = (ay > qy) != (by > qy)
        xint = ax + (qy - ay) * ex / (ey + 1e-18)
        inside ^= c1 & (qx < xint)
    d = np.sqrt(d2)
    return np.where(inside, d, -d)


def catmull(pts, n=6, closed=True):
    """Smooth a control polygon with a Catmull-Rom spline (n samples per segment)."""
    p = np.asarray(pts, float)
    m = len(p)
    out = []
    rng = range(m) if closed else range(m - 1)
    for i in rng:
        p0, p1, p2, p3 = p[(i - 1) % m], p[i], p[(i + 1) % m], p[(i + 2) % m]
        if not closed:
            p0 = p[max(i - 1, 0)]
            p3 = p[min(i + 2, m - 1)]
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    if not closed:
        out.append(p[-1])
    return np.array(out)


# ----------------------------------------------------------------------------------------------- mesh data


class MeshData:
    """Plain numpy view of the rest mesh: P, N (n,3), quads F (m,4), weights W (n,g), group names, bone heads/tails."""

    def __init__(self, P, N, F, W, gnames, bones):
        self.P = np.asarray(P, float)
        self.N = np.asarray(N, float)
        self.F = np.asarray(F)
        self.W = np.asarray(W, np.float32)
        self.gidx = {g: i for i, g in enumerate(gnames)}
        self.bones = bones  # name -> (head, tail)
        self.n = len(self.P)
        e = np.concatenate([self.F[:, [0, 1]], self.F[:, [1, 2]], self.F[:, [2, 3]], self.F[:, [3, 0]]])
        e = np.sort(e, axis=1)
        self.E = np.unique(e, axis=0)
        self.elen = np.linalg.norm(self.P[self.E[:, 0]] - self.P[self.E[:, 1]], axis=1) + 1e-9
        self.deg = np.bincount(self.E.ravel(), minlength=self.n).astype(float)

    def w(self, *names):
        out = np.zeros(self.n, np.float32)
        for nm in names:
            for full in (nm, nm + '.L', nm + '.R'):
                if full in self.gidx:
                    out += self.W[:, self.gidx[full]]
        return out

    def head(self, b):
        return np.array(self.bones[b + '.L' if b + '.L' in self.bones else b][0], float)

    def tail(self, b):
        return np.array(self.bones[b + '.L' if b + '.L' in self.bones else b][1], float)

    def smooth(self, f, it=2, lam=0.5):
        """Uniform Laplacian smoothing of a per-vertex field (any trailing shape)."""
        f = np.asarray(f, float).copy()
        a, b = self.E[:, 0], self.E[:, 1]
        for _ in range(it):
            acc = np.zeros_like(f)
            np.add.at(acc, a, f[b])
            np.add.at(acc, b, f[a])
            avg = acc / self.deg.reshape((-1,) + (1,) * (f.ndim - 1))
            f = f + lam * (avg - f)
        return f

    def grad_mag(self, f):
        """|surface gradient| of a per-vertex scalar field, estimated from edge differences."""
        a, b = self.E[:, 0], self.E[:, 1]
        g2 = ((f[a] - f[b]) / self.elen) ** 2
        acc = np.zeros(self.n)
        np.add.at(acc, a, g2)
        np.add.at(acc, b, g2)
        return np.sqrt(2.0 * acc / self.deg)


def mesh_from_blender(body, rig):
    me = body.data
    n = len(me.vertices)
    P = np.zeros(n * 3)
    me.vertices.foreach_get('co', P)
    N = np.zeros(n * 3)
    me.vertices.foreach_get('normal', N)
    nl = np.zeros(len(me.polygons), dtype=np.int32)
    me.polygons.foreach_get('loop_total', nl)
    lv = np.zeros(len(me.loops), dtype=np.int32)
    me.loops.foreach_get('vertex_index', lv)
    if (nl == 4).all():
        F = lv.reshape(-1, 4)
    else:  # fall back: fan-split polygons into quads (degenerate quads for triangles)
        F, k = [], 0
        for t in nl:
            idx = lv[k:k + t]
            for j in range(1, t - 1, 2):
                F.append([idx[0], idx[j], idx[j + 1], idx[min(j + 2, t - 1)]])
            k += t
        F = np.array(F)
    gnames = [g.name for g in body.vertex_groups]
    W = np.zeros((n, len(gnames)), np.float32)
    for v in me.vertices:
        for g in v.groups:
            W[v.index, g.group] = g.weight
    bones = {b.name: (tuple(b.head_local), tuple(b.tail_local)) for b in rig.data.bones}
    return MeshData(P.reshape(-1, 3), N.reshape(-1, 3), F, W, gnames, bones)


def mesh_from_npz(path):
    d = np.load(path)
    bones = {str(n): (tuple(h), tuple(t)) for n, h, t in zip(d['bnames'], d['BH'], d['BT'])}
    return MeshData(d['P'], d['N'], d['F'], d['W'], [str(g) for g in d['gnames']], bones)


# ----------------------------------------------------------------------------------------------- charts


def view_basis(az, el):
    """Orthographic view: az=0 camera at -y (front), az=90 camera at +x (left side), el>0 from above.
    Returns (towards-camera, right, up) unit vectors.  For the front view right = +x."""
    a, e = math.radians(az), math.radians(el)
    cam = np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)])
    right = np.cross(np.array([0, 0, 1.0]), cam)
    if np.linalg.norm(right) < 1e-6:
        right = np.array([1.0, 0, 0])
    right /= np.linalg.norm(right)
    up = np.cross(cam, right)
    return cam, right, up


class Charts:
    """Evaluates 2D chart coordinates for points on the left side (mirrored points).

    Chart kinds
      proj  : orthographic view (az, el); coords (u, v) = (right, up) in metres; 'valid' = facing the camera.
      cyl   : limb cylinder from joint a to joint b; coords (phi deg, t m); phi measured from reference
              direction ref0 towards ref90; t = distance along the axis from a.
                arm, cap : phi 0 = lateral (up-out in the A pose), +90 = front, -90 = back, +-180 = medial (armpit)
                forearm  : phi 0 = radial border (thumb side), +90 = dorsal, -90 = palm, +-180 = ulnar border
                thigh, shin, neck : phi 0 = front, +90 = lateral, -90 = medial, +-180 = back
      cap   : capsule chart over the humeral head (deltoid): v = R0 * polar angle from the proximal arm axis on the
              head hemisphere, continuing as R0*pi/2 + t along the shaft.  phi as in 'arm'.
      torso : vertical cylinder about (0, yc); coords (theta deg, z): 0 = front midline, 90 = side, 180 = back.
    """

    def __init__(self, m):
        self.m = m
        self.J = {b: np.array(m.bones[b][0]) for b in m.bones}
        seg = {
            'arm': m.w('upperarm01', 'upperarm02') + 0.5 * m.w('shoulder01'),
            'forearm': m.w('lowerarm01', 'lowerarm02'),
            'hand': m.w('wrist', 'metacarpal1', 'metacarpal2', 'metacarpal3', 'metacarpal4',
                        *[f'finger{i}-{j}' for i in range(1, 6) for j in range(1, 4)]),
            'thigh': m.w('upperleg01', 'upperleg02'),
            'shin': m.w('lowerleg01', 'lowerleg02'),
            'foot': m.w('foot', *[f'toe{i}-{j}' for i in range(1, 6) for j in range(1, 4)]),
            'head': m.w('head', 'jaw', 'neck03') + m.w(*[g for g in m.gidx if any(k in g for k in (
                'eye', 'oculi', 'orbicularis', 'oris', 'levator', 'risorius', 'special', 'tongue', 'temporalis'))]),
            'neck': m.w('neck01', 'neck02'),
        }
        seg['torso'] = np.clip(1 - sum(seg.values()), 0, 1)
        self.seg = {k: np.clip(v, 0, 1) for k, v in seg.items()}
        H, E, Wr = self.jh('upperarm01'), self.jh('lowerarm01'), self.jh('wrist')
        arm_ax = (E - H) / np.linalg.norm(E - H)
        lateral = np.array([1.0, 0, 1.0])
        lateral -= (lateral @ arm_ax) * arm_ax
        radial = self.jh('finger1-1') - self.jh('finger5-1')
        palm = np.array([-0.76, 0.0, -0.65])
        self.cyl = {
            # name: (a, b, ref0, ref90, nominal radius)
            'arm': (H, E, lateral, (0, -1, 0), 0.045),
            'forearm': (E, Wr, radial, -palm, 0.038),
            'thigh': (self.jh('upperleg02'), self.jh('lowerleg01'), (0, -1, 0), (1, 0, 0), 0.08),
            'shin': (self.jh('lowerleg01'), self.jh('foot'), (0, -1, 0), (1, 0, 0), 0.055),
            'neck': (self.jh('neck01'), self.jh('head'), (0, -1, 0), (1, 0, 0), 0.06),
        }
        self.views = {
            'front': (0, 0), 'back': (180, 0), 'side': (90, 0), 'top': (0, 90),
            'backtop': (180, 40), 'fronttop': (0, 35),
        }
        self.yc = -0.03
        self.cap_R0 = 0.05
        self.cap_rho = 0.072

    def jh(self, b):
        return self.J[b + '.L'] if b + '.L' in self.J else self.J[b]

    def _cyl(self, a, b, ref0, ref90, P):
        a = np.asarray(a, float)
        ax = np.asarray(b, float) - a
        L = np.linalg.norm(ax)
        ax = ax / L
        e0 = np.asarray(ref0, float)
        e0 = e0 - (e0 @ ax) * ax
        e0 /= np.linalg.norm(e0)
        e1 = np.asarray(ref90, float)
        e1 = e1 - (e1 @ ax) * ax - (e1 @ e0) * e0
        e1 /= np.linalg.norm(e1)
        rel = P - a
        t = rel @ ax
        phi = np.degrees(np.arctan2(rel @ e1, rel @ e0))
        r = np.linalg.norm(rel - np.outer(t, ax), axis=1)
        return phi, t, r

    def coords(self, chart, P, N):
        """(u, v, valid) for points P (n,3) with normals N (left-side convention)."""
        if chart in self.views:
            cam, right, up = view_basis(*self.views[chart])
            return P @ right, P @ up, N @ cam
        if chart == 'torso':
            th = np.degrees(np.arctan2(P[:, 0], -(P[:, 1] - self.yc)))
            return th, P[:, 2], np.ones(len(P))
        if chart == 'cap':
            a, b, r0, r90, _ = self.cyl['arm']
            phi, t, r = self._cyl(a, b, r0, r90, P)
            R0 = self.cap_R0
            v = np.where(t < 0, R0 * np.arctan2(r, -t), R0 * np.pi / 2 + t)
            rho = np.linalg.norm(P - a, axis=1)
            # valid close to the humeral head (sphere) and close to the shaft (cylinder)
            dist = np.where(t < 0, rho, r)
            return phi, v, self.cap_rho - dist
        a, b, r0, r90, _ = self.cyl[chart]
        phi, t, r = self._cyl(a, b, r0, r90, P)
        return phi, t, np.ones(len(P))

    def scale(self, chart):
        """Metres per chart unit for (u, v)."""
        if chart == 'torso':
            return (math.radians(1) * 0.15, 1.0)
        if chart == 'cap':
            return (math.radians(1) * 0.045, 1.0)
        if chart in self.cyl:
            return (math.radians(1) * self.cyl[chart][4], 1.0)
        return (1.0, 1.0)

    def lift(self, view, a, b, exclude=('arm', 'forearm', 'hand')):
        """3D skin point seen at 2D position (a, b) in an orthographic view ('f','b','s','t'), left side only.
        'b' takes x positive for the character's left side."""
        key = (view, round(a, 5), round(b, 5), exclude)
        if not hasattr(self, '_lift_cache'):
            self._lift_cache = {}
        if key in self._lift_cache:
            return self._lift_cache[key]
        name = {'f': 'front', 'b': 'back', 's': 'side', 't': 'top'}[view]
        if view == 'b':
            a = -a
        cam, right, up = view_basis(*self.views[name])
        m = self.m
        ok = (m.P[:, 0] >= -1e-4) & (m.N @ cam > 0.0)
        if exclude:
            ok &= sum(self.seg[s] for s in exclude) < 0.5
        idx = np.where(ok)[0]
        d2 = (m.P[idx] @ right - a) ** 2 + (m.P[idx] @ up - b) ** 2
        near = d2 < max(d2.min() * 4, 0.004 ** 2)
        cand = idx[near]
        p = m.P[cand[np.argmax(m.P[cand] @ cam)]]
        self._lift_cache[key] = p
        return p


# ----------------------------------------------------------------------------------------------- atlas

# Point notation inside polygons:  plain (u, v) = chart coordinates;  ('f', x, z) front view, ('b', x, z) back view
# (x > 0 = character's left), ('s', y, z) left side view, ('t', x, y) top view: lifted to the skin, then
# converted to the polygon's chart.  Polygons are closed and smoothed with a Catmull-Rom spline.
#
# Part fields: name, key, shapes [(chart, points)], fib, amp=(edge rise, belly dome) [m], opp (competes with its
# mirror image across the midline), seg (allowed body segments), groove (separation strength factor),
# fibw (striation strength), bridge (highlight fills the midline gap to the mirror image).


def P_(name, key, shapes, fib, amp=(0.004, 0.003), **kw):
    d = dict(name=name, key=key, shapes=shapes, fib=fib, amp=amp, opp=False, seg=None, groove=1.0,
             fibw=1.0, bridge=False, w=0.008, layer=0)
    d.update(kw)
    return d


def band(center, hw):
    """Band polygon around a centre line (chart coords); hw = half width(s) in metres.  Expanded in compute()."""
    return {'band': [tuple(c) for c in center], 'hw': hw}


def _band_poly(center, hw, su, sv):
    c = np.asarray(center, float) * [su, sv]
    hw = np.broadcast_to(np.asarray(hw, float), (len(c),))
    tng = np.gradient(c, axis=0)
    tng /= np.linalg.norm(tng, axis=1, keepdims=True)
    nrm = np.stack([-tng[:, 1], tng[:, 0]], 1)
    poly = np.concatenate([c + nrm * hw[:, None], (c - nrm * hw[:, None])[::-1]])
    return poly / [su, sv]


# rectus abdominis: lateral border (linea semilunaris) x(z) and tendinous intersections (front view, metres)
_RA_LAT = [(0.445, 0.084), (0.40, 0.092), (0.35, 0.094), (0.30, 0.092), (0.25, 0.087), (0.20, 0.078),
           (0.15, 0.064), (0.11, 0.050), (0.075, 0.034)]
_RA_CUTS = [0.445, 0.389, 0.336, 0.279, 0.070]    # block borders (top of block 1 ... bottom of block 4)


def _ra_x(z):
    zz = [p[0] for p in _RA_LAT][::-1]
    xx = [p[1] for p in _RA_LAT][::-1]
    return float(np.interp(z, zz, xx))


# lateral rise of each tendinous intersection (cut 1..3): the upper ones curve up laterally, like real
# intersections; the middle of each cut sags a little (a shallow arc rather than a straight grid line)
_RA_RISE = [0.0, 0.016, 0.011, 0.005]
_RA_SAG = [0.0, 0.004, 0.003, 0.002]


def _ra_cut(i, x, xm, xl):
    """Height of intersection i at front-view x (between the linea alba xm and the lateral border xl)."""
    t = np.clip((x - xm) / max(xl - xm, 1e-6), 0.0, 1.0)
    return _RA_CUTS[i] + _RA_RISE[i] * t ** 1.6 - _RA_SAG[i] * 4 * t * (1 - t)


def _ra_block(k):
    """Rectus abdominis block k (0 = top) as a front-view polygon; overlaps its neighbours by 4 mm.
    Intersections curve upward laterally; the linea alba is wider above the navel than below it."""
    ov = 0.004
    zt = _RA_CUTS[k] + (ov if k > 0 else 0.0)
    zb = _RA_CUTS[k + 1] - (ov if k < 3 else 0.0)
    xm = 0.0068 if zb > 0.25 else 0.0032
    xs = np.linspace(xm, 1.0, 6)

    def edge(i, z0, off):
        xl = _ra_x(z0) + 0.004
        xx = np.linspace(xm, xl, 6)
        return [(float(x), float(_ra_cut(i, x, xm, xl) + off)) for x in xx]
    top = edge(k, zt, ov if k > 0 else 0.0) if k > 0 else None
    if k < 3:
        bot = edge(k + 1, zb, -ov)
        lat_mid = (_ra_x(0.5 * (zt + zb)) + 0.004, 0.5 * (zt + zb))
        # polygon: lateral side top -> bottom, bottom edge lateral -> medial, medial side up, top edge medial -> lateral
        if k == 0:
            pts = [(0.05, 0.452), (_ra_x(zt) + 0.006, zt + 0.004), lat_mid] + bot[::-1] + \
                  [(xm, 0.5 * (zt + zb)), (xm, zt + 0.004), (0.02, 0.45)]
        else:
            pts = [top[-1], lat_mid] + bot[::-1] + [(xm, 0.5 * (zt + zb))] + top[:-1]
        return pts
    pts = [top[-1], (_ra_x(0.20) + 0.004, 0.20), (_ra_x(0.13) + 0.004, 0.13), (0.03, zb + 0.004), (0.012, zb),
           (xm, zb), (xm, 0.5 * (zt + zb))] + top[:-1]
    return pts


def _serratus(k):
    """Serratus anterior digitation k (0 = top), side view (y, z): a slanted finger pointing forward-down."""
    zb = 0.505 - 0.029 * k                 # back (upper) end, tucked under the latissimus edge
    back = (0.026 + 0.003 * k, zb + 0.012)
    tip = (-0.036 + 0.004 * k, zb - 0.040)
    c = np.array([back, (0.5 * (back[0] + tip[0]), 0.5 * (back[1] + tip[1]) - 0.002), tip])
    hw = [0.0110, 0.0100, 0.0050]
    return [('s', y, z) for y, z in _band_poly(c, hw, 1.0, 1.0)]


ATLAS = [
    # ------------------------------------------------------------------ chest
    P_('pectoralis_major_clavicular', 'chest',
       [('torso', [('f', 0.016, 0.630), ('f', 0.06, 0.636), ('f', 0.11, 0.636), ('f', 0.142, 0.630),
                   ('f', 0.168, 0.605), ('f', 0.195, 0.570), ('f', 0.218, 0.540), ('f', 0.205, 0.528),
                   ('f', 0.13, 0.555), ('f', 0.06, 0.578), ('f', 0.016, 0.585)])],
       ('fan', 'front', (0.235, 0.525), 0.12), amp=(0.005, 0.004), opp=True),
    P_('pectoralis_major_sternal', 'chest',
       [('torso', [('f', 0.016, 0.590), ('f', 0.06, 0.582), ('f', 0.13, 0.559), ('f', 0.208, 0.532),
                   ('f', 0.232, 0.522), ('f', 0.243, 0.505), ('f', 0.232, 0.488), ('f', 0.205, 0.468),
                   ('f', 0.165, 0.447), ('f', 0.12, 0.432), ('f', 0.075, 0.428), ('f', 0.035, 0.432),
                   ('f', 0.016, 0.445), ('f', 0.012, 0.52)])],
       ('fan', 'front', (0.235, 0.525), 0.13), amp=(0.006, 0.006), opp=True),
    # ------------------------------------------------------------------ abdomen
] + [
    P_(f'rectus_abdominis_{k + 1}', 'abs', [('front', _ra_block(k))], ('par', 'front', 90),
       amp=(0.0035, 0.0040) if k < 3 else (0.003, 0.0025), opp=True, bridge=True, fibw=0.0,
       w=0.006) for k in range(4)
] + [
    P_('external_oblique', 'obliques',
       [('torso', [('f', 0.088, 0.415), ('f', 0.12, 0.44), ('f', 0.16, 0.455), ('s', -0.10, 0.46),
                   ('s', -0.07, 0.44), ('s', -0.035, 0.42), ('s', -0.005, 0.37), ('s', 0.015, 0.30),
                   ('s', 0.03, 0.235), ('s', 0.035, 0.205), ('s', 0.0, 0.19), ('f', 0.135, 0.17),
                   ('f', 0.115, 0.152), ('f', 0.09, 0.128), ('f', 0.062, 0.10), ('f', 0.045, 0.085),
                   ('f', _RA_LAT[7][1] - 0.004, 0.11), ('f', _RA_LAT[5][1] - 0.004, 0.20),
                   ('f', _RA_LAT[3][1] - 0.004, 0.30), ('f', _RA_LAT[1][1] - 0.004, 0.40)])],
       ('par', 'torso', -135), amp=(0.004, 0.0045), fibw=0.5),
] + [
    P_(f'serratus_anterior_{k + 1}', 'chest', [('torso', _serratus(k))], ('par', 'side', -150),
       amp=(0.003, 0.0025), w=0.005, fibw=0.5, groove=0.8) for k in range(4)
] + [
    # ------------------------------------------------------------------ back
    P_('latissimus_dorsi', 'lats',
       [('torso', [('s', 0.045, 0.535), ('s', 0.022, 0.50), ('s', 0.006, 0.46), ('s', 0.0, 0.42),
                   ('s', 0.004, 0.36), ('s', 0.014, 0.29), ('s', 0.03, 0.235), ('s', 0.045, 0.21),
                   ('b', 0.13, 0.205), ('b', 0.10, 0.22), ('b', 0.075, 0.25), ('b', 0.068, 0.30),
                   ('b', 0.062, 0.35), ('b', 0.045, 0.40), ('b', 0.025, 0.44), ('b', 0.02, 0.47),
                   ('b', 0.06, 0.468), ('b', 0.095, 0.458), ('b', 0.13, 0.468), ('b', 0.17, 0.49),
                   ('b', 0.20, 0.515), ('b', 0.215, 0.535)])],
       ('fan', 'torso', ('s', 0.05, 0.56), 0.2), amp=(0.0045, 0.004)),
    P_('teres_major', 'lats',
       [('back', band([(-0.098, 0.475), (-0.14, 0.494), (-0.18, 0.518), (-0.215, 0.543)],
                      [0.012, 0.0135, 0.013, 0.011]))],
       ('par', 'back', 150), amp=(0.004, 0.003)),
    P_('teres_minor', 'back',
       [('back', band([(-0.13, 0.516), (-0.165, 0.534), (-0.20, 0.557)], [0.0085, 0.0095, 0.0085]))],
       ('par', 'back', 150), amp=(0.003, 0.002)),
    P_('infraspinatus', 'back',
       [('back', [(-0.074, 0.588), (-0.12, 0.598), (-0.17, 0.603), (-0.20, 0.585), (-0.20, 0.565),
                  (-0.17, 0.545), (-0.13, 0.525), (-0.10, 0.50), (-0.085, 0.48), (-0.076, 0.53)])],
       ('fan', 'back', (-0.205, 0.575), 0.12), amp=(0.004, 0.003)),
    P_('trapezius_upper', 'traps',
       [('back', [(0.0, 0.805), (-0.034, 0.795), (-0.045, 0.745), (-0.062, 0.705), (-0.10, 0.682),
                  (-0.15, 0.665), (-0.192, 0.650), (-0.188, 0.636), (-0.12, 0.650), (-0.06, 0.662),
                  (0.0, 0.672)]),
        ('top', [(0.040, -0.040), (0.07, -0.038), (0.11, -0.032), (0.15, -0.026), (0.185, -0.020),
                 (0.195, 0.005), (0.19, 0.03), (0.12, 0.05), (0.06, 0.055), (0.04, 0.03)], (0.60, 0.80))],
       ('fan', 'back', (-0.20, 0.64), 0.15), amp=(0.005, 0.005), opp=True),
    P_('trapezius_middle', 'back',
       [('back', [(0.0, 0.676), (-0.06, 0.664), (-0.12, 0.652), (-0.186, 0.638), (-0.18, 0.622),
                  (-0.12, 0.607), (-0.076, 0.597), (-0.035, 0.572), (0.0, 0.565)])],
       ('fan', 'back', (-0.20, 0.63), 0.15), amp=(0.0035, 0.003), opp=True),
    P_('trapezius_lower', 'back',
       [('back', [(0.0, 0.57), (-0.04, 0.578), (-0.078, 0.597), (-0.088, 0.578), (-0.066, 0.51),
                  (-0.035, 0.44), (-0.012, 0.395), (0.0, 0.375)])],
       ('fan', 'back', (-0.09, 0.60), 0.15), amp=(0.0035, 0.003), opp=True),
    P_('erector_spinae', 'lower_back',
       [('back', [(-0.009, 0.188), (-0.035, 0.192), (-0.058, 0.215), (-0.07, 0.26), (-0.068, 0.32),
                  (-0.058, 0.37), (-0.042, 0.41), (-0.022, 0.43), (-0.009, 0.42)])],
       ('par', 'back', 90), amp=(0.005, 0.004), opp=True, fibw=0.6),
    # ------------------------------------------------------------------ hips
    P_('gluteus_maximus', 'glutes',
       [('back', [(-0.006, 0.165), (-0.006, 0.05), (-0.012, 0.022), (-0.04, 0.002), (-0.09, -0.012),
                  (-0.14, -0.006), (-0.165, 0.02), (-0.175, 0.06), (-0.16, 0.105), (-0.125, 0.15),
                  (-0.085, 0.178), (-0.05, 0.192), (-0.03, 0.19)])],
       ('par', 'back', -35), amp=(0.005, 0.006), opp=True),
    P_('gluteus_medius', 'abductors',
       [('side', [(-0.055, 0.175), (-0.01, 0.200), (0.03, 0.205), (0.035, 0.12), (0.025, 0.07), (0.005, 0.055),
                  (-0.03, 0.075), (-0.055, 0.12)]),
        ('back', [(-0.085, 0.20), (-0.125, 0.207), (-0.155, 0.197), (-0.176, 0.15), (-0.18, 0.10), (-0.168, 0.07),
                  (-0.14, 0.12), (-0.11, 0.16), (-0.085, 0.183)])],
       ('fan', 'side', (0.0, 0.03), 0.12), amp=(0.004, 0.004)),
    P_('tensor_fasciae_latae', 'abductors',
       [('side', [(-0.102, 0.162), (-0.075, 0.168), (-0.045, 0.12), (-0.022, 0.035), (-0.032, -0.005),
                  (-0.058, 0.015), (-0.085, 0.085), (-0.106, 0.14)])],
       ('par', 'side', -70), amp=(0.004, 0.003)),
    # ------------------------------------------------------------------ neck
    P_('sternocleidomastoid', 'neck',
       [('neck', band([(4, -0.062), (12, -0.03), (35, 0.01), (62, 0.05), (90, 0.085), (112, 0.112)],
                      [0.009, 0.011, 0.014, 0.014, 0.013, 0.011]))],
       ('par', 'neck', 35), amp=(0.003, 0.003), groove=0.35, fibw=0.0),
]

# ---------------------------------------------------------------------- upper limb
# arm/cap chart: phi 0 = lateral, +90 = front, -90 = back, +-180 = medial; t from the humeral head centre (elbow ~0.26)
# cap v: 0 at the proximal pole, R0*pi/2 = 0.0785 at the head's equator, then 0.0785 + t down the shaft.
ATLAS += [
    P_('deltoid_anterior', 'shoulders',
       [('cap', [(38, 0.030), (75, 0.032), (110, 0.040), (138, 0.052), (150, 0.072), (140, 0.098),
                 (118, 0.128), (85, 0.165), (45, 0.200), (25, 0.205), (30, 0.16), (35, 0.10), (36, 0.06)]),
        ('front', [(0.135, 0.633), (0.165, 0.643), (0.195, 0.648), (0.215, 0.625), (0.225, 0.59), (0.235, 0.555),
                   (0.245, 0.53), (0.232, 0.515), (0.212, 0.535), (0.19, 0.565), (0.165, 0.598), (0.145, 0.622)])],
       ('fan', 'cap', (18, 0.215), 0.12), amp=(0.006, 0.007), seg=('arm', 'torso', 'neck')),
    P_('deltoid_lateral', 'shoulders',
       [('cap', [(-40, 0.028), (0, 0.022), (38, 0.030), (36, 0.06), (35, 0.10), (30, 0.16), (25, 0.205),
                 (12, 0.212), (-5, 0.205), (-20, 0.17), (-35, 0.11), (-42, 0.06)])],
       ('fan', 'cap', (10, 0.22), 0.12), amp=(0.006, 0.008), seg=('arm', 'torso', 'neck')),
    P_('deltoid_posterior', 'shoulders',
       [('cap', [(-42, 0.06), (-40, 0.028), (-75, 0.035), (-110, 0.045), (-140, 0.06), (-150, 0.08),
                 (-135, 0.105), (-105, 0.14), (-60, 0.185), (-10, 0.205), (-5, 0.205), (-20, 0.17),
                 (-35, 0.11)]),
        ('back', [(-0.12, 0.615), (-0.15, 0.628), (-0.185, 0.64), (-0.21, 0.63), (-0.235, 0.60), (-0.245, 0.56),
                  (-0.235, 0.535), (-0.215, 0.545), (-0.19, 0.565), (-0.16, 0.585), (-0.13, 0.60)])],
       ('fan', 'cap', (0, 0.215), 0.12), amp=(0.005, 0.006), seg=('arm', 'torso', 'neck')),
    P_('biceps_long_head', 'biceps',
       [('arm', [(45, 0.07), (70, 0.05), (95, 0.045), (100, 0.12), (98, 0.19), (92, 0.232), (72, 0.238),
                 (52, 0.215), (42, 0.15)])],
       ('par', 'arm', 90), amp=(0.005, 0.006)),
    P_('biceps_short_head', 'biceps',
       [('arm', [(95, 0.045), (125, 0.05), (145, 0.08), (148, 0.14), (135, 0.205), (112, 0.238),
                 (92, 0.232), (98, 0.19), (100, 0.12)])],
       ('par', 'arm', 90), amp=(0.005, 0.006)),
    P_('brachialis', 'biceps',
       [('arm', [(14, 0.115), (40, 0.12), (55, 0.17), (60, 0.245), (40, 0.262), (18, 0.245), (10, 0.18)])],
       ('par', 'arm', 80), amp=(0.0015, 0.0015), groove=0.5),
    P_('triceps_lateral_head', 'triceps',
       [('arm', [(18, 0.10), (0, 0.075), (-30, 0.07), (-65, 0.075), (-85, 0.10), (-88, 0.16), (-75, 0.195),
                 (-45, 0.205), (-15, 0.19), (8, 0.16)])],
       ('par', 'arm', 90), amp=(0.005, 0.006)),
    P_('triceps_long_head', 'triceps',
       [('arm', [(-85, 0.03), (-120, 0.015), (-155, 0.025), (-176, 0.07), (-174, 0.15), (-150, 0.205),
                 (-115, 0.212), (-92, 0.19), (-88, 0.12)])],
       ('par', 'arm', 90), amp=(0.005, 0.006)),
    P_('triceps_medial_head', 'triceps',
       [('arm', [(-160, 0.17), (-179, 0.15), (-179, 0.235), (-165, 0.255), (-145, 0.245), (-148, 0.21)])],
       ('par', 'arm', 90), amp=(0.0015, 0.0015), groove=0.45),
    P_('triceps_tendon', 'triceps',
       [('arm', [(-20, 0.19), (-50, 0.205), (-95, 0.195), (-145, 0.212), (-150, 0.25), (-120, 0.27),
                 (-60, 0.27), (-25, 0.25)])],
       ('par', 'arm', 90), amp=(0.0015, 0.0005), fibw=0.0, groove=0.6),
]

# forearm chart: phi 0 = radial (thumb) border, +90 = dorsal, -90 = palm, +-180 = ulnar border; t from elbow (wrist ~0.24)
# The bundles tile the proximal ~75 % of the forearm (neighbours overlap a few degrees; the bisector is the border);
# the distal quarter is tendon (bare).  The subcutaneous ulna border (~+175) is left bare.
ATLAS += [
    P_('brachioradialis', 'forearms',
       [('forearm', [(-46, -0.02), (-10, -0.035), (24, -0.03), (26, 0.05), (18, 0.13), (8, 0.19), (-6, 0.205),
                     (-20, 0.16), (-38, 0.09)]),
        ('arm', [(8, 0.175), (28, 0.17), (42, 0.215), (45, 0.27), (20, 0.285), (5, 0.24)])],
       ('par', 'forearm', 92), amp=(0.0045, 0.005)),
    P_('extensor_carpi_radialis', 'forearms',
       [('forearm', [(18, -0.035), (44, -0.03), (64, 0.02), (64, 0.12), (50, 0.175), (28, 0.18), (20, 0.10)]),
        ('arm', [(-8, 0.215), (8, 0.205), (10, 0.26), (-5, 0.275)])],
       ('par', 'forearm', 92), amp=(0.0035, 0.004)),
    P_('extensor_digitorum', 'forearms',
       [('forearm', [(58, -0.01), (95, -0.012), (122, 0.04), (122, 0.15), (108, 0.20), (80, 0.205), (60, 0.16),
                     (58, 0.06)])],
       ('par', 'forearm', 95), amp=(0.0035, 0.004)),
    P_('extensor_carpi_ulnaris', 'forearms',
       [('forearm', [(116, -0.005), (150, 0.005), (172, 0.06), (172, 0.15), (160, 0.205), (125, 0.205),
                     (116, 0.12)])],
       ('par', 'forearm', 88), amp=(0.003, 0.0035)),
    P_('anconeus', 'forearms',
       [('forearm', [(96, -0.03), (140, -0.025), (162, 0.015), (150, 0.05), (118, 0.045), (100, 0.01)])],
       ('par', 'forearm', 120), amp=(0.0025, 0.002)),
    P_('abductor_pollicis_longus', 'forearms',
       [('forearm', band([(90, 0.125), (62, 0.158), (32, 0.19), (12, 0.21)], [0.007, 0.0085, 0.008, 0.006]))],
       ('par', 'forearm', 140), amp=(0.0025, 0.002), fibw=0.6),
    P_('flexor_carpi_ulnaris', 'forearms',
       [('forearm', [(-122, -0.02), (-160, -0.025), (-178, 0.03), (-178, 0.15), (-168, 0.21), (-140, 0.215),
                     (-124, 0.12)])],
       ('par', 'forearm', 92), amp=(0.0035, 0.004)),
    P_('flexor_carpi_radialis', 'forearms',
       [('forearm', [(-52, 0.0), (-90, -0.02), (-128, -0.02), (-128, 0.12), (-112, 0.205), (-80, 0.215),
                     (-55, 0.17), (-48, 0.08)])],
       ('par', 'forearm', 92), amp=(0.0035, 0.004)),
    P_('pronator_teres', 'forearms',
       [('forearm', band([(-122, -0.012), (-95, 0.025), (-62, 0.07), (-36, 0.112)], [0.009, 0.0115, 0.0105, 0.008]))],
       ('par', 'forearm', 140), amp=(0.003, 0.003)),
]

# ---------------------------------------------------------------------- lower limb
# thigh/shin chart: phi 0 = front, +90 = lateral, -90 = medial, +-180 = back; thigh t from the hip joint (knee ~0.355),
# shin t from the knee joint (ankle ~0.444)
ATLAS += [
    P_('rectus_femoris', 'quads',
       [('thigh', [(-10, -0.035), (10, -0.035), (20, 0.05), (23, 0.15), (18, 0.235), (8, 0.29), (-6, 0.292),
                   (-17, 0.24), (-23, 0.15), (-20, 0.05)])],
       ('par', 'thigh', 90), amp=(0.006, 0.007)),
    P_('vastus_lateralis', 'quads',
       [('thigh', [(18, 0.03), (55, -0.01), (95, 0.0), (128, 0.05), (140, 0.15), (130, 0.26), (100, 0.31),
                   (60, 0.325), (30, 0.31), (17, 0.26), (22, 0.15)])],
       ('par', 'thigh', 95), amp=(0.006, 0.007)),
    P_('vastus_medialis', 'quads',
       [('thigh', [(-21, 0.12), (-24, 0.20), (-17, 0.262), (-12, 0.30), (-22, 0.335), (-48, 0.345),
                   (-78, 0.325), (-98, 0.29), (-100, 0.245), (-82, 0.195), (-55, 0.15), (-32, 0.12)])],
       ('par', 'thigh', 75), amp=(0.006, 0.010), groove=1.15),
    P_('sartorius', 'quads',
       [('thigh', band([(22, -0.11), (5, -0.04), (-20, 0.04), (-45, 0.12), (-72, 0.20), (-98, 0.27),
                        (-122, 0.33), (-138, 0.38)], [0.012, 0.013, 0.013, 0.012, 0.012, 0.011, 0.011, 0.01]))],
       ('par', 'thigh', 60), amp=(0.003, 0.002), fibw=0.7),
    P_('adductors', 'adductors',
       [('thigh', [(-15, -0.04), (-60, -0.05), (-115, -0.03), (-150, 0.0), (-148, 0.10), (-132, 0.2),
                   (-112, 0.25), (-80, 0.19), (-45, 0.10), (-22, 0.03)])],
       ('fan', 'thigh', (-60, -0.08), 0.15), amp=(0.004, 0.005)),
    P_('gracilis', 'adductors',
       [('thigh', band([(-112, -0.04), (-122, 0.08), (-128, 0.2), (-133, 0.32), (-138, 0.38)],
                       [0.009, 0.01, 0.009, 0.008, 0.007]))],
       ('par', 'thigh', 92), amp=(0.003, 0.002)),
    P_('biceps_femoris', 'hamstrings',
       [('thigh', [(125, 0.04), (160, 0.03), (179, 0.04), (179, 0.16), (170, 0.25), (150, 0.32), (128, 0.36),
                   (118, 0.33), (128, 0.2)])],
       ('par', 'thigh', 95), amp=(0.005, 0.005)),
    P_('semitendinosus', 'hamstrings',
       [('thigh', [(-179, 0.04), (-150, 0.03), (-142, 0.12), (-150, 0.22), (-156, 0.30), (-168, 0.33),
                   (-179, 0.26)])],
       ('par', 'thigh', 88), amp=(0.005, 0.005)),
    P_('semimembranosus', 'hamstrings',
       [('thigh', [(-142, 0.12), (-125, 0.17), (-118, 0.30), (-132, 0.355), (-152, 0.34), (-155, 0.22)])],
       ('par', 'thigh', 90), amp=(0.004, 0.004)),
    P_('tibialis_anterior', 'calves',
       [('shin', [(4, 0.04), (30, 0.03), (45, 0.08), (45, 0.20), (35, 0.29), (20, 0.33), (8, 0.30), (4, 0.18)])],
       ('par', 'shin', 92), amp=(0.004, 0.004), groove=0.3, fibw=0.0),
    P_('extensor_digitorum_longus', 'calves',
       [('shin', [(45, 0.06), (66, 0.055), (70, 0.2), (60, 0.35), (46, 0.37), (42, 0.25)])],
       ('par', 'shin', 90), amp=(0.002, 0.002), groove=0.3, fibw=0.2),
    P_('peroneus_longus', 'calves',
       [('shin', [(66, 0.02), (92, 0.0), (112, 0.05), (113, 0.2), (100, 0.33), (85, 0.38), (70, 0.30),
                  (68, 0.15)])],
       ('par', 'shin', 90), amp=(0.003, 0.003), groove=0.35, fibw=0.3),
    P_('gastrocnemius_lateral', 'calves',
       [('shin', [(105, -0.03), (140, -0.045), (179, -0.025), (179, 0.10), (170, 0.17), (150, 0.20),
                  (125, 0.16), (110, 0.08)])],
       ('par', 'shin', 90), amp=(0.006, 0.007)),
    P_('gastrocnemius_medial', 'calves',
       [('shin', [(-179, -0.025), (-140, -0.045), (-105, -0.025), (-95, 0.08), (-108, 0.20), (-140, 0.245),
                  (-165, 0.23), (-179, 0.15)])],
       ('par', 'shin', 90), amp=(0.006, 0.008)),
    P_('soleus_lateral', 'calves',
       [('shin', [(103, 0.08), (125, 0.08), (152, 0.19), (179, 0.21), (179, 0.33), (140, 0.36), (112, 0.34),
                  (104, 0.2)])],
       ('par', 'shin', 90), amp=(0.003, 0.003)),
    P_('soleus_medial', 'calves',
       [('shin', [(-179, 0.21), (-150, 0.245), (-112, 0.2), (-93, 0.08), (-86, 0.15), (-95, 0.32),
                  (-140, 0.36), (-179, 0.34)])],
       ('par', 'shin', 90), amp=(0.003, 0.003)),
]

# knee: patella plate (front of the knee, thigh chart) and patellar ligament (shin chart)
ATLAS += [
    P_('patella', 'knee',
       [('thigh', [(-14, 0.338), (0, 0.332), (14, 0.338), (17, 0.362), (11, 0.392), (0, 0.398), (-11, 0.392),
                   (-17, 0.362)])],
       ('par', 'thigh', 90), amp=(0.0015, 0.0025), groove=0.55, fibw=0.0, w=0.006),
    P_('patellar_ligament', 'knee',
       [('shin', band([(0, -0.012), (0, 0.025), (0, 0.062)], [0.0095, 0.0085, 0.0075]))],
       ('par', 'shin', 90), amp=(0.0008, 0.0006), groove=0.4, fibw=0.0, w=0.004),
]

# superficial ordering: a higher layer overrides lower ones inside its outline (prefix match on the part name)
LAYERS = [
    ('deltoid', 3), ('trapezius', 3), ('pectoralis', 2), ('latissimus', 2), ('serratus', 1), ('rectus_abdominis', 1),
    ('teres_major', 1), ('teres_minor', 2), ('erector', 1), ('sternocleidomastoid', 2), ('biceps_', 1), ('triceps_lateral', 1),
    ('triceps_long', 1), ('brachioradialis', 2), ('extensor_carpi_radialis', 1), ('abductor_pollicis', 2),
    ('pronator', 1), ('anconeus', 1), ('gluteus_maximus', 2), ('gluteus_medius', 1), ('tensor', 2),
    ('sartorius', 3), ('rectus_femoris', 1), ('vastus_medialis', 2), ('gracilis', 1), ('biceps_femoris', 1),
    ('semitendinosus', 1), ('semimembranosus', 0), ('gastrocnemius', 2), ('tibialis', 1), ('peroneus', 1),
    ('patella', 4), ('patellar_ligament', 2),
]
for _p in ATLAS:
    for _k, _l in LAYERS:
        if _p['name'].startswith(_k):
            _p['layer'] = _l
            break

VALID_MIN = {'side': 0.4, 'top': 0.3}

DEFAULT_SEG = {
    'torso': ('torso', 'neck', 'thigh'), 'front': ('torso', 'neck', 'thigh'), 'back': ('torso', 'neck', 'thigh'),
    'side': ('torso', 'thigh'), 'top': ('torso', 'neck'), 'backtop': ('torso', 'neck'), 'fronttop': ('torso', 'neck'),
    'cap': ('arm', 'torso'), 'arm': ('arm', 'forearm'), 'forearm': ('forearm', 'hand'),
    'thigh': ('thigh', 'torso'), 'shin': ('shin', 'thigh', 'foot'), 'neck': ('neck', 'torso', 'head'),
}

# pairs of parts whose common border is a soft groove (factor)
SOFT_PAIRS = {
    ('biceps_long_head', 'biceps_short_head'): 0.25,
    ('triceps_long_head', 'triceps_lateral_head'): 0.6,
    ('triceps_medial_head', 'triceps_long_head'): 0.3,
    ('pectoralis_major_clavicular', 'pectoralis_major_sternal'): 0.25,
    ('deltoid_anterior', 'deltoid_lateral'): 0.6,
    ('deltoid_lateral', 'deltoid_posterior'): 0.6,
    # deltoid against the upper trapezius / arm muscles: softer, so the cap does not read as a pleated pillow
    ('deltoid_anterior', 'trapezius_upper'): 0.55,
    ('deltoid_lateral', 'trapezius_upper'): 0.55,
    ('deltoid_posterior', 'trapezius_upper'): 0.55,
    ('deltoid_lateral', 'biceps_long_head'): 0.7,
    ('deltoid_lateral', 'triceps_lateral_head'): 0.7,
    ('deltoid_anterior', 'biceps_long_head'): 0.7,
    ('deltoid_lateral', 'brachialis'): 0.6,
    ('trapezius_upper', 'trapezius_middle'): 0.3,
    ('trapezius_middle', 'trapezius_lower'): 0.35,
    ('extensor_carpi_radialis', 'brachioradialis'): 0.7,
    ('semitendinosus', 'semimembranosus'): 0.5,
    ('soleus_lateral', 'soleus_medial'): 0.0,
    ('teres_minor', 'infraspinatus'): 0.5,
    ('triceps_tendon', 'triceps_long_head'): 0.5,
    ('triceps_tendon', 'triceps_lateral_head'): 0.5,
    ('adductors', 'gracilis'): 0.6,
}


# ----------------------------------------------------------------------------------------------- compute

FAR = -0.1     # signed distance assigned far outside a part


def _chart_pts(C, chart, pts):
    """Resolve a polygon (list of plain/lifted points or a band dict) into chart coordinates (k,2)."""
    su, sv = C.scale(chart)
    if isinstance(pts, dict):
        c = _chart_pts(C, chart, pts['band'])
        return _band_poly(c, pts['hw'], su, sv)
    out = []
    for p in pts:
        if isinstance(p[0], str):
            q = C.lift(p[0], p[1], p[2])
            u, v, _ = C.coords(chart, q[None], np.array([[0, 0, 1.0]]))
            out.append((float(u[0]), float(v[0])))
        else:
            out.append((float(p[0]), float(p[1])))
    return np.array(out)


def _sides(m):
    Pm = m.P.copy()
    Pm[:, 0] = np.abs(Pm[:, 0])
    Nm = m.N.copy()
    Nm[:, 0] *= np.where(m.P[:, 0] < 0, -1, 1)
    Po = Pm.copy()
    Po[:, 0] *= -1
    No = Nm.copy()
    No[:, 0] *= -1
    return (Pm, Nm), (Po, No)


def compute_arrays(m, atlas=None, verbose=False):
    import time
    t0 = time.time()
    atlas = atlas or ATLAS
    C = Charts(m)
    (Pm, Nm), (Po, No) = _sides(m)
    cc = {}

    def coords(chart, opp):
        k = (chart, opp)
        if k not in cc:
            u, v, val = C.coords(chart, Po if opp else Pm, No if opp else Nm)
            if chart == 'torso' and opp:
                u = np.where(u < -90, u + 360, u)
            su, sv = C.scale(chart)
            cc[k] = (u * su, v * sv, val)
        return cc[k]

    M = len(atlas)
    names = [p['name'] for p in atlas]
    S = np.full((m.n, 2 * M), FAR, np.float32)
    polys = {}
    for i, part in enumerate(atlas):
        for opp in (False, True):
            if opp and not part['opp']:
                continue
            s = np.full(m.n, FAR)
            for shape in part['shapes']:
                chart, pts = shape[0], shape[1]
                zr = shape[2] if len(shape) > 2 else None   # optional (zmin, zmax) gate in mesh z
                su, sv = C.scale(chart)
                poly = _chart_pts(C, chart, pts) * [su, sv]
                poly = catmull(poly, 6)
                polys.setdefault(part['name'], []).append((chart, poly))
                U, V, val = coords(chart, opp)
                lo, hi = poly.min(0) - 0.05, poly.max(0) + 0.05
                cand = (U > lo[0]) & (U < hi[0]) & (V > lo[1]) & (V < hi[1])
                seg = part['seg'] or DEFAULT_SEG[chart]
                g = sum(C.seg[k] for k in seg)
                cand &= g > 0.15
                vmin = VALID_MIN.get(chart, 0.05)
                if chart in C.views:
                    cand &= val > vmin - 0.35
                idx = np.where(cand)[0]
                if len(idx) == 0:
                    continue
                d = poly_sdf(np.stack([U[idx], V[idx]], 1), poly)
                d = np.minimum(d, 0.06 * (g[idx] - 0.4))
                if chart in C.views:
                    d = np.minimum(d, 0.1 * (val[idx] - vmin))
                elif chart == 'cap':
                    d = np.minimum(d, val[idx])
                if zr is not None:
                    zz = Pm[idx, 2]
                    d = np.minimum(d, np.minimum(zz - zr[0], zr[1] - zz))
                s[idx] = np.maximum(s[idx], d)
            gm = m.smooth(m.grad_mag(s), 3)
            s = np.clip(s / np.clip(gm, 0.35, 3.0), -0.1, 0.1)
            S[:, i + M * opp] = s
    # ---- layering: a part on a higher layer overrides lower ones inside its own outline
    layers = np.array([p['layer'] for p in atlas])
    above = np.full(m.n, FAR, np.float32)
    for L in sorted(set(layers), reverse=True):
        cols = np.where(layers == L)[0]
        cols = np.concatenate([cols, cols + M])
        if L != layers.max():
            S[:, cols] = np.minimum(S[:, cols], -above[:, None])
        above = np.maximum(above, S[:, cols].max(axis=1))
    if verbose:
        print('anatomy: fields', round(time.time() - t0, 1), 's')

    # ---- competition
    top1 = np.argmax(S, axis=1)
    s1 = S[np.arange(m.n), top1]
    S2 = S.copy()
    S2[np.arange(m.n), top1] = -1
    top2 = np.argmax(S2, axis=1)
    s2 = S2[np.arange(m.n), top2]
    del S2
    # side-agnostic score: a part's own and mirrored columns are merged before competing
    own = np.maximum(S[:, :M], S[:, M:])
    c1 = np.argmax(own, axis=1)
    o1 = own[np.arange(m.n), c1]
    own[np.arange(m.n), c1] = -1
    o2 = own.max(axis=1)
    own[np.arange(m.n), c1] = o1
    other = np.where(c1[:, None] == np.arange(M)[None, :], o2[:, None], o1[:, None])
    score = np.minimum(own, 0.5 * (own - other)).astype(np.float32)
    del own, other
    lab_m = top1 % M
    label = np.where(s1 > 0, lab_m, -1)
    d_tile = np.where(s1 > 0, np.minimum(s1, 0.5 * (s1 - s2)), -s1)   # distance to own tile border (>= 0)

    # ---- grooves
    gf = np.array([p['groove'] for p in atlas])
    m2 = top2 % M
    pair = np.ones(m.n)
    for (a, b), f in SOFT_PAIRS.items():
        if a in names and b in names:
            ia, ib = names.index(a), names.index(b)
            pair[((lab_m == ia) & (m2 == ib)) | ((lab_m == ib) & (m2 == ia))] = f
    muscle_pair = (s1 > 0) & (s2 > -0.004)
    strength = np.where(muscle_pair, pair * np.minimum(gf[lab_m], gf[m2]), 0.55 * gf[lab_m])
    gw = 0.0032
    groove = strength * (1 - ss(0.0, gw, d_tile))
    # bare skin far from any muscle: no groove
    groove *= (s1 > -0.012)

    # ---- displacement
    disp = np.zeros(m.n)
    fib = np.zeros(m.n)
    fibw = np.zeros(m.n)
    for i, part in enumerate(atlas):
        sel = np.where(label == i)[0]
        if len(sel) == 0:
            continue
        d = d_tile[sel]
        a1, a2 = part['amp']
        dmax = max(np.percentile(d, 98), 0.004)
        w = part['w']
        # rounded dome peaking mid-muscle (no plateau from the groove shoulder on): a short groove-wall rise
        # (35 % of a1) plus a sine^0.75 belly over the whole tile depth
        dome = np.sin(0.5 * np.pi * np.minimum(d / dmax, 1)) ** 0.75
        h = 0.35 * a1 * (1 - (1 - np.minimum(d / w, 1)) ** 2) + (0.65 * a1 + a2) * dome
        disp[sel] = h
        fibw[sel] = ss(0.0012, 0.007, d) * part['fibw']
        kind = part['fib'][0]
        chart = part['fib'][1]
        opp_side = top1[sel] >= M
        for o in (False, True):
            ss_ = sel[opp_side == o]
            if len(ss_) == 0:
                continue
            U, V, _ = coords(chart, o)
            U, V = U[ss_], V[ss_]
            if kind == 'par':
                a = math.radians(part['fib'][2])
                fib[ss_] = -U * math.sin(a) + V * math.cos(a)
            else:
                su, sv = C.scale(chart)
                pt = part['fib'][2]
                if isinstance(pt[0], str):
                    q = C.lift(*pt)
                    uu, vv, _ = C.coords(chart, q[None], np.array([[0, 0, 1.0]]))
                    pt = (uu[0], vv[0])
                pu, pv = pt[0] * su, pt[1] * sv
                if o and chart in ('front', 'back'):
                    pu = -pu
                if o and chart == 'torso':
                    pu = (360 * su - pu) if pu > 90 * su else -pu
                du, dv = U - pu, V - pv
                ref = np.array([du.mean(), dv.mean()])
                ref /= np.linalg.norm(ref) + 1e-12
                ang = np.arctan2(ref[0] * dv - ref[1] * du, ref[0] * du + ref[1] * dv)
                fib[ss_] = part['fib'][3] * ang
    disp = m.smooth(disp, 2, 0.5)
    # soft ceiling: keep relief within the 3-10 mm style range without flattening the bellies
    knee_, room = 0.007, 0.003
    disp = np.where(disp > knee_, knee_ + room * np.tanh((disp - knee_) / room), disp)

    # ---- crisp groove fields: colour the adjacency graph of (part, physical side) tiles (+ bare skin) and store
    # signed tile distances per colour bit; every tile border is a linear zero crossing of at least one field.
    phys = (top1 >= M) ^ (m.P[:, 0] < 0)
    node = np.where(label >= 0, lab_m + M * phys, 2 * M)
    a, b = node[m.E[:, 0]], node[m.E[:, 1]]
    dif = a != b
    adj = {}
    for x, y in set(zip(a[dif].tolist(), b[dif].tolist())):
        adj.setdefault(x, set()).add(y)
        adj.setdefault(y, set()).add(x)
    colour = {}
    for nd in sorted(adj, key=lambda k: -len(adj[k])):
        used = {colour[o] for o in adj[nd] if o in colour}
        colour[nd] = next(c for c in range(64) if c not in used)
    ncol = max(colour.values()) + 1 if colour else 1
    nbits = max(1, int(math.ceil(math.log2(max(ncol, 2)))))
    cv = np.array([colour.get(k, 0) for k in range(2 * M + 1)])[node]
    gsd = np.stack([np.where((cv >> bit) & 1, d_tile, -d_tile) for bit in range(nbits)], 1).astype(np.float32)
    if verbose:
        print('anatomy: done', round(time.time() - t0, 1), 's')
    return {
        'names': names,
        'key_of': {p['name']: p['key'] for p in atlas},
        'score': score,
        'label': label.astype(np.int32),
        'groove': groove.astype(np.float32),
        'gsd': gsd,
        'gstr': (strength * (s1 > -0.012)).astype(np.float32),
        'disp': disp.astype(np.float32),
        'fib': fib.astype(np.float32),
        'fibw': fibw.astype(np.float32),
        's_all': S,
        'bridge': np.array([p['bridge'] for p in atlas]),
        'polys': polys,
    }


def compute(body, rig, verbose=False):
    """Muscle map for body_v2.build() (rest pose, before posing).  See the module docstring / README in the
    final report for the returned fields."""
    return compute_arrays(mesh_from_blender(body, rig), verbose=verbose)


def highlight(result, primary_keys, secondary_keys=()):
    """Per-vertex signed fields (hp, hs): > 0 inside the union of the muscles whose app key is in primary_keys
    (resp. secondary_keys), 0 exactly on the outline, < 0 outside.  Primary wins over secondary."""
    names = result['names']
    key_of = result['key_of']
    S = result['s_all']
    M = len(names)
    primary_keys = set(primary_keys)
    secondary_keys = set(secondary_keys) - primary_keys

    def union_field(keys):
        idx = [i for i, n in enumerate(names) if key_of[n] in keys]
        if not idx:
            return np.full(S.shape[0], FAR, np.float32)
        cols = idx + [i + M for i in idx]
        mask = np.zeros(2 * M, bool)
        mask[cols] = True
        sU = S[:, mask].max(axis=1)
        # bridge the narrow midline gap between a part and its own mirror image (e.g. linea alba)
        for i in idx:
            if result['bridge'][i]:
                sU = np.maximum(sU, 0.5 * (S[:, i] + S[:, i + M]) + 0.0065)
        sN = S[:, ~mask].max(axis=1)
        return np.minimum(sU, 0.5 * (sU - sN)).astype(np.float32)

    hp = union_field(primary_keys)
    hs = union_field(secondary_keys)
    hs = np.minimum(hs, -hp)
    return hp, hs
