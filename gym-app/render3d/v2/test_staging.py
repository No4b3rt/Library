"""Test for staging.py: build body + stage, fixed portrait camera, render bottom/top stills and hand
close-ups with a plain grey body, and print numeric contact checks.

Run:
  BL=${BLENDER:-blender}
  $BL -b -t 2 --python v2/test_staging.py -- --sub 2 --w 432 --h 540 --spp 24 --what stills,hands,checks
Outputs go to out/v2/staging/.
"""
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
import argparse
import json
import math
import os
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))
import bpy
import numpy as np
from mathutils import Matrix, Vector

OUT = os.path.join(os.path.dirname(HERE), 'out', 'v2', 'staging')

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument('--device', default='auto', choices=('auto', 'cpu', 'gpu'), help='Cycles device, read by core/device.py')
ap.add_argument('--sub', type=int, default=0)
ap.add_argument('--w', type=int, default=432)
ap.add_argument('--h', type=int, default=540)
ap.add_argument('--spp', type=int, default=24)
ap.add_argument('--what', default='stills,checks')
ap.add_argument('--tag', default='')
ap.add_argument('--params', default='{}')
ap.add_argument('--ks', default='0,1')
ap.add_argument('--cam', default='{}')
args = ap.parse_args(argv)

bpy.ops.wm.read_factory_settings(use_empty=True)
import importlib
import staging
from body_v2 import build

os.makedirs(OUT, exist_ok=True)
t0 = time.time()
body, rig = build(subdiv=args.sub)
print('body', round(time.time() - t0, 1), 's', len(body.data.vertices), 'verts')

grey = bpy.data.materials.new('GreyBody')
grey.use_nodes = True
b = grey.node_tree.nodes['Principled BSDF']
b.inputs['Base Color'].default_value = (0.55, 0.55, 0.55, 1)
b.inputs['Roughness'].default_value = 0.5
body.data.materials.clear()
body.data.materials.append(grey)
if args.sub == 0:
    sub = body.modifiers.new('SubR', 'SUBSURF')
    sub.levels = 1
    sub.render_levels = 1

params = json.loads(args.params)
t0 = time.time()
stage = staging.build_stage(body, rig, params)
print('stage', round(time.time() - t0, 1), 's  pad_top', round(stage['pad_top'], 4), 'rig', stage['rig_location'])
cam = staging.setup_camera(args.w, args.h, stage, **json.loads(args.cam))
print('camera fill %.3f width %.3f dist %.2f v %s u %s' % (cam['fill'], cam['width_fill'], cam['distance'],
                                                         tuple(cam['frame_v']), tuple(cam['frame_u'])))

sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
import core.device as _r3d_device  # noqa: E402  GPU if available (--device / TANQ_DEVICE)
_r3d_device.apply(sc)
sc.cycles.samples = args.spp
sc.cycles.use_denoising = True
sc.render.film_transparent = True
sc.view_settings.view_transform = 'Standard'
sc.view_settings.look = 'None'
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
w = bpy.data.worlds.new('W')
w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)
w.node_tree.nodes['Background'].inputs[1].default_value = 0.35
sc.world = w


def area(name, loc, tgt, size, e):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.size = size
    ld.energy = e
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    lo.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    lo.visible_camera = False
    sc.collection.objects.link(lo)


ctr = (np.array(stage['bbox_min']) + np.array(stage['bbox_max'])) / 2
cpos = np.array(cam.matrix_world.translation)
d = cpos - ctr
d[2] = 0
d /= np.linalg.norm(d)
right = np.array([d[1], -d[0], 0.0])  # camera right (approx)
c = Vector(ctr)
area('Key', Vector(ctr + d * 3.0 - right * 2.5 + np.array([0, 0, 2.6])), c, 1.6, 260)
area('Fill', Vector(ctr + d * 3.0 + right * 3.0 + np.array([0, 0, 0.6])), c, 3.0, 70)
area('Rim', Vector(ctr - d * 3.0 + np.array([0, 0, 3.0])), c, 1.5, 120)


def composite(src, dst):
    code = ("from PIL import Image; im=Image.open(%r).convert('RGBA'); bg=Image.new('RGBA', im.size, (241,241,241,255)); "
            "bg.alpha_composite(im); bg.convert('RGB').save(%r)") % (src, dst)
    subprocess.run([_r3d_paths.system_python(), '-c', code], check=True)


def render(path):
    t = time.time()
    tmp = path + '.rgba.png'
    sc.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    composite(tmp, path)
    os.remove(tmp)
    print('render', os.path.basename(path), round(time.time() - t, 1), 's', flush=True)


what = args.what.split(',')
tag = args.tag
ks = [float(x) for x in args.ks.split(',')]
for k in ks:
    staging.pose_press(body, rig, k, stage['params'])
    if 'checks' in what:
        ck = staging.check_contacts(body, rig, stage)
        print('k=%.2f checks' % k, json.dumps({a: (round(v, 4) if isinstance(v, float) else v) for a, v in ck.items()}))
    if 'stills' in what:
        sc.camera = cam
        sc.render.resolution_x, sc.render.resolution_y = args.w, args.h
        render(os.path.join(OUT, f'still{tag}_k{int(k * 100):03d}.png'))
    if 'hands' in what:
        for s, sx in staging.SIDES:
            g = rig.matrix_world @ staging.grip_matrix(rig, s)
            C = g.translation
            ax = g.col[0].to_3d().normalized()
            nrm = g.col[1].to_3d().normalized()
            db = stage['dumbbells'][s]
            if 'side' in what:
                bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=db['handle_r'], depth=db['handle_len'])
                hc = bpy.context.active_object
                hc.matrix_world = g @ Matrix.Rotation(math.pi / 2, 4, 'Y')
                hc.data.materials.append(bpy.data.materials['DB_Chrome'])
                for o in stage['dumbbells'].values():
                    o.hide_render = True
            fwd = -cam.matrix_world.col[2].to_3d().normalized()
            views = [('palm', nrm), ('back', -nrm), ('hero', -fwd)]
            if 'side' in what:
                views = [('side', ax), ('palm', nrm), ('back', -nrm)]
            for view, dirv in views:
                cd = bpy.data.cameras.new('hc')
                cd.lens = 85
                co = bpy.data.objects.new('hc', cd)
                sc.collection.objects.link(co)
                if view == 'hero':
                    # same direction/orientation as the final camera, zoomed on the fist
                    pos = C - fwd * 1.1
                    co.matrix_world = Matrix.Translation(pos) @ cam.matrix_world.to_3x3().to_4x4()
                else:
                    pos = C + dirv.normalized() * 0.42 + Vector((0, 0, 0.02))
                    co.location = pos
                    co.rotation_euler = (C - pos).to_track_quat('-Z', 'Y').to_euler()
                sc.camera = co
                sc.render.resolution_x = sc.render.resolution_y = 360
                render(os.path.join(OUT, f'hand{tag}_{s}_{view}_k{int(k * 100):03d}.png'))
            if 'side' in what:
                bpy.data.objects.remove(hc)
                for o in stage['dumbbells'].values():
                    o.hide_render = False
        sc.camera = cam
        sc.render.resolution_x, sc.render.resolution_y = args.w, args.h
if 'blend' in what:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'tmp', f'stage{tag}.blend'))
