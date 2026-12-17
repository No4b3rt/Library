"""Full-res crop pairs (Hevy scaled to 1350 h | ours 1080x1350 composite). python3 pair_crops_v3.py OURS.png OUTPREFIX"""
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
R = _R3D + '/'
o = Image.open(sys.argv[1]).convert('RGB').resize((1080, 1350), Image.LANCZOS)
h = Image.open(R + 'ref/hevy_crop.png').convert('RGB'); h = h.resize((round(h.width * 1350 / h.height), 1350), Image.LANCZOS)
# (hevy box, ours box) at 1350 px height
boxes = dict(upper=((250, 200, 750, 800), (300, 240, 800, 840)),
             arms=((150, 0, 650, 500), (230, 40, 730, 540)),
             legs=((200, 700, 700, 1350), (480, 750, 980, 1350)))
for k, (hb, ob) in boxes.items():
    a, b = h.crop(hb), o.crop(ob)
    p = Image.new('RGB', (a.width + b.width + 10, max(a.height, b.height)), 'white')
    p.paste(a, (0, 0)); p.paste(b, (a.width + 10, 0)); p.save(sys.argv[2] + '_' + k + '.png')
