"""Build a posable MakeHuman (CC0) body in Blender: base mesh + macro targets + default skeleton + weights."""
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
import json
import math
import os
from collections import defaultdict

import bpy
import mathutils
import numpy as np

DATA = _r3d_paths.MH_DATA  # env TANQ_MH_DATA, default ROOT/mh/makehuman/data


def to_blender(v):
    # MakeHuman: y-up, decimetres -> Blender: z-up, metres
    return np.stack([v[:, 0], -v[:, 2], v[:, 1]], axis=1) * 0.1


def load_obj(path):
    verts, uvs, faces = [], [], []
    group = None
    for line in open(path, encoding='utf-8'):
        if line.startswith('v '):
            verts.append([float(x) for x in line.split()[1:4]])
        elif line.startswith('vt '):
            uvs.append([float(x) for x in line.split()[1:3]])
        elif line.startswith('g '):
            group = line.split()[1]
        elif line.startswith('f '):
            idx = [p.split('/') for p in line.split()[1:]]
            faces.append((group, [int(p[0]) - 1 for p in idx], [int(p[1]) - 1 if len(p) > 1 and p[1] else -1 for p in idx]))
    return np.array(verts), np.array(uvs), faces


def read_target(path):
    out = []
    for line in open(path, encoding='utf-8'):
        if line.startswith('#') or not line.strip():
            continue
        p = line.split()
        out.append((int(p[0]), float(p[1]), float(p[2]), float(p[3])))
    if not out:
        return np.zeros(0, dtype=int), np.zeros((0, 3))
    a = np.array(out)
    return a[:, 0].astype(int), a[:, 1:]


def macro_weights(gender=1.0, age=0.5, muscle=0.5, weight=0.5):
    """MakeHuman macro interpolation: age 0.5 = 25 years ('young'); muscle/weight 0.5 = average."""
    g = {'female': 1 - gender, 'male': gender}
    if age < 0.1875:
        a = {'baby': 1.0}
    elif age < 0.5:
        t = (age - 0.1875) / (0.5 - 0.1875)
        a = {'child': 1 - t, 'young': t}
    else:
        t = (age - 0.5) / 0.5
        a = {'young': 1 - t, 'old': t}

    def tri(v, lo, mid, hi):
        if v < 0.5:
            return {lo: 1 - v / 0.5, mid: v / 0.5}
        return {mid: 1 - (v - 0.5) / 0.5, hi: (v - 0.5) / 0.5}

    m = tri(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle')
    w = tri(weight, 'minweight', 'averageweight', 'maxweight')
    return g, a, m, w


def build_shape(base, gender=1.0, age=0.5, muscle=0.5, weight=0.5, race=None, extra=()):
    v = base.copy()
    g, a, m, w = macro_weights(gender, age, muscle, weight)
    md = os.path.join(DATA, 'targets', 'macrodetails')
    for gk, gw in g.items():
        for ak, aw in a.items():
            for mk, mw in m.items():
                for wk, ww in w.items():
                    k = gw * aw * mw * ww
                    if k < 1e-4:
                        continue
                    idx, d = read_target(os.path.join(md, f'universal-{gk}-{ak}-{mk}-{wk}.target'))
                    v[idx] += k * d
    race = race or {'caucasian': 1.0}
    for rk, rw in race.items():
        for gk, gw in g.items():
            for ak, aw in a.items():
                k = rw * gw * aw
                if k < 1e-4:
                    continue
                idx, d = read_target(os.path.join(md, f'{rk}-{gk}-{ak}.target'))
                v[idx] += k * d
    for rel, k in extra:
        idx, d = read_target(os.path.join(DATA, 'targets', rel))
        v[idx] += k * d
    return v


def build_human(name='Human', gender=1.0, age=0.5, muscle=0.85, weight=0.42, extra=(), keep_groups=('body', 'helper-l-eye', 'helper-r-eye')):
    base, uvs, faces = load_obj(os.path.join(DATA, '3dobjs', 'base.obj'))
    shaped = build_shape(base, gender, age, muscle, weight, extra=extra)
    skel = json.load(open(os.path.join(DATA, 'rigs', 'default.mhskel'), encoding='utf-8'))
    joints = {k: to_blender(shaped[np.array(ix)]).mean(axis=0) for k, ix in skel['joints'].items()}

    # keep only the wanted geometry (body; helpers/joint cubes are dropped)
    body_faces = [f for f in faces if f[0] in keep_groups]
    used = sorted({i for f in body_faces for i in f[1]})
    remap = {o: n for n, o in enumerate(used)}
    co = to_blender(shaped[used])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(co.tolist(), [], [[remap[i] for i in f[1]] for f in body_faces])
    uv_layer = mesh.uv_layers.new(name='UV')
    loop = 0
    for f in body_faces:
        for t in f[2]:
            uv_layer.data[loop].uv = uvs[t] if t >= 0 else (0, 0)
            loop += 1
    mesh.update()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    # skeleton
    arm_data = bpy.data.armatures.new(name + 'Rig')
    rig = bpy.data.objects.new(name + 'Rig', arm_data)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    bones = skel['bones']
    ebs = {}
    for bname, b in bones.items():
        eb = arm_data.edit_bones.new(bname)
        eb.head = mathutils.Vector(joints[b['head']])
        eb.tail = mathutils.Vector(joints[b['tail']])
        if (eb.tail - eb.head).length < 1e-4:
            eb.tail = eb.head + mathutils.Vector((0, 0, 0.01))
        ebs[bname] = eb
    for bname, b in bones.items():
        if b['parent']:
            ebs[bname].parent = ebs[b['parent']]
            if (ebs[b['parent']].tail - ebs[bname].head).length < 1e-4:
                ebs[bname].use_connect = True
        plane = b.get('rotation_plane')
        if plane and plane in skel['planes']:
            p1, p2, p3 = (mathutils.Vector(joints[j]) for j in skel['planes'][plane])
            normal = (p2 - p1).cross(p3 - p2)
            if normal.length > 1e-6:
                ebs[bname].align_roll(normal.normalized())
    bpy.ops.object.mode_set(mode='OBJECT')

    # weights
    weights = json.load(open(os.path.join(DATA, 'rigs', 'default_weights.mhw'), encoding='utf-8'))['weights']
    for bname, pairs in weights.items():
        vg = obj.vertex_groups.new(name=bname)
        for vi, wgt in pairs:
            if vi in remap:
                vg.add([remap[vi]], wgt, 'REPLACE')
    obj.parent = rig
    # stand on the floor: lowest vertex at z = 0
    rig.location.z = -min(v.co.z for v in mesh.vertices)
    mod = obj.modifiers.new('Armature', 'ARMATURE')
    mod.object = rig
    obj['orig_index'] = used  # base-mesh vertex index for each Blender vertex (for masks)
    return obj, rig, joints


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    obj, rig, joints = build_human()
    print('verts', len(obj.data.vertices), 'bones', len(rig.data.bones))
    zs = [v.co.z for v in obj.data.vertices]
    print('height', max(zs) - min(zs))
