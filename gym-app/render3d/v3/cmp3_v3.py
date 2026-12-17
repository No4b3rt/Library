"""ref | ours... side by side at equal height. python3 cmp3_v3.py OUT A.png B.png ... (ref first automatically)"""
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
ims = [Image.open(p).convert('RGB') for p in [REF] + sys.argv[2:]]
H = max(i.height for i in ims[1:])
ims = [i.resize((round(i.width * H / i.height), H), Image.LANCZOS) for i in ims]
W = sum(i.width for i in ims) + 16 * (len(ims) - 1)
c = Image.new('RGB', (W, H), (255, 255, 255)); x = 0
for i in ims:
    c.paste(i, (x, 0)); x += i.width + 16
c.save(sys.argv[1]); print(sys.argv[1], c.size)
