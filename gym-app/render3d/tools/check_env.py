"""Environment report (run inside Blender):  blender -b --factory-startup --python tools/check_env.py [-- --device auto]

Prints the Blender/Python versions, the Cycles device that core.device would pick, whether Pillow is
importable, the MakeHuman data location and whether ffmpeg is on PATH. Exit code 1 if something required
is missing (MakeHuman data, Pillow)."""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import bpy  # noqa: E402

from core import device, paths  # noqa: E402
from core.encode_loop import find_ffmpeg  # noqa: E402

ok = True
print('[check] Blender', bpy.app.version_string, '| Python', sys.version.split()[0])
if bpy.app.version < (4, 2, 0):
    print('[check] ERROR Blender >= 4.2 required (developed on 5.3.1)')
    ok = False
elif bpy.app.version < (5, 0, 0):
    print('[check] WARNING Blender < 5.0: scripts were developed on 5.3.1; shader/API differences are possible')
kind, backend, names = device.select()
print('[check] Cycles device:', kind, backend or '', ', '.join(names))
try:
    import PIL
    print('[check] Pillow', PIL.__version__, 'from', os.path.dirname(PIL.__file__))
except ImportError:
    print('[check] ERROR Pillow missing inside Blender: run setup (tools/install_pydeps.py)')
    ok = False
try:
    paths.check_mh_data()
    print('[check] MakeHuman data', paths.MH_DATA)
except FileNotFoundError as e:
    print('[check] ERROR', e)
    ok = False
ff = find_ffmpeg()
print('[check] ffmpeg', ff or 'NOT FOUND (needed only for MP4/WebM/WebP loops)')
print('[check] out dir', paths.OUT)
print('[check] RESULT', 'OK' if ok else 'MISSING PIECES')
if not ok:
    sys.exit(1)
