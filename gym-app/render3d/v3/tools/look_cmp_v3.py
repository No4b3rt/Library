"""Tone stats of a v3 look test vs the Hevy crop (same regions as v3/lookdiag/stats.py) + side-by-side image.
python3 look_cmp_v3.py RAW_RGBA.png COMPOSITED.png OUT_PREFIX"""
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
import sys
import numpy as np
from PIL import Image
R = _R3D + '/'
ref = np.array(Image.open(R + 'ref/hevy_crop.png').convert('RGB')).astype(float)
raw = Image.open(sys.argv[1]).resize((1080, 1350), Image.LANCZOS)
raw = np.array(raw).astype(float)
ours, oa = raw[..., :3], raw[..., 3]
def lum(a): return 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
regs_ref = dict(torso=(320, 420, 440, 640), uarmL=(240, 200, 300, 370), uarmR=(420, 200, 490, 330), forearmL=(245, 110, 300, 200),
                shin=(330, 780, 410, 990), thighFar=(450, 650, 600, 735), face=(345, 290, 410, 390))
regs_our = dict(torso=(400, 600, 650, 800), uarmL=(310, 330, 410, 560), uarmR=(570, 280, 660, 460), forearmL=(300, 140, 370, 330),
                shin=(500, 1000, 640, 1280), thighFar=(650, 820, 830, 900), face=(460, 400, 570, 540))
def med9(L):
    from PIL import ImageFilter
    return np.array(Image.fromarray(np.clip(L, 0, 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(9))).astype(float)
def stats(img, box, alpha=None, bgthr=None, scale=1.0):
    x0, y0, x1, y1 = box; a = img[y0:y1, x0:x1]; L = lum(a)
    m = (a[..., 0] - a[..., 2]) < 20
    if alpha is not None: m &= alpha[y0:y1, x0:x1] > 250
    if bgthr is not None: m &= L < bgthr
    v = L[m]; p = np.percentile(v, [2, 10, 25, 50, 75, 90, 98])
    res = (med9(L) - L)[m]
    return p, np.mean(v < 110) * 100, np.mean(v > 215) * 100, np.mean(v >= 253) * 100, np.mean(res > 40) * 100, np.mean(res > 20) * 100
print('region   who   p2 p10 p25 p50 p75 p90 p98 | <110  >215 clip | line>40 >20')
allr, allo = [], []
for k in regs_ref:
    for nm, img, box, al, bt in (('HEVY', ref, regs_ref[k], None, 249), ('OURS', ours, regs_our[k], oa, None)):
        p, dk, br, cl, l40, l20 = stats(img, box, al, bt)
        print('%-8s %s ' % (k, nm) + ' '.join('%3.0f' % x for x in p) + ' | %4.1f %4.1f %4.1f | %4.1f %4.1f' % (dk, br, cl, l40, l20))
for nm, img in (('HEVY', ref), ('OURS', ours)):
    m = (img[..., 0] - img[..., 2] > 70) & (img[..., 0] > 120)
    if nm == 'OURS': m &= oa > 250
    v = img[m]; L = lum(v); o = np.argsort(L); n = len(o)
    print(nm, 'orange px', n, 'lit95', v[o[int(.95 * n)]].round(), 'mid', np.median(v, 0).round(), 'dark10', v[o[int(.1 * n)]].round(), 'p2', v[o[int(.02 * n)]].round())
# side by side: hevy crop scaled to 1350 high next to our composite at 1350
comp = Image.open(sys.argv[2]).convert('RGB').resize((1080, 1350), Image.LANCZOS)
h = Image.open(R + 'ref/hevy_crop.png').convert('RGB'); h = h.resize((round(h.width * 1350 / h.height), 1350), Image.LANCZOS)
sb = Image.new('RGB', (h.width + 1080, 1350), 'white'); sb.paste(h, (0, 0)); sb.paste(comp, (h.width, 0))
sb.resize((sb.width // 2, 675), Image.LANCZOS).save(sys.argv[3] + '_cmp.png')
# torso/head zoom pair: hevy (x 250-520, y 250-650 at 1050 h) vs ours (raw coords x 1080 scale)
hz = Image.open(R + 'ref/hevy_crop.png').convert('RGB').crop((230, 150, 530, 650)).resize((420, 700), Image.LANCZOS)
oz = comp.crop((330, 230, 760, 950)).resize((420, 700), Image.LANCZOS)
pz = Image.new('RGB', (850, 700), 'white'); pz.paste(hz, (0, 0)); pz.paste(oz, (430, 0)); pz.save(sys.argv[3] + '_zoom.png')
