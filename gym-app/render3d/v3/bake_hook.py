"""--pre/--post hook: exercise_hook + the whole motion baked to keyframes, saved as one self-contained .blend.

For working on an exercise by hand (or through a Blender MCP bridge), without the python pipeline: frames
1..2*BAKE_NF-2 are a seamless ping-pong loop (k eased 0 -> 1 -> 0). Env: BAKE_OUT = .blend path, BAKE_NF = 24.
"""
import math
import os
import runpy
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_HOOK = runpy.run_path(os.path.join(HERE, 'exercise_hook.py'))
pre = _HOOK['pre']


def _set_k(main, body, rig, stage, k):
    main.staging.pose_press(body, rig, k, stage['params'])
    kbs = body.data.shape_keys.key_blocks if body.data.shape_keys else {}
    for name, p in (('delt_bulge', 1), ('axilla', 2), ('pec_flat', 2)):
        if name in kbs:
            kbs[name].value = k ** p
    cs = body.modifiers.get('CorrSmooth')
    if cs is not None:
        k0 = body.get('cs_k0', 0.55)
        cs.factor = k0 + (1 - k0) * k
        cs.keyframe_insert('factor')
    bpy.context.view_layer.update()


def post(scene, body, rig, stage, cam, W, H, args):
    _HOOK['post'](scene, body, rig, stage, cam, W, H, args)
    main = sys.modules['__main__']
    nf = int(os.environ.get('BAKE_NF', '24'))
    n = 2 * nf - 2
    scene.render.fps = 24
    scene.frame_start, scene.frame_end = 1, n
    dbs = list(stage['dumbbells'].values())
    for i in range(n):
        scene.frame_set(i + 1)
        _set_k(main, body, rig, stage, 0.5 - 0.5 * math.cos(2 * math.pi * i / n))
        f = i + 1
        for pb in rig.pose.bones:
            pb.keyframe_insert('location', frame=f)
            pb.keyframe_insert('rotation_quaternion' if pb.rotation_mode == 'QUATERNION' else 'rotation_euler', frame=f)
            pb.keyframe_insert('scale', frame=f)
        rig.keyframe_insert('location', frame=f)
        for o in dbs:
            o.keyframe_insert('location', frame=f)
            o.keyframe_insert('rotation_quaternion' if o.rotation_mode == 'QUATERNION' else 'rotation_euler', frame=f)
        if body.data.shape_keys:
            for kb in body.data.shape_keys.key_blocks[1:]:
                kb.keyframe_insert('value', frame=f)
        cs = body.modifiers.get('CorrSmooth')
        if cs is not None:
            cs.keyframe_insert('factor', frame=f)
    scene.frame_set(1)
    try:
        bpy.ops.file.pack_all()
    except RuntimeError as e:
        print('[bake] pack', e)
    out = os.path.abspath(os.environ['BAKE_OUT'])
    bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)
    print('[bake] saved', out, 'frames', n)
