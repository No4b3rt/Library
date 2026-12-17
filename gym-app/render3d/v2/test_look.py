"""Test scene for look.py: body_v2 body, fake muscle attributes from the v1 muscles.py, press top pose,
head masks, shorts shell, light rig, renders + numeric checks.

Run:
  BL=${BLENDER:-blender}
  $BL -b -t 2 --python v2/test_look.py -- --views full,head,torso --res 640 --spp 32 --tag it
Outputs go to out/v2/look/ (raw RGBA + composited) ; run test_look_check.py on the composited PNGs.
"""
import argparse
import math
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, ROOT)
sys.path.insert(0, HERE)

import bpy
import numpy as np
from mathutils import Vector

import body_v2
import look
import muscles
from pose import aim, curl_fingers, head, reset, rotate_world, tail, two_bone_ik, upd

OUT = os.path.join(ROOT, 'out', 'v2', 'look')


def seated_base(rig):
    reset(rig)
    for s, sx in (('L', 1), ('R', -1)):
        aim(rig, f'upperleg01.{s}', f'upperleg02.{s}', (0.16 * sx, -1.0, -0.04))
        aim(rig, f'lowerleg01.{s}', f'lowerleg02.{s}', (0.05 * sx, -0.10, -1.0))
        curl_fingers(rig, '.' + s, 70, 30, 0)


def arm_pose(rig, k=1.0):
    for s, sx in (('L', 1), ('R', -1)):
        rotate_world(rig, f'shoulder01.{s}', (0, -sx, 0), 4 + 12 * k)
    for s, sx in (('L', 1), ('R', -1)):
        S = head(rig, f'upperarm01.{s}')
        E0 = head(rig, f'lowerarm01.{s}')
        W0 = head(rig, f'wrist.{s}')
        a = (E0 - S).length
        b = (W0 - E0).length
        ua = Vector((0.95 * sx, -0.28, -0.24)).normalized()
        h_bot = S + ua * a + Vector((0.0, -0.01, 1.0)) * b
        h_top = S + Vector((0.07 * sx, -0.03, 0.0)) + Vector((0, 0, 1)) * (a + b) * 0.975
        h = h_bot.lerp(h_top, k)
        E = two_bone_ik(S, h, a, b, Vector((1.0 * sx, -0.35, -0.25)))
        aim(rig, f'upperarm01.{s}', f'upperarm02.{s}', E - S)
        aim(rig, f'lowerarm01.{s}', f'lowerarm02.{s}', h - E)
    # head slightly turned to the character's left, chin a touch down
    rotate_world(rig, 'neck02', (0, 0, 1), 14)
    rotate_world(rig, 'head', (1, 0, 0), 5)


def smooth_field(body, f, iters=8):
    me = body.data
    e = np.empty(len(me.edges) * 2, np.int64)
    me.edges.foreach_get('vertices', e)
    e = e.reshape(-1, 2)
    deg = np.bincount(e.ravel(), minlength=len(f)).astype(np.float64)
    f = f.astype(np.float64)
    for _ in range(iters):
        acc = np.bincount(e[:, 0], weights=f[e[:, 1]], minlength=len(f)) + \
            np.bincount(e[:, 1], weights=f[e[:, 0]], minlength=len(f))
        f = 0.5 * f + 0.5 * acc / np.maximum(deg, 1)
    return f


def fake_muscle_attrs(body, rig):
    fields, bulge, N = muscles.compute(body, rig)
    P = look._rest_points(body)
    # small bulge so there is some relief
    co = P + N * bulge[:, None]
    body.data.vertices.foreach_set('co', co.ravel())
    body.data.update()
    F = np.stack(list(fields.values()))
    prim = np.maximum(fields['delt_front'], fields['delt_side'])
    sec = np.maximum.reduce([fields['triceps_long'], fields['triceps_lat'], fields['delt_rear']])
    hp = (prim - 0.5) * 0.012
    hs = (sec - 0.5) * 0.012
    groove = np.clip((4 * F * (1 - F)).max(axis=0) * 1.2, 0, 1)
    groove = np.clip(smooth_field(body, groove, 10) * 1.6, 0, 1)
    # across-fibre coordinate: arc length around limbs (fibres run along the limb), x on the torso
    Pm = P.copy()
    Pm[:, 0] = np.abs(P[:, 0])
    J = {b.name: np.array(b.head_local) for b in rig.data.bones}
    fib = P[:, 0].copy()
    for chart, (a, b, front) in muscles.CHARTS.items():
        t, phi, r, L = muscles.limb_coords(Pm, J[a], J[b], front)
        inside = (t > -0.05) & (t < 1.05) & (r < 0.09)
        if chart in ('arm', 'forearm'):
            inside &= np.abs(P[:, 0]) > 0.16
        fib = np.where(inside, np.radians(phi) * r, fib)
    fibw = np.clip(F.max(axis=0) * 1.3, 0, 1)
    for k, v in (('hp', hp), ('hs', hs), ('groove', groove), ('fib', fib), ('fibw', fibw)):
        look.write_attr(body, k, v)


def camera(loc, target, lens):
    cd = bpy.data.cameras.new('Cam')
    cd.lens = lens
    co = bpy.data.objects.new('Cam', cd)
    bpy.context.scene.collection.objects.link(co)
    co.location = loc
    d = Vector(target) - Vector(loc)
    co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = co
    return co


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument('--device', default='auto', choices=('auto', 'cpu', 'gpu'), help='Cycles device, read by core/device.py')
    ap.add_argument('--views', default='full,head,torso')
    ap.add_argument('--res', type=int, default=640)
    ap.add_argument('--spp', type=int, default=32)
    ap.add_argument('--tag', default='it')
    ap.add_argument('--face', type=int, default=1)
    ap.add_argument('--shorts', type=int, default=1)
    ap.add_argument('--ss', type=int, default=1, help='supersample factor (render ss x, Lanczos down)')
    args = ap.parse_args(argv)
    os.makedirs(OUT, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    t0 = time.time()
    body, rig = body_v2.build(extra=look.face_targets() if args.face else ())
    fake_muscle_attrs(body, rig)
    hm = look.head_masks(body, rig)
    for k, v in hm.items():
        look.write_attr(body, k, v)
    if args.shorts:
        so, smask = look.make_shorts(body, rig)
        look.write_attr(body, 'shorts', smask)
    look.body_material(body=body)
    seated_base(rig)
    arm_pose(rig, 1.0)
    print('scene built', round(time.time() - t0, 1), 's', flush=True)

    # world-space landmarks of the posed body
    dg = bpy.context.evaluated_depsgraph_get()
    hw = rig.matrix_world @ rig.pose.bones['head'].head
    chest = rig.matrix_world @ rig.pose.bones['spine02'].head
    pel = rig.matrix_world @ rig.pose.bones['root'].head
    views = {
        # name: (camera loc offset from target, target, lens, aspect)
        'full': (Vector((-1.9, -3.6, 0.15)), (chest + pel) * 0.5 + Vector((0, 0, 0.32)), 60, (0.63, 1)),
        'head': (Vector((-0.55, -1.05, 0.05)), hw + Vector((0, -0.03, 0.06)), 85, (1, 1)),
        'headback': (Vector((-0.75, 0.85, 0.12)), hw + Vector((0, 0.0, 0.05)), 85, (1, 1)),
        'torso': (Vector((-0.9, -1.75, 0.15)), chest + Vector((0, 0, 0.05)), 70, (0.8, 1)),
    }
    for name in args.views.split(','):
        off, tgt, lens, (ax, ay) = views[name]
        cam = camera(tgt + off, tgt, lens)
        h = args.res * args.ss
        w = int(round(h * ax / ay))
        look.setup_render(w, h, args.spp, threads=2)
        lc = views['full'][1] if os.environ.get('LCENTER') == 'full' else tgt
        look.setup_lights(lc, cam, energy=float(os.environ.get('LE', '1')))
        raw = os.path.join(OUT, f'{args.tag}_{name}_raw.png')
        bpy.context.scene.render.filepath = raw
        t = time.time()
        bpy.ops.render.render(write_still=True)
        comp = os.path.join(OUT, f'{args.tag}_{name}.png')
        look.composite_on_bg(raw, comp, downscale=args.ss)
        print('rendered', name, round(time.time() - t, 1), 's ->', comp, flush=True)


if __name__ == '__main__':
    main()
