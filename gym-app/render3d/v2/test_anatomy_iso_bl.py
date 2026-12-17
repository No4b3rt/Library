"""Blender: render the rest body with the iso-lines of a chart (red = u, blue = v), labelled with PIL.
usage: blender -b --python test_anatomy_iso_bl.py -- chart du dv name view:az:el:tx:ty:tz:half [...]"""
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, HERE)
import bpy
import numpy as np
from body_v2 import build
import anatomy as A
import test_anatomy_rig as R

argv = sys.argv[sys.argv.index('--') + 1:]
chart, du, dv, name = argv[0], float(argv[1]), float(argv[2]), argv[3]
views = [a.split(':') for a in argv[4:]]
RES = 560


def iso_material(du, dv, wu, wv):
    m = bpy.data.materials.new('Iso')
    m.use_nodes = True
    nt = m.node_tree
    N = nt.nodes
    L = nt.links.new
    for x in list(N):
        N.remove(x)
    out = N.new('ShaderNodeOutputMaterial')
    bsdf = N.new('ShaderNodeBsdfDiffuse')

    def mth(op, a, b=None):
        n = N.new('ShaderNodeMath')
        n.operation = op
        for k, x in enumerate((a, b)):
            if x is None:
                continue
            if isinstance(x, (int, float)):
                n.inputs[k].default_value = x
            else:
                L(x, n.inputs[k])
        return n.outputs[0]

    def line(attr, step, w, major):
        a = N.new('ShaderNodeAttribute')
        a.attribute_name = attr
        x = mth('DIVIDE', a.outputs['Fac'], step)
        f = mth('ABSOLUTE', mth('SUBTRACT', mth('FRACT', mth('ADD', x, 0.5)), 0.5))
        minor = mth('LESS_THAN', f, w / step)
        x5 = mth('DIVIDE', x, 5.0)
        f5 = mth('ABSOLUTE', mth('SUBTRACT', mth('FRACT', mth('ADD', x5, 0.5)), 0.5))
        maj = mth('LESS_THAN', f5, 2.2 * w / step / 5)
        return minor, maj

    ok = N.new('ShaderNodeAttribute')
    ok.attribute_name = 'isook'
    mu, Mu = line('iso_u', du, wu, True)
    mv, Mv = line('iso_v', dv, wv, True)
    base = N.new('ShaderNodeAttribute')
    base.attribute_name = 'isobase'
    col = base.outputs['Color']
    for fac, c in ((mu, (0.85, 0.4, 0.4, 1)), (mv, (0.4, 0.45, 0.9, 1)), (Mu, (0.85, 0.0, 0.0, 1)), (Mv, (0.0, 0.05, 0.85, 1))):
        mix = N.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        L(mth('MULTIPLY', fac, ok.outputs['Fac']), mix.inputs['Factor'])
        L(col, mix.inputs['A'])
        mix.inputs['B'].default_value = c
        col = mix.outputs['Result']
    L(col, bsdf.inputs['Color'])
    L(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return m


bpy.ops.wm.read_factory_settings(use_empty=True)
body, rig = build()
body.modifiers.remove(body.modifiers['Armature'])
body.parent = None
m = A.mesh_from_blender(body, rig)
C = A.Charts(m)
Pm = m.P.copy(); Pm[:, 0] = np.abs(Pm[:, 0])
Nm = m.N.copy(); Nm[:, 0] *= np.where(m.P[:, 0] < 0, -1, 1)
u, v, valid = C.coords(chart, Pm, Nm)
fu = np.abs(((u / du + 0.5) % 1) - 0.5) * du
fv = np.abs(((v / dv + 0.5) % 1) - 0.5) * dv
ku, kv = np.round(u / du).astype(int), np.round(v / dv).astype(int)
gu = np.maximum(m.grad_mag(u), 1e-6)
gv = np.maximum(m.grad_mag(v), 1e-6)
base = np.full((m.n, 3), 0.62)
base[m.P[:, 0] < 0] = 0.45
extra = os.environ.get('ISO_LABELS')
if extra:  # optional colour overlay from an npz (per-vertex rgb)
    base = np.load(extra)['rgb']
R.set_attr(body, 'isobase', base, 'COLOR')
R.set_attr(body, 'iso_u', u)
R.set_attr(body, 'iso_v', v)
R.set_attr(body, 'isook', ((valid > 0) & (m.P[:, 0] >= -0.002)).astype(float))
wu = 0.45 * du / 10 if chart in C.cyl or chart in ('torso', 'cap') else 0.0006
body.data.materials.append(iso_material(du, dv, wu, 0.0006))
R.setup(res=RES, samples=6)
bpy.context.scene.cycles.use_denoising = False
import json  # noqa: E402

labels_all = {}
for vw in views:
    vname, az, el, tx, ty, tz, half = vw[0], *[float(x) for x in vw[1:]]
    cam, right, up = A.view_basis(az, el)
    cam_o = R.camera(tuple(cam), (tx, ty, tz), ortho=2 * half)
    R.lights_for('front', (tx, ty, tz))
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o)
    R.add_area('Key', np.array((tx, ty, tz)) + 4 * cam + 2.0 * up - 1.5 * right, (tx, ty, tz), 2.0, 260)
    R.add_area('Fill', np.array((tx, ty, tz)) + 4 * cam + 2.5 * right, (tx, ty, tz), 3.0, 70)
    path = os.path.join(R.OUT, 'charts', f'{name}_{vname}.png')
    R.render(path)
    # labels: vertices on major lines, facing the camera, not occluded (front-most along the ray, coarse test)
    T = np.array((tx, ty, tz))
    px = ((m.P - T) @ right / (2 * half) + 0.5) * RES
    py = (0.5 - (m.P - T) @ up / (2 * half)) * RES
    dep = m.P @ cam
    vis = (m.N @ cam > 0.3) & (px > 5) & (px < RES - 30) & (py > 10) & (py < RES - 5)
    # coarse z-buffer
    cell = (np.clip(py, 0, RES - 1).astype(int) // 4) * (RES // 4 + 1) + np.clip(px, 0, RES - 1).astype(int) // 4
    zb = np.full(cell.max() + 1, -1e9)
    np.maximum.at(zb, cell[vis], dep[vis])
    vis &= dep > zb[cell] - 0.01
    labs = []
    for k, f, g, tag in ((ku, fu, gu, 'u'), (kv, fv, gv, 'v')):
        major = vis & (k % 5 == 0) & (f / g < 0.0006) & (valid > 0)
        seen = {}
        for i in np.where(major)[0][::37]:
            key = k[i]
            if any(abs(px[i] - a) + abs(py[i] - b) < 70 for a, b in seen.get(key, [])):
                continue
            seen.setdefault(key, []).append((px[i], py[i]))
            val = k[i] * (du if tag == 'u' else dv)
            labs.append((float(px[i]), float(py[i]), f'{val:g}', tag))
    labels_all[path] = labs
json.dump(labels_all, open(os.path.join(R.OUT, 'charts', name + '_labels.json'), 'w'))
