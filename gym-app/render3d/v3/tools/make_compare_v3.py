"""Side-by-side: Hevy reference (left), our bottom still (middle), our top still (right); same height,
canvas background 241. System python3 + PIL.
usage: python3 make_compare_v3.py OUT.png BOTTOM.png TOP.png [--h H] [--ref REF.png]"""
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

args = sys.argv[1:]
H = None
ref_p = _R3D + '/ref/hevy_crop.png'
if '--h' in args:
    i = args.index('--h'); H = int(args[i + 1]); del args[i:i + 2]
if '--ref' in args:
    i = args.index('--ref'); ref_p = args[i + 1]; del args[i:i + 2]
out, paths = args[0], args[1:]
ims = [Image.open(ref_p).convert('RGB')] + [Image.open(p).convert('RGB') for p in paths]
H = H or max(i.height for i in ims[1:])
ims = [i.resize((round(i.width * H / i.height), H), Image.LANCZOS) for i in ims]
gap = 24
c = Image.new('RGB', (sum(i.width for i in ims) + gap * (len(ims) + 1), H + 2 * gap), (241, 241, 241))
x = gap
for i in ims:
    c.paste(i, (x, gap)); x += i.width + gap
c.save(out)
print(out, c.size)
