"""Portable locations for the render3d pipeline. Import-safe outside Blender (no bpy).

    ROOT     the render3d/ folder (derived from this file, never hard-coded)
    MH_DATA  MakeHuman 1.x data dir (CC0): env TANQ_MH_DATA, default ROOT/mh/makehuman/data
             (setup.ps1 / setup.sh sparse-clone github.com/makehumancommunity/makehuman into ROOT/mh)
    OUT      render outputs: env TANQ_OUT, default ROOT/out  (gitignored)
    REF      local-only reference images (e.g. the Hevy screenshot ref/hevy_crop.png; gitignored, never commit)
    PYDEPS   ROOT/.pydeps/pyXY: extra pure/binary wheels (Pillow) installed by setup with Blender's own
             Python (`pip install --target`); added to sys.path on import so `from PIL import Image` works
             inside Blender without a system Python.

This module does not touch sys.path except for PYDEPS; entry scripts keep their own explicit setup
(ROOT first, then their version dir, e.g. v2/ or v3/).
"""
import os
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MH_DATA = os.path.abspath(os.environ.get('TANQ_MH_DATA') or os.path.join(ROOT, 'mh', 'makehuman', 'data'))
OUT = os.path.abspath(os.environ.get('TANQ_OUT') or os.path.join(ROOT, 'out'))
REF = os.path.join(ROOT, 'ref')
PYDEPS = os.path.join(ROOT, '.pydeps', 'py%d%d' % sys.version_info[:2])

if os.path.isdir(PYDEPS) and PYDEPS not in sys.path:
    sys.path.append(PYDEPS)


def out(*parts):
    """Path under OUT (directories are not created)."""
    return os.path.join(OUT, *parts)


def ref(name='hevy_crop.png'):
    """Path of a local reference image (ref/ is gitignored; ask the user to put the Hevy screenshot there)."""
    return os.path.join(REF, name)


def check_mh_data():
    """Raise a helpful error when the MakeHuman data is missing."""
    need = [os.path.join(MH_DATA, '3dobjs', 'base.obj'), os.path.join(MH_DATA, 'rigs', 'default.mhskel'),
            os.path.join(MH_DATA, 'targets', 'macrodetails')]
    miss = [p for p in need if not os.path.exists(p)]
    if miss:
        raise FileNotFoundError('MakeHuman data not found (%s). Run setup.ps1 / setup.sh, or set TANQ_MH_DATA to '
                                'the makehuman/data folder of a makehumancommunity/makehuman checkout.' % ', '.join(miss))
    return MH_DATA


def system_python():
    """An interpreter for the PIL helper fallbacks (used only when Pillow is not importable inside Blender).
    Order: env TANQ_PYTHON, python3, python, py. Prefer running setup (installs Pillow for Blender's Python)."""
    env = os.environ.get('TANQ_PYTHON')
    if env:
        return env
    for name in ('python3', 'python', 'py'):
        p = shutil.which(name)
        if p:
            return p
    raise RuntimeError('Pillow is not available inside Blender and no system Python was found. '
                       'Run setup.ps1 / setup.sh (installs Pillow into %s) or set TANQ_PYTHON.' % PYDEPS)
