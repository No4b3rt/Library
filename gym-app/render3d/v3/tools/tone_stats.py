"""Tone / detail stats of composited stills vs the Hevy reference, at a matched subject height (509 px).
Upper-body band (25-60 % of the subject bbox), skin = low-chroma pixels; grad = luminance gradient (detail).
System python (numpy + Pillow): python v3/tools/tone_stats.py ref/hevy_crop.png out/sample/v3/stills/*_k100.png"""
import sys

import numpy as np
from PIL import Image

def lum(a): return 0.2126*a[...,0]+0.7152*a[...,1]+0.0722*a[...,2]
def stats(p, y0f=0.25, y1f=0.60):
    im = Image.open(p).convert('RGB')
    a0 = np.asarray(im).astype(float); bg0 = a0[:8,:8].reshape(-1,3).mean(0)
    ys0 = np.nonzero((np.abs(a0-bg0).max(2) > 6).any(1))[0]; h0 = ys0.max()-ys0.min()
    s = 509.0/h0
    if abs(s-1) > 0.02: im = im.resize((round(im.width*s), round(im.height*s)), Image.LANCZOS)
    a = np.asarray(im).astype(float)
    bg = np.median(a[:8, :8].reshape(-1,3), 0)
    L = lum(a); ch = np.abs(a[...,0]-a[...,2])
    subj = np.abs(a - bg).max(2) > 6
    ys, xs = np.nonzero(subj); y0, y1 = ys.min(), ys.max(); H = y1-y0
    band = np.zeros_like(subj); band[int(y0+y0f*H):int(y0+y1f*H)] = True
    skin = subj & band & (ch < 18) & (L > 35)
    v = L[skin]
    gy, gx = np.gradient(L); g = np.hypot(gx, gy)[skin]   # normalise to ref scale
    org = subj & (a[...,0]-a[...,1] > 50)
    o = a[org]
    print('%-40s bg %s  H %d | skin p5 %3.0f p25 %3.0f p50 %3.0f p75 %3.0f p95 %3.0f | <110 %4.1f%% >215 %4.1f%% | grad p50 %4.1f p90 %4.1f | orange med %s' % (
        p.replace('\\','/').split('/')[-1][:40], bg.astype(int), H, *np.percentile(v,[5,25,50,75,95]), 100*np.mean(v<110), 100*np.mean(v>215),
        np.median(g), np.percentile(g,90), np.median(o,0).astype(int) if len(o) else None))
for p in sys.argv[1:]: stats(p)
