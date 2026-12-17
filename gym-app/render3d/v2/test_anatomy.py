"""Blender test for anatomy.py: label maps + sculpted grey skin renders of the rest-pose body.
usage: blender -b -t 2 --python test_anatomy.py -- [labels|skin|hl|all] [res] [samples] [views...]
views: full_front full_back full_side torso_front torso_back torso_side torso_q34 torso_q34b arm_front arm_back leg_front leg_back leg_side"""
import colorsys
import json
import os
import sys
import time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, HERE)
import bpy
import numpy as np
from body_v2 import build
import anatomy as A
import test_anatomy_rig as R

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
mode = argv[0] if argv else 'all'
res = int(argv[1]) if len(argv) > 1 else 480
spp = int(argv[2]) if len(argv) > 2 else 16
VIEWS = {
    # name: (direction to camera, target, ortho size)
    'full_front': ((0, -1, 0), (0, 0, 0.05), 1.95), 'full_back': ((0, 1, 0), (0, 0, 0.05), 1.95),
    'full_side': ((1, 0, 0), (0, 0, 0.05), 1.95),
    'torso_front': ((0, -1, 0.05), (0, 0, 0.42), 0.72), 'torso_back': ((0, 1, 0.05), (0, 0, 0.42), 0.72),
    'torso_side': ((1, 0, 0.05), (0, 0, 0.42), 0.72), 'torso_q34': ((0.75, -1, 0.12), (0.06, 0, 0.45), 0.72),
    'torso_q34b': ((0.8, 1, 0.15), (0.06, 0, 0.45), 0.72),
    'arm_front': ((0.1, -1, 0.1), (0.36, -0.06, 0.45), 0.5), 'arm_back': ((0.1, 1, 0.2), (0.36, -0.06, 0.45), 0.5),
    'arm_top': ((0.5, 0.2, 1), (0.36, -0.06, 0.45), 0.5), 'arm_under': ((0.1, -0.5, -1), (0.36, -0.06, 0.40), 0.5),
    'armF': ((0, -1, 0), (0.33, -0.03, 0.47), 0.36), 'armL': ((0.74, 0, 0.67), (0.33, -0.03, 0.47), 0.36),
    'armB': ((0, 1, 0), (0.33, -0.03, 0.47), 0.36), 'armM': ((-0.5, -0.4, -0.75), (0.33, -0.03, 0.47), 0.36),
    'faR': ((-0.65, -0.2, 0.76), (0.48, -0.11, 0.33), 0.32), 'faD': ((0.76, 0.1, 0.65), (0.48, -0.11, 0.33), 0.32),
    'faP': ((-0.76, -0.3, -0.65), (0.48, -0.11, 0.33), 0.32), 'faU': ((0.65, 0.2, -0.76), (0.48, -0.11, 0.33), 0.32),
    'calfB': ((0, 1, 0), (0.15, 0, -0.42), 0.42), 'thighB': ((0, 1, 0), (0.12, 0, -0.1), 0.42),
    'thighF': ((0, -1, 0), (0.12, 0, -0.1), 0.42), 'calfF': ((0, -1, 0), (0.15, 0, -0.42), 0.42),
    'thighL': ((1, 0, 0), (0.12, 0, -0.1), 0.42), 'calfL': ((1, 0, 0), (0.15, 0, -0.42), 0.42),
    'thighM': ((-1, -0.25, 0), (0.12, 0, -0.1), 0.42), 'calfM': ((-1, 0, 0), (0.15, 0, -0.42), 0.42),
    'lowback': ((0, 1, 0.1), (0.08, 0, 0.17), 0.36), 'hipside': ((1, 0.3, 0), (0.12, 0, 0.12), 0.36),
    'serr': ((1, -0.35, -0.45), (0.15, -0.04, 0.44), 0.3),
    'leg_front': ((0, -1, 0), (0.12, 0, -0.33), 1.0), 'leg_back': ((0, 1, 0), (0.12, 0, -0.33), 1.0),
    'leg_side': ((1, 0, 0), (0.12, 0, -0.33), 1.0), 'leg_med': ((-1, -0.3, 0), (0.12, 0, -0.33), 1.0),
}
views = argv[3:] or ['full_front', 'full_back', 'full_side']


def palette(n):
    rng = np.random.default_rng(7)
    cols = []
    for i in range(n):
        h = (i * 0.618034) % 1.0
        s = 0.55 + 0.4 * rng.random()
        v = 0.75 + 0.25 * rng.random()
        cols.append(colorsys.hsv_to_rgb(h, s, v))
    return np.array(cols)


ANN = {}


def annotate(path, d, tgt, size):
    """Save (x, y, name) anchors of every visible part for PIL labelling (system python)."""
    import mathutils
    dd = np.array(d, float)
    dd /= np.linalg.norm(dd)
    cam = mathutils.Vector(dd)
    q = (-cam).to_track_quat('-Z', 'Y')
    right = np.array(q @ mathutils.Vector((1, 0, 0)))
    up = np.array(q @ mathutils.Vector((0, 1, 0)))
    T = np.array(tgt)
    px = ((m.P - T) @ right / size + 0.5) * res
    py = (0.5 - (m.P - T) @ up / size) * res
    dep = m.P @ dd
    vis = (m.N @ dd > 0.35) & (px > 2) & (px < res - 2) & (py > 2) & (py < res - 2)
    cell = (np.clip(py, 0, res - 1).astype(int) // 3) * (res // 3 + 1) + np.clip(px, 0, res - 1).astype(int) // 3
    zb = np.full(cell.max() + 1, -1e9)
    np.maximum.at(zb, cell[vis], dep[vis])
    vis &= dep > zb[cell] - 0.004
    out = []
    for i, nm in enumerate(names):
        sel = np.where(vis & (lab == i) & (m.P[:, 0] > 0))[0]
        if len(sel) < 15:
            continue
        j = sel[np.argmax(DT[sel])]
        out.append((float(px[j]), float(py[j]), nm))
    ANN[path] = out


bpy.ops.wm.read_factory_settings(use_empty=True)
t = time.time()
body, rig = build()
body.modifiers.remove(body.modifiers['Armature'])
body.parent = None
m = A.mesh_from_blender(body, rig)
r = A.compute_arrays(m, verbose=True)
print('compute', round(time.time() - t, 1))
names = r['names']
DT = r['score'][np.arange(m.n), np.maximum(r['label'], 0)]
pal = palette(len(names))
lab = r['label']
col = np.where(lab[:, None] >= 0, pal[np.maximum(lab, 0)], 0.55)
col = col * (1 - 0.75 * r['groove'][:, None])
R.set_attr(body, 'lab', col, 'COLOR')
R.set_attr(body, 'groove', r['groove'])
R.set_attr(body, 'fib', r['fib'])
R.set_attr(body, 'fibw', r['fibw'])
hp, hs = A.highlight(r, {'shoulders'}, {'triceps', 'chest'})
R.set_attr(body, 'hp', hp)
R.set_attr(body, 'hs', hs)
np.savez_compressed(os.path.join(R.OUT, 'res.npz'), label=lab, groove=r['groove'], disp=r['disp'])

R.setup(res=res, samples=spp)
nb = r['gsd'].shape[1]
for b in range(nb):
    R.set_attr(body, f'gsd{b}', r['gsd'][:, b])
R.set_attr(body, 'gstr', r['gstr'])
print('gsd bits', nb)
mats = {'labels': R.emission_material('lab'), 'skin': R.skin_material(nbits=nb), 'hl': R.skin_material(hl=True, nbits=nb)}
P0 = m.P.copy()
for md in (['labels', 'skin', 'hl'] if mode == 'all' else [mode]):
    body.data.materials.clear()
    body.data.materials.append(mats[md])
    co = P0 + (m.N * r['disp'][:, None] if md != 'labels' else 0)
    body.data.vertices.foreach_set('co', co.ravel())
    body.data.update()
    for v in views:
        d, tgt, size = VIEWS[v]
        R.camera(d, tgt, ortho=size)
        dd = np.array(d, float)
        R.lights_for('front', tgt)
        for o in [o for o in bpy.data.objects if o.type == 'LIGHT']:
            bpy.data.objects.remove(o)
        dd /= np.linalg.norm(dd)
        side = np.cross(dd, [0, 0, 1.0])
        side /= np.linalg.norm(side) + 1e-9
        tg = np.array(tgt)
        R.add_area('Key', tg + 4 * dd + 2.6 * side + [0, 0, 2.8], tg, 1.5, 300)
        R.add_area('Fill', tg + 4 * dd - 3.0 * side + [0, 0, 0.3], tg, 3.0, 70)
        R.add_area('Rim', tg - 3 * dd + [0, 0, 3.0], tg, 1.5, 160)
        path = os.path.join(R.OUT, f'{md}_{v}.png')
        R.render(path)
        if md == 'labels':
            annotate(path, d, tgt, size)
    if md == 'labels':
        json.dump(ANN, open(os.path.join(R.OUT, 'labels_ann.json'), 'w'))
