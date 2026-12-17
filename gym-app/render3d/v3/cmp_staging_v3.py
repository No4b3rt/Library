"""Side-by-side: Hevy reference + probe frames (same height). usage: python3 cmp_staging_v3.py out.png a.png b.png ..."""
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
H = 600
ims = [Image.open(_R3D + '/ref/hevy_crop.png').convert('RGB')]
ims += [Image.open(p).convert('RGB') for p in sys.argv[2:]]
ims = [i.resize((int(i.width * H / i.height), H), Image.LANCZOS) for i in ims]
out = Image.new('RGB', (sum(i.width for i in ims) + 6 * len(ims), H), 'white')
x = 0
for i in ims:
    out.paste(i, (x, 0)); x += i.width + 6
out.save(sys.argv[1])
