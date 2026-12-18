"""--pre/--post hook for render_press_v3 that renders any exercise from a spec (render_exercise.py sets the env).

Env:
    EXERCISE_SPEC  JSON of the exercise spec (see specs/README.md): 'pose' (seated_bench | standing), ...
    LOOK_HOOK      path of the look hook to chain (default: out/fal/chatgpt/gpt/hook6.py = approved v6 look)
pre:  installs the keyframed arm motion (exercise_motion) and, for standing lifts, a bench-less stage;
      then runs the look hook's pre (proportions).
post: runs the look hook's post (materials, shorts, hair, lights) and hides the unused bench.
"""
import json
import os
import runpy
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import exercise_motion  # noqa: E402

_LOOK = None


def _spec():
    return json.loads(os.environ.get('EXERCISE_SPEC', '{}'))


def _look():
    global _LOOK
    if _LOOK is None:
        p = os.environ.get('LOOK_HOOK') or os.path.join(ROOT, 'out', 'fal', 'chatgpt', 'gpt', 'hook6.py')
        _LOOK = runpy.run_path(p)
    return _LOOK


def _staging():
    return sys.modules.get('staging_v3') or sys.modules['staging']


def build_stage_standing(st, body, rig, params=None, **_kw):
    """Standing lifts: feet flat on z = 0, no bench (an invisible one is kept for code that expects it)."""
    import bpy
    P = st._p(params)
    st.calibrate_girdle(body, rig, P)
    rig.location = (0.0, 0.0, 0.0)
    st._upd()
    P['_hip_rest_z'] = st._rest_head(rig, 'upperleg01.L').z
    # _pose_legs puts the ankle (hip_h - ankle height) below the hip: a straight leg needs hip_h = leg + ankle
    hip_r, knee_r = st._rest_head(rig, 'upperleg01.L'), st._rest_head(rig, 'lowerleg01.L')
    ank_r = st._rest_head(rig, 'foot.L')
    leg = (knee_r - hip_r).length + (ank_r - knee_r).length
    P['hip_h'] = leg * P.get('stand_knee', 0.995) + st._foot_ankle_height(rig, body, 'L', P['foot_pitch_L'])
    st.pose_press(body, rig, 0.0, P)
    V = st.evaluated_points(body, deform_only=True)
    M = st._masks(body)
    feet = np.concatenate([V[M['foot_L']], V[M['foot_R']]])
    z_floor = float(feet[:, 2].min())
    rig.location = (0.0, 0.0, -z_floor)
    st._upd()
    hip = (np.array(rig.pose.bones['upperleg01.L'].head) + np.array(rig.pose.bones['upperleg01.R'].head)) / 2
    bench = st.make_flat_bench()
    bench.location = (0.0, 3.0, 0.0)
    bench.hide_render = True
    bench.hide_viewport = True
    dbs = {s: st.make_plate_dumbbell('Dumbbell_' + s) for s, _ in st.SIDES}
    st.place_dumbbells(rig, dbs, P)
    st.add_shoulder_corrective(body, rig, P)
    stage = dict(bench=bench, dumbbells=dbs, pad_top=0.0, rig_location=tuple(rig.location),
                 seat_point=(float(hip[0]), float(hip[1]), float(hip[2] - z_floor)), facing=(0.0, -1.0, 0.0),
                 bench_yaw=0.0, bench_inset=0.13, params=P, standing=True)
    pts = []
    for k in (0.0, 0.25, 0.5, 0.75, 1.0):
        st.pose_press(body, rig, k, P)
        pts.append(st.evaluated_points(body, step=7))
        for s, _ in st.SIDES:
            pts.append(st.evaluated_points(dbs[s], step=3))
    pts = np.concatenate(pts)
    st.pose_press(body, rig, 0.0, P)
    stage['subject_points'] = pts
    stage['bbox_min'] = pts.min(axis=0)
    stage['bbox_max'] = pts.max(axis=0)
    bpy.context.scene['stg_points'] = pts[::3].ravel().tolist()
    return stage


def pre(scene, body, rig, args):
    st = _staging()
    exercise_motion.install(st)
    spec = _spec()
    if spec.get('discs'):  # lighter dumbbells for isolation lifts: [[radius, thickness], ...] outward
        st.DB_DIMS['discs'] = tuple(tuple(d) for d in spec['discs'])
    if spec.get('pose') == 'standing':
        st.build_stage = lambda body, rig, params=None, **kw: build_stage_standing(st, body, rig, params, **kw)
        main = sys.modules['__main__']
        orig = main.contact_shadows

        def shadows(body, stage, W, H, depth=0.07):
            if not stage.get('standing'):
                return orig(body, stage, W, H, depth)
            b = stage['bench']
            saved = b['pad_half']
            b['pad_half'] = (0.0, 0.0)
            try:
                out = orig(body, stage, W, H, depth)
            finally:
                b['pad_half'] = saved
            return out[:2]  # soles only (the bench feet entries come last)

        main.contact_shadows = shadows
    _look()['pre'](scene, body, rig, args)


def post(scene, body, rig, stage, cam, W, H, args):
    _look()['post'](scene, body, rig, stage, cam, W, H, args)
