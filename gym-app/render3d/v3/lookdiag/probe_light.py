"""Look-dev probe (v3 diagnostics): runs v2 render_press unchanged but with a different view look
(env PROBE_VIEWLOOK, default 'None') and lights from env LOOK_LIGHTS. Does not modify v2 files."""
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
import os, sys
V2 = _R3D + '/v2'
sys.path.insert(0, os.path.dirname(V2)); sys.path.insert(0, V2)
import look, render_press
_orig = look.setup_render
def setup_render(*a, **k):
    sc = _orig(*a, **k)
    sc.view_settings.look = os.environ.get('PROBE_VIEWLOOK', 'None')
    return sc
look.setup_render = setup_render
render_press.main()
