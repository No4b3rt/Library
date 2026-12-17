"""System-python viewer: orthographic splat views of the rest mesh with a metric grid, to design muscle outlines.
usage: python3 test_anatomy_view.py az el [cx cz half] name"""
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
import sys, os
import numpy as np
from PIL import Image, ImageDraw
OUT = _R3D + '/out/v2/anatomy/charts'
d = np.load(_R3D + '/out/v2/anatomy/rest.npz')
P, N = d['P'], d['N']


def view_basis(az, el):
    a, e = np.radians(az), np.radians(el)
    # view dir from camera toward body; az=0 -> camera at -y (front), az=90 -> camera at +x (left side)
    cam = np.array([np.sin(a) * np.cos(e), -np.cos(a) * np.cos(e), np.sin(e)])
    right = np.cross(np.array([0, 0, 1.0]), cam); right /= np.linalg.norm(right)
    # for front (cam=-y): right = z x -y = +x ... image right = character left. ok
    up = np.cross(cam, right)
    return cam, right, up


def render(az, el, cx, cy, half, name, labels=None, pxm=1000, sel=None):
    cam, right, up = view_basis(az, el)
    u, v, dep = P @ right, P @ up, P @ cam
    W = int(2 * half * pxm)
    px = ((u - (cx - half)) * pxm).astype(int)
    py = (((cy + half) - v) * pxm).astype(int)
    ok = (px >= 4) & (px < W - 5) & (py >= 4) & (py < W - 5)
    if sel is not None:
        ok &= sel
    L = np.array([0.4, -0.7, 0.6]); L = L / np.linalg.norm(L)
    sh = np.clip(N @ (0.5 * cam + 0.5 * L / 1), 0, 1)
    if labels is None:
        col = (np.stack([sh, sh, sh], 1) * 200 + 40)
    else:
        col = labels * (0.45 + 0.55 * sh[:, None])
    img = np.full((W * W, 3), 90, np.uint8)
    ii = np.where(ok)[0]
    rr = max(1, int(pxm * 0.0035))
    pix, dd, cc = [], [], []
    for dx in range(-rr, rr + 1):
        for dy in range(-rr, rr + 1):
            pix.append((py[ii] + dy) * W + px[ii] + dx)
            dd.append(dep[ii] - 1e-4 * (abs(dx) + abs(dy)))
            cc.append(ii)
    pix, dd, cc = np.concatenate(pix), np.concatenate(dd), np.concatenate(cc)
    o = np.argsort(dd)
    img[pix[o]] = col[cc[o]].astype(np.uint8)
    img = img.reshape(W, W, 3)
    im = Image.fromarray(img)
    dr = ImageDraw.Draw(im)
    step = 0.01
    for k in range(int((cx - half) / step) - 1, int((cx + half) / step) + 2):
        x = int((k * step - (cx - half)) * pxm)
        c = (255, 60, 60) if k % 10 == 0 else ((255, 200, 0) if k % 5 == 0 else (120, 120, 160))
        if k % 5 == 0 or pxm >= 1500:
            dr.line([(x, 0), (x, W)], fill=c, width=1)
        if k % 5 == 0:
            dr.text((x + 2, 2), f'{k*step:.2f}', fill=c)
    for k in range(int((cy - half) / step) - 1, int((cy + half) / step) + 2):
        y = int(((cy + half) - k * step) * pxm)
        c = (255, 60, 60) if k % 10 == 0 else ((255, 200, 0) if k % 5 == 0 else (120, 120, 160))
        if k % 5 == 0 or pxm >= 1500:
            dr.line([(0, y), (W, y)], fill=c, width=1)
        if k % 5 == 0:
            dr.text((2, y + 2), f'{k*step:.2f}', fill=c)
    im.save(os.path.join(OUT, name + '.png'))


if __name__ == '__main__':
    az, el, cx, cy, half = [float(a) for a in sys.argv[1:6]]
    pxm = float(sys.argv[7]) if len(sys.argv) > 7 else 1000
    render(az, el, cx, cy, half, sys.argv[6], pxm=pxm)
