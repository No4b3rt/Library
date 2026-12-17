"""Metrics on a composited press still (system python3 + PIL): orange pixel counts (primary = saturated,
secondary = the paler same-hue tint), skin tone percentiles. Usage: python3 render_press_verify.py PNG"""
import sys

import numpy as np
from PIL import Image


def run(png, has_secondary=True):
    a = np.asarray(Image.open(png).convert('RGB')).astype(np.int32)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    bg = (np.abs(a - 241).max(-1) <= 2)
    orange = (R - G > 60) & (R > 120)
    # primary: G/R low (~0.27-0.55), secondary tint has a higher G/R ratio at the same lightness
    ratio = G / np.maximum(R, 1)
    if has_secondary:
        prim = orange & (ratio < 0.50)
        sec = orange & (ratio >= 0.50)
    else:  # hero without a secondary: every orange pixel is the primary
        prim = orange
        sec = np.zeros_like(orange)
    grey = (~bg) & (np.abs(R - G) <= 6) & (np.abs(G - B) <= 6) & (R > 25)
    skin = grey & (R > 70)
    v = R[skin]
    prim_v = R[prim]
    out = dict(png=png, prim_px=int(prim.sum()), sec_px=int(sec.sum()),
               prim_med=[int(np.median(c[prim])) for c in (R, G, B)] if prim.any() else None,
               prim_p10_R=int(np.percentile(prim_v, 10)) if prim.any() else None,
               skin_p2=int(np.percentile(R[grey], 2)), skin_p75=int(np.percentile(v, 75)),
               skin_p95=int(np.percentile(v, 95)),
               bg_corner=[int(x) for x in a[2, 2]])
    out['primary_gt_secondary'] = out['prim_px'] > out['sec_px']
    print('[verify]', out, flush=True)
    return out


if __name__ == '__main__':
    for p in sys.argv[1:]:
        run(p)
