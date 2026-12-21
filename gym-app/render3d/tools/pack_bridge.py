"""Finished frames from the Blender Bridge route -> app files + a contact sheet to look at.

    python tools/pack_bridge.py <slug> [--install [--thumb]]
Reads out/bridge/frames/<slug>/f000..f023.png (RGBA, made in Blender; not changed), checks them, writes
(an exercise in CYCLE has any number of frames: one full cycle that only plays forward, never backwards)
out/bridge/enc/<slug>.* and out/bridge/sheet_<slug>.png. --install copies the loop to the app and lists the slug.
"""
import hashlib, json
import os
import re
import shutil
import subprocess
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(os.path.dirname(ROOT), 'web')
B = os.path.join(ROOT, 'out', 'bridge')
BG = (31, 33, 37, 255)
CYCLE = {'farmers-walk', 'walking-lunge', 'running', 'treadmill', 'cycling', 'rowing-machine', 'stair-climber', 'jump-rope',
         'mountain-climber', 'clean-and-press', 'burpee'}
slug = sys.argv[1]
src, enc = os.path.join(B, 'frames', slug), os.path.join(B, 'enc')
work = os.path.join(B, 'work', slug)
shutil.rmtree(work, ignore_errors=True)
os.makedirs(os.path.join(work, 'comp'))
count = len([f for f in os.listdir(src) if re.fullmatch(r'f\d{3}\.png', f)]) if slug in CYCLE else 24
ims, edge = [], []
for i in range(count):
    im = Image.open(os.path.join(src, f'f{i:03d}.png'))
    if im.mode != 'RGBA' or im.size != (720, 900):
        sys.exit(f'f{i:03d}: {im.mode} {im.size}, expected RGBA 720x900')
    a = np.asarray(im)[..., 3] > 40
    if a.mean() < 0.02:
        sys.exit(f'f{i:03d}: empty frame')
    if a[0].any() or a[-1].any() or a[:, 0].any() or a[:, -1].any():
        edge.append(i)
    c = Image.new('RGBA', im.size, BG)
    c.alpha_composite(im)
    ims.append(c.convert('RGB'))
    shutil.copy(os.path.join(src, f'f{i:03d}.png'), work)
    ims[-1].save(os.path.join(work, 'comp', f'f{i:03d}.png'))
if slug in CYCLE:
    ims.append(ims[0])  # the last step shows whether the cycle closes
step = [float(np.abs(np.asarray(a, np.float32) - np.asarray(b, np.float32)).mean()) for a, b in zip(ims, ims[1:])]
print('touches the frame edge:', edge or 'no', '| frame-to-frame change', ' '.join(f'{s:.1f}' for s in step))
sheet = Image.new('RGB', (4 * 480, 2 * 600), BG[:3])
for n, i in enumerate(round(k * (count - 1) / 7) for k in range(8)):
    sheet.paste(ims[i].resize((480, 600), Image.LANCZOS), (n % 4 * 480, n // 4 * 600))
sheet.save(os.path.join(B, f'sheet_{slug}.png'))
subprocess.run([sys.executable, os.path.join(ROOT, 'core', 'encode_loop.py'), '--frames', work, '--out', enc, '--name', slug,
                '--no-alpha'] + (['--cycle', '--fps', '24'] if slug in CYCLE else []), check=True)
if '--install' in sys.argv:
    for e in ('.webm', '.mp4', '_poster.webp'):
        shutil.copy(os.path.join(enc, slug + e), os.path.join(WEB, 'public', 'anim'))
    p = os.path.join(WEB, 'src', 'lib', 'exerciseAnims.json')
    s = sorted(set(json.load(open(p))) | {slug})
    open(p, 'w', newline='\n').write('[\n' + ',\n'.join(f'"{x}"' for x in s) + '\n]')
    tj = os.path.join(WEB, 'src', 'lib', 'exerciseThumbs.json')
    thumbs = set(json.load(open(tj)))
    # no drawn thumbnail yet, or (--thumb) the drawn one shows the exercise wrongly: use the peak frame
    if '--thumb' in sys.argv or slug not in thumbs:
        im = Image.open(os.path.join(src, f'f{count - 1 if slug not in CYCLE else 0:03d}.png'))
        l, t, r, b = im.getbbox()
        n = int(max(r - l, b - t) * 1.08)
        x, y = (l + r - n) // 2, (t + b - n) // 2
        c = Image.new('RGBA', (n, n), (31, 33, 35, 255))
        c.alpha_composite(im.crop((x, y, x + n, y + n)))
        c.convert('RGB').resize((256, 256), Image.LANCZOS).save(os.path.join(WEB, 'public', 'exercises', slug + '.webp'), quality=88)
        if slug not in thumbs:
            open(tj, 'w', newline='\n').write(json.dumps(sorted(thumbs | {slug}), indent=1) + '\n')
    vp = os.path.join(WEB, 'src', 'lib', 'animVersions.json')
    vers = json.load(open(vp)) if os.path.exists(vp) else {}
    h = hashlib.sha1()
    for f in (os.path.join(WEB, 'public', 'anim', slug + e) for e in ('.webm', '.mp4', '_poster.webp')):
        h.update(open(f, 'rb').read())
    th = os.path.join(WEB, 'public', 'exercises', slug + '.webp')
    if os.path.exists(th):
        h.update(open(th, 'rb').read())
    vers[slug] = h.hexdigest()[:8]  # new URL for a re-rendered loop: the CDN caches /anim for a day
    open(vp, 'w', newline='\n').write(json.dumps(vers, indent=1, sort_keys=True) + '\n')
    print('installed', slug, len(s), 'loops')
