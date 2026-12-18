"""Body map renders (v3/body_map_hook.py) -> one WebP strip per view for web/src/lib/grafikaTreningu.ts.

    python tools/body_map_layers.py out/bodymap/front ../web/public/share/body-front.webp

Cell 0 is the unlit body, cells 1..n one transparent layer per muscle (order MUSCLES): the lit render, alpha = how
much its colour differs from the unlit body. Layers stack in any combination on top of cell 0."""
import os
import sys

import numpy as np
from PIL import Image

MUSCLES = ('chest', 'shoulders', 'triceps', 'biceps', 'forearms', 'abs', 'back', 'lats', 'traps', 'lower_back',
           'glutes', 'quads', 'hamstrings', 'adductors', 'abductors', 'calves')
H = 800


def load(folder, name):
    return np.asarray(Image.open(os.path.join(folder, name + '.png')).convert('RGBA')).astype(np.float32)


def main(folder, dst):
    base = load(folder, 'base')
    under = load(folder, 'under')  # same body without the shorts
    cells = [base]
    for m in MUSCLES:
        a = load(folder, m)
        # chroma (red minus blue) ignores small changes in shading and render noise
        d = (a[..., 0] - a[..., 2]) - (under[..., 0] - under[..., 2])
        t = np.clip((d - 14) / 70, 0, 1)
        if m == 'abs':  # stop at the waistband
            t = t * (np.abs(base[..., :3] - under[..., :3]).max(axis=-1) < 24)
        if m == 'adductors':  # inner thigh only, faded out towards the groin
            y = np.linspace(0, 1, t.shape[0])[:, None]
            t = t * np.clip((y - 0.545) / 0.05, 0, 1)
        a[..., 3] = base[..., 3] * t
        print(f'{m:11s} {100 * (t > 0.5).sum() / (base[..., 3] > 128).sum():5.1f} % of the body')
        cells.append(a)
    h, w = base.shape[:2]
    cw = round(w * H / h)
    strip = Image.new('RGBA', (cw * len(cells), H))
    for i, c in enumerate(cells):
        strip.paste(Image.fromarray(c.round().astype(np.uint8)).convert('RGBa').resize((cw, H), Image.LANCZOS).convert('RGBA'), (i * cw, 0))
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
    strip.save(dst, quality=86, method=6)
    print(dst, strip.size, os.path.getsize(dst) // 1024, 'KB')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
