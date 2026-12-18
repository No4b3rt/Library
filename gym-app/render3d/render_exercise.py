"""Render any exercise from specs/<slug>.json in the approved v6 look (plain Python; starts Blender).

    python render_exercise.py bicep-curl-dumbbell                       # stills k=0 and k=1 -> out/ex/<slug>/
    python render_exercise.py bicep-curl-dumbbell --mode frames --nf 24 # loop frames -> out/ex/<slug>/frames/
    python render_exercise.py --all --res 360x450 --spp 16              # quick sheet of every spec
Options are passed through to v3/render_press_v3.py (--device, --res, --spp, --ss ...).
Spec fields: name, pose (seated_bench | standing), primary, secondary (app muscle keys), params (staging pose
params; 'arm_keys' switches to the keyframed arm, see v3/exercise_motion.py), stage, cam, bulge, fal (look props).
"""
import argparse
import glob
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SPECS = os.path.join(HERE, 'specs')
BLENDER = os.environ.get('BLENDER', r'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe')


def load(slug):
    base = json.load(open(os.path.join(SPECS, '_base.json'), encoding='utf-8'))
    spec = json.load(open(os.path.join(SPECS, slug + '.json'), encoding='utf-8'))
    pose = base[spec.get('pose', 'seated_bench')]
    spec['params'] = dict(pose['params'], **spec.get('params', {}))
    spec['stage'] = dict(pose['stage'], **spec.get('stage', {}))
    spec['cam'] = dict(base['cam'], **spec.get('cam', {}))
    spec['args'] = base['args'] + spec.get('args', [])
    spec['slug'] = slug
    return spec


def command(spec, a, out):
    hook = os.path.join('v3', 'bake_hook.py' if a.bake else a.hook)
    cmd = [BLENDER, '-b', '--python-exit-code', '1', '--python', os.path.join('v3', 'render_press_v3.py'), '--',
           '--device', a.device, '--mode', a.mode, '--res', a.res, '--ss', '1', '--spp', str(a.spp),
           '--ks', a.ks, '--nf', str(a.nf), '--tag', spec['slug'], '--out', out,
           '--pre', hook, '--post', hook,
           '--secondary', ','.join(spec.get('secondary', [])),
           '--rpp', json.dumps({'PRIMARY': spec.get('primary', ['shoulders'])}),
           '--bulge', str(spec.get('bulge', 0.0)),
           '--cam', json.dumps(spec['cam']), '--stage', json.dumps(spec['stage']),
           '--params', json.dumps(spec['params'])] + spec['args']
    env = dict(os.environ, BAKE_OUT=os.path.abspath(os.path.join(a.bake, spec['slug'] + '.blend')) if a.bake else '',
               EXERCISE_SPEC=json.dumps(spec), FAL_PROPS=json.dumps(spec.get('fal', {})))
    return cmd, env


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('slugs', nargs='*')
    ap.add_argument('--all', action='store_true')
    ap.add_argument('--mode', default='stills', choices=('stills', 'frames'))
    ap.add_argument('--res', default='720x900')
    ap.add_argument('--spp', type=int, default=32)
    ap.add_argument('--nf', type=int, default=24)
    ap.add_argument('--ks', default='0,1')
    ap.add_argument('--device', default='gpu')
    ap.add_argument('--hook', default='exercise_hook.py', help='hook file in v3/ (e.g. body_map_hook.py)')
    ap.add_argument('--yaw', type=float, help='override the camera yaw')
    ap.add_argument('--bake', default='', help='folder: also save <slug>.blend with the motion baked to keyframes')
    ap.add_argument('--out', default=os.path.join(HERE, 'out', 'ex'))
    a = ap.parse_args()
    slugs = a.slugs or []
    if a.all:
        slugs = sorted(os.path.basename(p)[:-5] for p in glob.glob(os.path.join(SPECS, '*.json'))
                       if not os.path.basename(p).startswith('_'))
    if a.all:  # 'base_only': the finished motion lives in a hand-made .blend, not in the spec
        slugs = [x for x in slugs if not load(x).get('base_only')]
    bad = 0
    for slug in slugs:
        spec = load(slug)
        if a.yaw is not None:
            spec['cam']['yaw'] = a.yaw
        out = os.path.join(a.out, slug) if a.mode == 'stills' else os.path.join(a.out, slug, 'frames')
        os.makedirs(out, exist_ok=True)
        cmd, env = command(spec, a, out)
        log = os.path.join(a.out, slug + ('' if a.mode == 'stills' else '_frames') + '.log')
        with open(log, 'w', encoding='utf-8') as f:
            r = subprocess.run(cmd, cwd=HERE, env=env, stdout=f, stderr=subprocess.STDOUT)
        print(slug, 'ok' if r.returncode == 0 else 'FAILED (see %s)' % log, flush=True)
        bad += r.returncode != 0
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
