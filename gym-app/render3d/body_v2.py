"""v2 body: athletic MakeHuman (CC0) + ideal proportions, subdivided rest mesh (vertex groups kept) + rig."""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import bpy

from athlete import ATHLETE
from mhbody import build_human


def build(subdiv=2, extra=()):
    kw = dict(ATHLETE)
    kw['weight'] = 0.30
    kw['extra'] = list(kw['extra']) + [
        ('macrodetails/proportions/male-young-maxmuscle-minweight-idealproportions.target', 0.6),
        ('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions.target', 0.4),
        ('torso/torso-vshape-incr.target', 0.35),
        ('measure/measure-shoulder-dist-incr.target', 0.35),
    ] + list(extra)
    body, rig, joints = build_human(**kw)
    arm_mod = body.modifiers['Armature']
    body.modifiers.remove(arm_mod)
    if subdiv:
        bpy.context.view_layer.objects.active = body
        sub = body.modifiers.new('Sub', 'SUBSURF')
        sub.levels = subdiv
        sub.render_levels = subdiv
        bpy.ops.object.modifier_apply(modifier=sub.name)
    mod = body.modifiers.new('Armature', 'ARMATURE')
    mod.object = rig
    for p in body.data.polygons:
        p.use_smooth = True
    return body, rig


if __name__ == '__main__':
    import time
    bpy.ops.wm.read_factory_settings(use_empty=True)
    t = time.time()
    b, r = build()
    print('verts', len(b.data.vertices), 'groups', len(b.vertex_groups), round(time.time() - t, 1), 's')
