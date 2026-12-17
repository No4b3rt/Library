"""Crop the same band of each subject (fractions of its bbox height) at equal height, side by side.
python v3/tools/zoom_band.py OUT.png 0.28 0.62 ref/hevy_crop.png ours1.png ours2.png"""
import sys

import numpy as np
from PIL import Image

# zoom.py OUT y0f y1f img1 img2 ... : crops the band [y0f,y1f] of each subject bbox, same height 600
out, y0f, y1f, paths = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4:]
tiles = []
for p in paths:
    im = Image.open(p).convert('RGB'); a = np.asarray(im).astype(float)
    bg = a[:8,:8].reshape(-1,3).mean(0); m = np.abs(a-bg).max(2) > 6
    ys, xs = np.nonzero(m); y0, y1 = ys.min(), ys.max(); H = y1-y0
    cy0, cy1 = int(y0+y0f*H), int(y0+y1f*H)
    cols = np.nonzero(m[cy0:cy1].any(0))[0]
    c = im.crop((cols.min(), cy0, cols.max()+1, cy1))
    c = c.resize((round(c.width*600/c.height), 600), Image.LANCZOS); tiles.append(c)
W = sum(t.width for t in tiles) + 10*(len(tiles)+1)
cv = Image.new('RGB', (W, 620), (200,200,200)); x = 10
for t in tiles: cv.paste(t, (x,10)); x += t.width+10
cv.save(out); print(out, cv.size)
