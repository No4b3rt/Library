"""Side-by-side: Hevy reference (left, scaled to the same height) and our still (right). System python3 + PIL.
usage: python3 make_compare.py OURS.png OUT.png [REF.png]"""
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

ours = Image.open(sys.argv[1]).convert('RGB')
ref = Image.open(sys.argv[3] if len(sys.argv) > 3 else
                 _R3D + '/ref/hevy_crop.png').convert('RGB')
H = ours.height
ref = ref.resize((round(ref.width * H / ref.height), H), Image.LANCZOS)
gap = 24
c = Image.new('RGB', (ref.width + gap + ours.width, H), (255, 255, 255))
c.paste(ref, (0, 0))
c.paste(ours, (ref.width + gap, 0))
c.save(sys.argv[2])
print(sys.argv[2], c.size)
