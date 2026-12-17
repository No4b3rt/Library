"""3D orthographic splat view of the rest mesh with the iso-lines of a chart drawn on it (system python).
usage: python3 test_anatomy_iso.py chart az el cx cy half name [du dv]"""
import os
import sys
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import anatomy as A
from test_anatomy_unwrap import mesh, OUT


def iso_view(chart, az, el, target, half, name, du=None, dv=0.01, pxm=1400, colors=None, extra=None):
    m = mesh()
    C = A.Charts(m)
    Pm = m.P.copy(); Pm[:, 0] = np.abs(Pm[:, 0])
    Nm = m.N.copy(); Nm[:, 0] *= np.sign(m.P[:, 0] + 1e-12)
    cam, right, up = A.view_basis(az, el)
    uu, vv, dep = m.P @ right, m.P @ up, m.P @ cam
    cx, cy = np.asarray(target) @ right, np.asarray(target) @ up
    W = int(2 * half * pxm)
    px = ((uu - (cx - half)) * pxm).astype(int)
    py = (((cy + half) - vv) * pxm).astype(int)
    rr = max(1, int(pxm * 0.0013))
    ok = (px >= rr) & (px < W - rr) & (py >= rr) & (py < W - rr) & (m.N @ cam > -0.2)
    L = cam + 0.4 * up + 0.3 * right
    L /= np.linalg.norm(L)
    sh = np.clip(m.N @ L, 0, 1) * 0.75 + 0.25
    if colors is not None:
        col = colors * sh[:, None]
    else:
        col = np.stack([sh] * 3, 1) * 230
    if chart:
        u, v, valid = C.coords(chart, Pm, Nm)
        su, sv = C.scale(chart)
        du = du or (10 if (chart in C.cyl or chart in ('torso', 'cap')) else 0.01)
        # line where the coordinate crosses a multiple of the step: use a width in metres
        g = C.m.grad_mag(u * su)
        wu = np.abs(((u / du + 0.5) % 1) - 0.5) * du * su / np.maximum(m.grad_mag(u * su) * 1, 1e-3)
        wv = np.abs(((v / dv + 0.5) % 1) - 0.5) * dv * sv / np.maximum(m.grad_mag(v * sv), 1e-3)
        ku = np.round(u / du).astype(int)
        kv = np.round(v / dv).astype(int)
        lw = 0.0016
        ok_c = valid > 0
        for k, w, base in ((ku, wu, np.array([230, 40, 40])), (kv, wv, np.array([40, 80, 240]))):
            on = (w < lw * np.where(k % 5 == 0, 1.8, 1.0)) & ok_c
            c = np.where((k % 5 == 0)[:, None], base, base * 0.5 + 100)
            col = np.where(on[:, None], c, col)
    if extra is not None:
        col = extra(col)
    img = np.full((W * W, 3), 80, np.uint8)
    ii = np.where(ok)[0]
    pix, dd, cc = [], [], []
    for dx in range(-rr, rr + 1):
        for dy in range(-rr, rr + 1):
            pix.append((py[ii] + dy) * W + px[ii] + dx)
            dd.append(dep[ii] - 1e-4 * (abs(dx) + abs(dy)))
            cc.append(ii)
    pix, dd, cc = np.concatenate(pix), np.concatenate(dd), np.concatenate(cc)
    o = np.argsort(dd)
    img[pix[o]] = np.clip(col[cc[o]], 0, 255).astype(np.uint8)
    im = Image.fromarray(img.reshape(W, W, 3))
    if chart:
        # print labels of major lines at a few places
        dr = ImageDraw.Draw(im)
        vis = ii[(valid[ii] > 0)]
        for k, arr, cl, step in ((ku, u, (255, 90, 90), du * 5), (kv, v, (120, 160, 255), dv * 5)):
            lab = {}
            for i in vis[::7]:
                if k[i] % 5 == 0 and abs(arr[i] - k[i] * (step / 5)) < (step / 5) * 0.06:
                    lab.setdefault(k[i], []).append(i)
            for kk, idx in lab.items():
                for j in idx[:: max(1, len(idx) // 3)][:3]:
                    dr.text((px[j] + 3, py[j] - 10), f'{kk*step/5:g}', fill=cl)
    im.save(os.path.join(OUT, name + '.png'))
    return im


if __name__ == '__main__':
    chart = sys.argv[1] if sys.argv[1] != '-' else None
    az, el, tx, ty, tz, half = [float(a) for a in sys.argv[2:8]]
    du = float(sys.argv[9]) if len(sys.argv) > 9 else None
    dv = float(sys.argv[10]) if len(sys.argv) > 10 else 0.01
    iso_view(chart, az, el, (tx, ty, tz), half, sys.argv[8], du, dv)
