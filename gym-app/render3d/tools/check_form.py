"""Read-only technique check of a finished Blender Bridge scene: joint angles at the start / middle / peak frames and
orthographic side, front and top views.  blender -b out/bridge/<slug>.blend --python tools/check_form.py
Writes out/bridge/pomiar/<slug>_<frame>_<view>.png; the .blend is never saved."""
import math
import os

import bpy
from mathutils import Vector

slug = os.path.splitext(os.path.basename(bpy.data.filepath))[0]
out = os.path.join(os.path.dirname(bpy.data.filepath), 'pomiar')
sc, arm = bpy.context.scene, next(o for o in bpy.data.objects if o.type == 'ARMATURE')
P = lambda n: arm.matrix_world @ arm.pose.bones[n].head
ang = lambda a, b: math.degrees(a.angle(b))
UP = Vector((0, 0, 1))
sc.render.engine = 'BLENDER_WORKBENCH'
sc.display.shading.light, sc.display.shading.color_type = 'STUDIO', 'OBJECT'
sc.render.resolution_x = sc.render.resolution_y = 520
sc.render.film_transparent = False
cam = bpy.data.objects.new('CheckCam', bpy.data.cameras.new('CheckCam'))
cam.data.type, cam.data.ortho_scale = 'ORTHO', 2.6
sc.collection.objects.link(cam)
sc.camera = cam
for f in (1, 12, 24):
    sc.frame_set(f)
    bpy.context.view_layer.update()
    neck, hip = P('neck01'), (P('upperleg01.L') + P('upperleg01.R')) / 2
    torso = neck - hip
    across = (P('upperarm01.L') - P('upperarm01.R')).normalized()
    fwd = across.cross(UP).normalized()  # sign is settled by the toes
    toes = P('foot.L') - P('lowerleg01.L')
    if (arm.matrix_world @ arm.pose.bones['foot.L'].tail - P('foot.L')).dot(fwd) < 0:
        fwd = -fwd
    print(f'VT {slug} f{f}: torso from vertical {ang(torso, UP):.0f} ({"back" if torso.dot(fwd) < 0 else "forward"})'
          f' | shoulder z {P("upperarm01.L").z:.2f} neck z {neck.z:.2f} hip z {hip.z:.2f}'
          f' | hip xyz {tuple(round(c, 3) for c in hip)} | wrist to head L {(P("wrist.L") - P("head")).length:.2f} '
          f'R {(P("wrist.R") - P("head")).length:.2f} | spine bend '
          f'{ang(P("spine03") - P("spine05"), neck - P("spine02")):.0f}')
    for s in 'LR':
        sh, el, wr = P('upperarm01.' + s), P('lowerarm01.' + s), P('wrist.' + s)
        hp, kn, an = P('upperleg01.' + s), P('lowerleg01.' + s), P('foot.' + s)
        ua = el - sh
        print(f'VT   {s}: elbow {ang(sh - el, wr - el):.0f} | upper arm to torso {ang(ua, -torso):.0f}, above horizontal '
              f'{90 - ang(ua, UP):.0f}, forward of torso {ua.dot(fwd):+.2f} m | forearm from vertical {ang(wr - el, UP):.0f} | '
              f'wrist to shoulder: up {(wr - sh).z:+.2f} fwd {(wr - sh).dot(fwd):+.2f} side {abs((wr - sh).dot(across)):.2f} | '
              f'knee {ang(hp - kn, an - kn):.0f} hip {ang(neck - hp, kn - hp):.0f}')
    if f == 12:
        continue
    c = (neck + hip) / 2
    for name, d in (('side', across), ('front', fwd), ('top', UP)):
        cam.location = c + d * 6
        cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(out, f'{slug}_{f:02d}_{name}.png')
        bpy.ops.render.render(write_still=True)
