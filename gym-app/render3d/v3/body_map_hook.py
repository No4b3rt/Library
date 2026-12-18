"""--pre/--post hook: one render per muscle group of the standing body (spec specs/_body-map.json), for the app's
workout summary graphic. Env BODY_MAP_OUT = folder; writes base.png, under.png and <muscle>.png (RGBA, only that group lit).
tools/body_map_layers.py turns them into small web layers."""
import os
import runpy
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
_HOOK = runpy.run_path(os.path.join(HERE, 'exercise_hook.py'))
MUSCLES = ('chest', 'shoulders', 'triceps', 'biceps', 'forearms', 'abs', 'back', 'lats', 'traps', 'lower_back',
           'glutes', 'quads', 'hamstrings', 'adductors', 'abductors', 'calves')


def pre(scene, body, rig, args):
    main = sys.modules['__main__']
    orig = main.muscle_attributes

    def wrapped(*a, **k):
        r, nb = orig(*a, **k)
        main.body_map_r = r  # pre and post run in separate namespaces
        return r, nb
    main.muscle_attributes = wrapped
    _HOOK['pre'](scene, body, rig, args)


def post(scene, body, rig, stage, cam, W, H, args):
    main = sys.modules['__main__']
    _HOOK['post'](scene, body, rig, stage, cam, W, H, args)
    for o in stage['dumbbells'].values():
        o.hide_render = True
    out = os.path.abspath(os.environ['BODY_MAP_OUT'])

    def shot(name, hp=None):
        # the look material reads the 'hp' field at render time: a new highlight needs no rebuild
        if hp is not None:
            main.look.write_attr(body, 'hp', hp)
            body.data.update()
        main.render_k(body, rig, stage, 0.0, os.path.join(out, name + '.png'))

    n = len(body.data.vertices)
    off = np.full(n, -0.1, np.float32)
    main.look.write_attr(body, 'hs', off)
    shot('base', off)
    # the highlight shows through the shorts: layers are measured against the same body without the cloth
    for o in scene.objects:
        if 'shorts' in o.name.lower():
            o.hide_render = True
    for a in ('tanq_backing', 'shorts'):
        if a in body.data.attributes:
            main.look.write_attr(body, a, np.zeros(n, np.float32))
    shot('under', off)
    for m in MUSCLES:
        hp, _ = main.anatomy.highlight(main.body_map_r, {m}, ())
        shot(m, hp)
        print('[body_map]', m, int((hp > 0).sum()), 'vertices', flush=True)
