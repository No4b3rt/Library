"""Probe: python3 test_anatomy_probe.py view a b [view a b ...] -> top competing parts at lifted skin points."""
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
sys.path.insert(0, _R3D + '/v2')
import anatomy as A
m = A.mesh_from_npz(_R3D + '/out/v2/anatomy/rest.npz')
r = A.compute_arrays(m)
C = A.Charts(m)
S = r['s_all']
M = len(r['names'])
args = sys.argv[1:]
for k in range(0, len(args), 3):
    v, a, b = args[k], float(args[k + 1]), float(args[k + 2])
    p = C.lift(v, a, b, exclude=())
    i = int(np.argmin(np.linalg.norm(m.P - p, axis=1)))
    o = np.argsort(-S[i])[:5]
    lab = r['label'][i]
    print(f'{v} {a} {b} -> {np.round(m.P[i],3)} label={r["names"][lab] if lab >= 0 else "bare"}')
    for c in o:
        print(f'    {r["names"][c % M]:32s} {"opp" if c >= M else "   "} {S[i, c]: .4f}')
    for ch in ('thigh', 'shin', 'arm', 'forearm', 'cap', 'torso'):
        u, vv, _ = C.coords(ch, m.P[i:i + 1] * [1, 1, 1], m.N[i:i + 1])
        print(f'    {ch}: {u[0]:.1f} {vv[0]:.3f}', end='')
    print()
