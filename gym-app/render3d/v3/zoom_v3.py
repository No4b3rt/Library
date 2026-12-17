"""Zoom crops (ref + ours...) of the same frame box. python3 zoom_v3.py OUT x0 y0 x1 y1 A.png [B.png ...] (660x1050 frames)"""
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
from PIL import Image
REF = _R3D + '/ref/hevy_crop.png'
out = sys.argv[1]; x0, y0, x1, y1 = map(int, sys.argv[2:6])
ref = Image.open(REF).convert('RGB'); ref = ref.resize((round(ref.width * 1050 / ref.height), 1050), Image.LANCZOS)
ims = [ref.crop((x0 - 30, y0 - 30, x1 - 30, y1 - 30))] + [Image.open(p).convert('RGB').crop((x0, y0, x1, y1)) for p in sys.argv[6:]]
w, h = x1 - x0, y1 - y0
c = Image.new('RGB', (len(ims) * (w + 8), h), 'white')
for i, im in enumerate(ims):
    c.paste(im, (i * (w + 8), 0))
c = c.resize((c.width * 2, c.height * 2), Image.LANCZOS); c.save(out); print(out, c.size)
