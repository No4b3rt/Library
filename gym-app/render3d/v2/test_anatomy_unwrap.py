"""Unwrapped chart images (system python) with grid + optional muscle outlines, used to draw the muscle polygons.
usage: python3 test_anatomy_unwrap.py chart u0 u1 v0 v1 [segment] """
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
import os
import sys
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import anatomy as A

OUT = _R3D + '/out/v2/anatomy/charts'
_M = None


def mesh():
    global _M
    if _M is None:
        _M = A.mesh_from_npz(_R3D + '/out/v2/anatomy/rest.npz')
    return _M


def unwrap(chart, u0, u1, v0, v1, seg=None, colors=None, outlines=(), name=None, width=900, gridu=None, gridv=None, sel=None):
    m = mesh()
    C = A.Charts(m)
    left = m.P[:, 0] >= 0
    u, v, valid = C.coords(chart, m.P, m.N)
    su, sv = C.scale(chart)
    # keep the image metric: px per metre equal on both axes
    Wm, Hm = (u1 - u0) * su, (v1 - v0) * sv
    pxm = width / Wm
    H = int(Hm * pxm)
    W = width
    ok = left & (valid > (0.0 if chart == 'cap' else 0.05)) & (u >= u0) & (u <= u1) & (v >= v0) & (v <= v1)
    if seg is not None:
        ok &= sum(C.seg[s] for s in seg) > 0.3
    if sel is not None:
        ok &= sel
    if chart == 'cap':
        ok &= (C.seg['head'] + C.seg['forearm'] + C.seg['hand']) < 0.3
    if chart == 'torso' or chart in C.views:
        ok &= (C.seg['arm'] + C.seg['forearm'] + C.seg['hand']) < 0.5
    if chart in C.views:
        cam, _, _ = A.view_basis(*C.views[chart])
        dep = m.P @ cam
        L = cam + 0.35 * np.array([0, 0, 1.0]) + 0.3 * np.cross(np.array([0, 0, 1.0]), cam)
    else:
        a = C.cyl[chart][0] if chart in C.cyl else (C.cap_center if chart == 'cap' else np.array([0, C.yc, 0]))
        dep = np.linalg.norm((m.P - a)[:, :2] if chart == 'torso' else (m.P - a), axis=1)
        L = None
    if L is None:
        # light from the outward radial direction, tilted up
        if chart == 'torso':
            rad = m.P.copy(); rad[:, 1] -= C.yc; rad[:, 2] = 0
        elif chart == 'cap':
            rad = m.P - C.cap_center
        else:
            a, b, _, _ = C.cyl[chart]
            ax = (b - a) / np.linalg.norm(b - a)
            rel = m.P - a
            rad = rel - np.outer(rel @ ax, ax)
        rad /= np.linalg.norm(rad, axis=1, keepdims=True) + 1e-9
        sh = np.clip(np.sum(m.N * rad, 1), 0, 1) ** 3
        sh = 0.6 * sh + 0.4 * np.clip(m.N[:, 2] * 0.5 + 0.5, 0, 1)
    else:
        L = L / np.linalg.norm(L)
        sh = np.clip(m.N @ L, 0, 1)
    if colors is None:
        col = np.stack([sh] * 3, 1) * 215 + 30
    else:
        col = colors * (0.35 + 0.65 * sh[:, None])
    px = ((u - u0) * su * pxm).astype(int)
    py = ((v1 - v) * sv * pxm).astype(int)
    img = np.full((H * W, 3), 70, np.uint8)
    rr = max(1, int(pxm * 0.0042))
    ii = np.where(ok & (px >= rr) & (px < W - rr) & (py >= rr) & (py < H - rr))[0]
    pix, dd, cc = [], [], []
    for dx in range(-rr, rr + 1):
        for dy in range(-rr, rr + 1):
            pix.append((py[ii] + dy) * W + px[ii] + dx)
            dd.append(dep[ii] - 1e-4 * (abs(dx) + abs(dy)))
            cc.append(ii)
    pix, dd, cc = np.concatenate(pix), np.concatenate(dd), np.concatenate(cc)
    o = np.argsort(dd)
    img[pix[o]] = np.clip(col[cc[o]], 0, 255).astype(np.uint8)
    im = Image.fromarray(img.reshape(H, W, 3))
    dr = ImageDraw.Draw(im)
    gu = gridu or (10 if chart in C.cyl or chart in ('torso', 'cap') else 0.01)
    gv = gridv or 0.01
    k0 = int(np.floor(u0 / gu))
    for k in range(k0, int(np.ceil(u1 / gu)) + 1):
        x = (k * gu - u0) * su * pxm
        c = (255, 70, 70) if k % 10 == 0 else ((255, 200, 0) if k % 5 == 0 else (110, 110, 150))
        dr.line([(x, 0), (x, H)], fill=c, width=1)
        if k % 5 == 0 or (chart in C.cyl or chart in ('torso', 'cap')):
            dr.text((x + 2, 2), f'{k*gu:g}', fill=c)
    for k in range(int(np.floor(v0 / gv)), int(np.ceil(v1 / gv)) + 1):
        y = (v1 - k * gv) * sv * pxm
        c = (255, 70, 70) if k % 10 == 0 else ((255, 200, 0) if k % 5 == 0 else (110, 110, 150))
        dr.line([(0, y), (W, y)], fill=c, width=1)
        if k % 5 == 0:
            dr.text((2, y + 2), f'{k*gv:.2f}', fill=c)
    for poly, c in outlines:
        q = [((pu - u0) * su * pxm, (v1 - pv) * sv * pxm) for pu, pv in poly]
        dr.line(q + [q[0]], fill=c, width=2)
    im.save(os.path.join(OUT, (name or chart) + '.png'))
    return im


if __name__ == '__main__':
    chart = sys.argv[1]
    u0, u1, v0, v1 = [float(x) for x in sys.argv[2:6]]
    seg = sys.argv[6].split(',') if len(sys.argv) > 6 and sys.argv[6] != '-' else None
    name = sys.argv[7] if len(sys.argv) > 7 else None
    unwrap(chart, u0, u1, v0, v1, seg, name=name)
