"""Seated dumbbell overhead press: sample render (stills + loop frames)."""
import math
import os
import sys
import time

sys.path.insert(0, os.path.dirname(__file__))
import bpy
import numpy as np
from mathutils import Vector

from athlete import ATHLETE
from mhbody import build_human
from muscles import M, compute, ss
from pose import rotate_world, aim, curl_fingers, head, reset, tail, two_bone_ik, upd
from studio import (ACCENT, ACCENT2, SKIN, add_camera, add_shadow_catcher, body_material, setup_lights,
                    setup_render, simple_material, srgb)

OUT = os.path.join(os.path.dirname(__file__), 'out')
SHORTS = (0.16, 0.165, 0.175)
PRIMARY = {'shoulders_front', 'shoulders'}
SECONDARY = {'triceps', 'shoulders_rear'}
CFG = {
    'twist_l': float(os.environ.get('TWL', '0')),
    'curl': float(os.environ.get('CURL', '70')),
    'thumb': float(os.environ.get('THUMB', '30')),
    'faxis': int(os.environ.get('FAXIS', '0')),
}


def build_body():
    body, rig, joints = build_human(**ATHLETE)
    fields, bulge, N = compute(body, rig)
    P = np.array([v.co for v in body.data.vertices])
    n = len(P)
    col = np.tile(np.array(srgb(SKIN)), (n, 1))
    prim = np.zeros(n)
    sec = np.zeros(n)
    for name, grp, *_ in M:
        if grp in PRIMARY:
            prim = np.maximum(prim, fields[name])
        elif grp in SECONDARY:
            sec = np.maximum(sec, fields[name])
    sec = sec * (1 - prim)
    col = col * (1 - sec[:, None]) + np.array(srgb(ACCENT2)) * sec[:, None]
    col = col * (1 - prim[:, None]) + np.array(srgb(ACCENT)) * prim[:, None]
    # shorts: hips to mid thigh (rest pose, arms are away from the hips)
    ax = np.abs(P[:, 0])
    shorts = ss(0.19, 0.16, P[:, 2]) * ss(-0.125, -0.105, P[:, 2] - 0.06 * ax) * ss(0.30, 0.26, ax)
    col = col * (1 - shorts[:, None]) + np.array(srgb(SHORTS)) * shorts[:, None]
    co = P + N * bulge[:, None]
    body.data.vertices.foreach_set('co', co.ravel())
    body.data.update()
    a = body.data.color_attributes.new('hl', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.hstack([col, np.ones((n, 1))]).ravel())
    body.data.materials.append(body_material())
    sub = body.modifiers.new('Sub', 'SUBSURF')
    sub.levels = 0
    sub.render_levels = 2
    # keep subsurf after the armature
    return body, rig


def seated_base(rig):
    reset(rig)
    for s, sx in (('L', 1), ('R', -1)):
        aim(rig, f'upperleg01.{s}', f'upperleg02.{s}', (0.16 * sx, -1.0, -0.04))
        aim(rig, f'lowerleg01.{s}', f'lowerleg02.{s}', (0.05 * sx, -0.10, -1.0))
        curl_fingers(rig, '.' + s, CFG['curl'], CFG['thumb'], CFG['faxis'])


def arm_pose(rig, s_amt):
    """s_amt 0 = dumbbells at ear level, 1 = arms extended overhead."""
    k = s_amt * s_amt * (3 - 2 * s_amt)
    for s in ('L', 'R'):
        for b in (f'upperarm01.{s}', f'lowerarm01.{s}'):
            rig.pose.bones[b].rotation_mode = 'QUATERNION'
            rig.pose.bones[b].rotation_quaternion = (1, 0, 0, 0)
        rig.pose.bones[f'shoulder01.{s}'].rotation_mode = 'QUATERNION'
        rig.pose.bones[f'shoulder01.{s}'].rotation_quaternion = (1, 0, 0, 0)
    upd()
    for s, sx in (('L', 1), ('R', -1)):
        rotate_world(rig, f'shoulder01.{s}', (0, -sx, 0), 4 + 12 * k)
    res = {}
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
        aim(rig, f'lowerarm01.{s}', f'lowerarm02.{s}', h - E, twist=CFG['twist_l'] * sx)
        res[s] = (E, h)
    return res


def grip_point(rig, s):
    w = head(rig, f'wrist.{s}')
    mid = head(rig, f'finger3-1.{s}') if f'finger3-1.{s}' in rig.pose.bones else tail(rig, f'wrist.{s}')
    return w.lerp(mid, 0.85)


def make_dumbbell(name):
    plate = simple_material('Plate', (0.06, 0.06, 0.065), rough=0.35)
    chrome = simple_material('Chrome', (0.85, 0.86, 0.88), rough=0.18, metal=1.0)
    parts = []
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.0155, depth=0.15, location=(0, 0, 0))
    h = bpy.context.active_object
    h.data.materials.append(chrome)
    parts.append(h)
    for z in (-1, 1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.072, depth=0.085, location=(0, 0, z * 0.118))
        p = bpy.context.active_object  # hexagon-ish rubber head
        bpy.ops.object.shade_smooth()
        bev = p.modifiers.new('B', 'BEVEL')
        bev.width = 0.008
        bev.segments = 3
        p.data.materials.append(plate)
        parts.append(p)
        bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.03, depth=0.012, location=(0, 0, z * 0.07))
        c = bpy.context.active_object
        c.data.materials.append(chrome)
        parts.append(c)
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name
    return o


def make_bench(seat_z, back_y):
    pad = simple_material('Pad', (0.07, 0.07, 0.075), rough=0.55)
    steel = simple_material('Steel', (0.55, 0.56, 0.58), rough=0.3, metal=1.0)

    def box(name, loc, dims, mat, bevel=0.015):
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
        o = bpy.context.active_object
        o.name = name
        o.scale = dims
        bpy.ops.object.transform_apply(scale=True)
        m = o.modifiers.new('B', 'BEVEL')
        m.width = bevel
        m.segments = 4
        bpy.ops.object.shade_smooth()
        o.data.materials.append(mat)
        return o

    seat_th = 0.07
    box('Seat', (0, back_y - 0.17, seat_z - seat_th / 2), (0.30, 0.36, seat_th), pad, 0.02)
    back = box('Back', (0, back_y + 0.035, seat_z + 0.40), (0.27, 0.07, 0.72), pad, 0.02)
    back.rotation_euler.x = math.radians(-8)
    # frame
    box('Rail', (0, back_y - 0.12, 0.10), (0.06, 0.70, 0.05), steel, 0.006)
    box('Post', (0, back_y - 0.17, (seat_z - seat_th) / 2 + 0.05), (0.05, 0.05, seat_z - seat_th - 0.05), steel, 0.006)
    box('BackPost', (0, back_y + 0.09, seat_z * 0.55), (0.05, 0.05, seat_z * 1.0), steel, 0.006)
    for y in (back_y - 0.45, back_y + 0.20):
        box('Foot', (0, y, 0.025), (0.42, 0.06, 0.05), steel, 0.006)


def evaluated_points(obj):
    dg = bpy.context.evaluated_depsgraph_get()
    e = obj.evaluated_get(dg)
    me = e.to_mesh()
    P = np.array([e.matrix_world @ v.co for v in me.vertices])
    e.to_mesh_clear()
    return P


def main():
    mode = os.environ.get('MODE', 'test')
    res = int(os.environ.get('RES', '540'))
    samples = int(os.environ.get('SPP', '32'))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    body, rig = build_body()
    seated_base(rig)
    arm_pose(rig, 0.0)
    # place on the floor: feet on z=0
    P = evaluated_points(body)
    rig.location.z -= P[:, 2].min()
    upd()
    P = evaluated_points(body)
    # seat: lowest point under the pelvis region
    hips = P[(np.abs(P[:, 0]) < 0.12) & (P[:, 1] > -0.05)]
    seat_z = hips[:, 2].min() + 0.004
    back_y = P[(P[:, 2] > seat_z + 0.15) & (P[:, 2] < seat_z + 0.45) & (np.abs(P[:, 0]) < 0.1)][:, 1].max() + 0.005
    print('seat', seat_z, 'back', back_y)
    make_bench(seat_z, back_y)
    dbs = {s: make_dumbbell('DB' + s) for s in ('L', 'R')}

    setup_render(res=res, samples=samples)
    setup_lights((0, 0, 0.9))
    add_shadow_catcher()
    cam = os.environ.get('CAM', 'hero')
    if cam == 'hero':
        add_camera((-1.95, -3.3, 1.4), (0.0, -0.05, 1.04), lens=55)
    elif cam == 'front':
        add_camera((0, -3.0, 1.2), (0, 0, 1.0), lens=50)
    elif cam == 'side':
        add_camera((3.0, -0.2, 1.2), (0, 0, 1.0), lens=50)

    def place_dbs():
        for s in ('L', 'R'):
            g = rig.matrix_world @ grip_point(rig, s)
            db = dbs[s]
            db.location = g
            db.rotation_euler = (0, math.radians(90), 0)

    if mode == 'test':
        for name, k in (('bot', 0.0), ('top', 1.0)):
            arm_pose(rig, k)
            place_dbs()
            bpy.context.scene.render.filepath = os.path.join(OUT, f'press_{cam}_{name}.png')
            t = time.time()
            bpy.ops.render.render(write_still=True)
            print(name, round(time.time() - t, 1))
    else:
        nf = int(os.environ.get('NF', '24'))
        fd = os.path.join(OUT, 'frames')
        os.makedirs(fd, exist_ok=True)
        for i in range(nf):
            k = i / (nf - 1)
            arm_pose(rig, k)
            place_dbs()
            bpy.context.scene.render.filepath = os.path.join(fd, f'f{i:03d}.png')
            t = time.time()
            bpy.ops.render.render(write_still=True)
            print('frame', i, round(time.time() - t, 1), flush=True)


main()
