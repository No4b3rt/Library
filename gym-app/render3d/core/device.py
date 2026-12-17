"""Cycles render device selection (inside Blender only).

    from core import device
    device.apply(scene)            # mode from --device / TANQ_DEVICE, default 'auto'
    device.apply(scene, 'cpu')     # explicit

Modes
    auto  try GPU backends in order OPTIX, CUDA, HIP, METAL, ONEAPI; use the first one that has a device,
          otherwise fall back to CPU (never fails)
    gpu   same search, but raise RuntimeError if no GPU backend works
    cpu   always CPU

The mode is read (first match wins) from the explicit argument, a `--device X` / `--device=X` argument after
Blender's `--` separator, or the environment variable TANQ_DEVICE. Override the backend order with
TANQ_GPU_BACKENDS (comma list, e.g. "CUDA,OPTIX"). The choice is made once per Blender process and cached.

look.setup_render (v2) and look_v3.setup_render (v3) call apply() right after forcing CPU, so every render
entry point picks the GPU up automatically.
"""
import os
import sys

import bpy

BACKENDS = ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI')
_CACHE = {}


def requested_mode(default='auto'):
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for i, a in enumerate(argv):
        if a == '--device' and i + 1 < len(argv):
            return argv[i + 1].lower()
        if a.startswith('--device='):
            return a.split('=', 1)[1].lower()
    return (os.environ.get('TANQ_DEVICE') or default).lower()


def _cycles_prefs():
    prefs = bpy.context.preferences
    if 'cycles' not in prefs.addons:
        try:
            bpy.ops.preferences.addon_enable(module='cycles')
        except Exception:  # pragma: no cover
            pass
    return prefs.addons['cycles'].preferences


def _devices_for(cp, backend):
    try:
        cp.compute_device_type = backend
    except (TypeError, ValueError):
        return []          # backend not compiled into this Blender build / not valid on this OS
    try:
        if hasattr(cp, 'refresh_devices'):
            cp.refresh_devices()
        else:  # older API
            cp.get_devices()
    except Exception:
        return []
    return [d for d in cp.devices if d.type == backend]


def select(mode=None):
    """Configure the Cycles preferences once; returns ('GPU', backend, [names]) or ('CPU', None, [])."""
    mode = (mode or requested_mode()).lower()
    if mode not in ('auto', 'cpu', 'gpu'):
        raise ValueError('--device must be auto, cpu or gpu (got %r)' % mode)
    if mode in _CACHE:
        return _CACHE[mode]
    res = ('CPU', None, [])
    if mode != 'cpu':
        cp = _cycles_prefs()
        order = [b.strip().upper() for b in os.environ.get('TANQ_GPU_BACKENDS', ','.join(BACKENDS)).split(',')
                 if b.strip()]
        for backend in order:
            devs = _devices_for(cp, backend)
            if devs:
                for d in cp.devices:
                    # use every device of the chosen backend; keep the CPU out of a GPU render (it slows OptiX/CUDA)
                    d.use = d.type == backend
                res = ('GPU', backend, [d.name for d in devs])
                break
        else:
            try:
                cp.compute_device_type = 'NONE'
            except (TypeError, ValueError):
                pass
            if mode == 'gpu':
                raise RuntimeError('--device gpu: no Cycles GPU backend found (tried %s). Update the GPU driver '
                                   'or use --device auto/cpu.' % ', '.join(order))
    _CACHE[mode] = res
    kind, backend, names = res
    print('[device] mode=%s -> %s%s' % (mode, kind, (' %s: %s' % (backend, ', '.join(names))) if backend else ''),
          flush=True)
    return res


def apply(scene=None, mode=None):
    """Set scene.cycles.device according to select(); returns 'GPU' or 'CPU'."""
    sc = scene or bpy.context.scene
    kind, _, _ = select(mode)
    sc.cycles.device = kind
    return kind
