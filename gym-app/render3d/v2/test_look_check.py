"""Numeric STYLE_SPEC checks on composited renders (system python3 + PIL + numpy).
Usage: python3 v2/test_look_check.py out/v2/look/<tag>_full.png [more.png ...]
Uses the matching *_raw.png (RGBA) next to it for the subject alpha."""
import sys

import numpy as np
from PIL import Image


def check(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.int32)
    raw_p = path.replace('.png', '_raw.png')
    try:
        raw = np.asarray(Image.open(raw_p).convert('RGBA'))
        if raw.shape[:2] != im.shape[:2]:
            raw = np.asarray(Image.open(raw_p).convert('RGBA').resize(im.shape[1::-1], Image.LANCZOS))
        alpha = raw[..., 3]
    except FileNotFoundError:
        alpha = (np.abs(im - 241).sum(axis=2) > 6).astype(np.uint8) * 255
    H, W = alpha.shape
    R, G, B = im[..., 0], im[..., 1], im[..., 2]
    res = {}
    corners = np.concatenate([im[:4, :4].reshape(-1, 3), im[:4, -4:].reshape(-1, 3), im[-4:, :4].reshape(-1, 3),
                              im[-4:, -4:].reshape(-1, 3)])
    res['bg_corner_min_max'] = (int(corners.min()), int(corners.max()))
    solid = alpha >= 250
    orange = solid & (R - G > 60) & (R > 150)
    chroma = np.maximum(np.abs(R - G), np.abs(G - B))
    grey = solid & (chroma <= 12) & ~orange
    lum = (R + G + B) / 3.0
    gl = lum[grey]
    if gl.size:
        res['skin_p2_p50_p95_p99'] = tuple(int(np.percentile(gl, q)) for q in (2, 50, 95, 99))
        res['skin_frac_ge225'] = round(float((gl >= 225).mean()), 3)
        res['skin_frac_160_210'] = round(float(((gl >= 160) & (gl <= 210)).mean()), 3)
        res['skin_frac_le110'] = round(float((gl <= 110).mean()), 3)
        ch = chroma[grey & (lum > 60)]
        res['grey_chroma_p50_p99'] = (int(np.percentile(ch, 50)), int(np.percentile(ch, 99)))
        bright = grey & (lum > 120)
        res['grey_R-B_p50_p99_bright'] = (int(np.percentile(np.abs(R - B)[bright], 50)),
                                          int(np.percentile(np.abs(R - B)[bright], 99)))
    res['orange_px'] = int(orange.sum())
    if orange.sum():
        o = im[orange]
        ol = o.mean(axis=1)
        res['orange_median'] = tuple(int(x) for x in np.median(o, axis=0))
        res['orange_lit_p95'] = tuple(int(x) for x in o[ol >= np.percentile(ol, 95)].mean(axis=0))
        res['orange_dark_p5'] = tuple(int(x) for x in o[ol <= np.percentile(ol, 5)].mean(axis=0))
        # edge width estimate: transitional pixels (R-G between 20% and 80% of the local orange R-G)
        rg = (R - G).astype(np.float32)
        full = np.median(rg[orange])
        trans = solid & (rg > 0.2 * full) & (rg < 0.8 * full) & (R > 120)
        on = orange
        border = on & ~(np.roll(on, 1, 0) & np.roll(on, -1, 0) & np.roll(on, 1, 1) & np.roll(on, -1, 1))
        res['edge_width_px~'] = round(float(trans.sum()) / max(1, border.sum()), 2)
    ys, xs = np.nonzero(alpha > 10)
    if ys.size:
        res['bbox_h_frac'] = round((ys.max() - ys.min() + 1) / H, 3)
        res['bbox_w_frac'] = round((xs.max() - xs.min() + 1) / W, 3)
    return res


if __name__ == '__main__':
    for p in sys.argv[1:]:
        print(p)
        for k, v in check(p).items():
            print('  ', k, v)
