"""AI-generated exercise thumbnails (gpt-image-2 through fal.ai) for the TANQ exercise lists.

    python tools/thumbs-ai/generate.py --slugs bench-press-barbell,squat-barbell   # some
    python tools/thumbs-ai/generate.py --all [--force] [--jobs 4]                    # every library slug

Needs the fal.ai key in env FAL_KEY (or --key-file PATH). Run tools/thumbs-ai/export_library.ts first
(writes work/library.json). Raw 1024 px images go to tools/thumbs-ai/work/raw/ (gitignored); the app gets
256 px WebP files in web/public/exercises/<slug>.webp and the slug list in web/src/lib/exerciseThumbs.json.
With --style-ref PNG every image is made with the edit endpoint and that image as a style reference, so the
whole set shares one look. A slug whose raw image exists is skipped unless --force.
"""
import argparse
import base64
import json
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
from scenes import HIGHLIGHT, MUSCLE_EN, SCENES  # noqa: E402

HERE = Path(__file__).parent
APP = HERE.parent.parent
WORK = HERE / 'work'
RAW = WORK / 'raw'
OUT = APP / 'web' / 'public' / 'exercises'
MANIFEST = APP / 'web' / 'src' / 'lib' / 'exerciseThumbs.json'
QUEUE = 'https://queue.fal.run'
BG = '#1F2125'          # --surface-2 of the app: the .thumb tile background
THUMB_PX = 256

STYLE = (
    'Polished 3D anatomical fitness illustration in the style of a premium workout app exercise icon. '
    'One lean, athletic adult man with short dark hair and dark charcoal athletic shorts{feet}. '
    'His skin is a smooth matte light-grey anatomical surface (no realistic skin texture, no skin colour) with '
    'clearly sculpted, softly shaded muscle definition, like a clean anatomy model. '
    '{highlight} '
    'Gym equipment is matte black and medium-grey steel, simple and realistic. '
    'The entire body and all equipment are fully inside the frame, centred, filling about 85 percent of the '
    'square image height, with a small even margin; nothing is cropped. '
    'Background: one perfectly flat, solid, uniform dark charcoal colour {bg} edge to edge, no floor line, '
    'no cast shadow, no gradient, no vignette, no scenery. '
    'No text, no letters, no numbers, no labels, no arrows, no logo, no watermark, no border, no UI.'
)


def highlight_text(slug, lib):
    pri, sec = HIGHLIGHT.get(slug, ([lib['muscleGroup']], list(lib['secondary'])))
    pri = [MUSCLE_EN[k] for k in pri if k in MUSCLE_EN]
    sec = [MUSCLE_EN[k] for k in sec if k in MUSCLE_EN and k not in pri]
    t = ''
    if pri:
        t = ('The working muscles - ' + ', '.join(pri) + ' - are coloured a saturated bright orange (#F98924) '
             'with the same soft shading, crisp anatomical outlines and no glow.')
    if sec:
        t += (' Secondary muscles - ' + ', '.join(sec) + ' - are coloured a muted light orange-tan (#C99A6E).')
    return t + ' All other muscles stay light grey.'


def build_prompt(slug, lib, style_ref=False):
    scene, view = SCENES[slug]
    feet = ', wearing grey sneakers' if 'sneakers' in scene or 'running shoes' in scene else ', barefoot'
    p = (f'Square 1:1 image. The man is {scene}. Camera: {view}, eye level unless stated. '
         + STYLE.format(feet=feet, highlight=highlight_text(slug, lib), bg=BG))
    if style_ref:
        p = ('Use the reference image ONLY as the style guide: copy its rendering style, the man\'s look, the grey '
             'skin, the orange highlight colour, the lighting and the flat background colour exactly, but draw a '
             'completely new pose, new equipment and new highlighted muscles as described here. ') + p
    return p


def load_key(key_file):
    k = os.environ.get('FAL_KEY', '').strip()
    if not k and key_file:
        k = Path(key_file).read_text(encoding='utf-8').splitlines()[0].strip()
    if not k:
        sys.exit('no fal.ai key: set FAL_KEY or pass --key-file')
    return k


def fal_run(key, model, payload, timeout=300):
    h = {'Authorization': f'Key {key}', 'Content-Type': 'application/json'}
    for attempt, wait in enumerate((2, 5, 10, None)):
        try:
            r = requests.post(f'{QUEUE}/{model}', headers=h, json=payload, timeout=60)
            if r.status_code in (400, 422):
                raise RuntimeError(f'refused {r.status_code}: {r.text[:300]}')
            if r.status_code in (401, 403):      # bad key or locked account (e.g. exhausted balance): no retry
                raise RuntimeError(f'refused {r.status_code}: {r.text[:300]}')
            r.raise_for_status()
            j = r.json()
            t0 = time.time()
            while True:
                s = requests.get(j['status_url'], headers=h, timeout=30).json()
                if s.get('status') == 'COMPLETED':
                    break
                if s.get('status') in ('ERROR', 'FAILED'):
                    raise RuntimeError(f'failed: {str(s)[:300]}')
                if time.time() - t0 > timeout:
                    raise TimeoutError('fal timeout')
                time.sleep(1.5)
            res = requests.get(j['response_url'], headers=h, timeout=60).json()
            url = (res.get('images') or [{}])[0].get('url') or (res.get('image') or {}).get('url')
            data = requests.get(url, timeout=120).content
            if len(data) < 1024:
                raise RuntimeError('empty result')
            return data
        except RuntimeError as e:
            if 'refused' in str(e) or wait is None:
                raise
            time.sleep(wait)
        except (requests.RequestException, TimeoutError, KeyError):
            if wait is None:
                raise
            time.sleep(wait)


HERO_PX = 640  # bok obrazu na stronie ćwiczenia (ok. 2× szerokość kafelka na telefonie)


def make_thumb(raw_png, out_webp, margin=0.06):
    """Square crop around the subject (the model leaves wide margins; the tile is only ~40 px) and the
    background evened out to exactly BG, so the image blends into the .thumb tile."""
    import numpy as np
    a = np.asarray(Image.open(raw_png).convert('RGB')).astype(np.float32)
    edge = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bg_found = np.median(edge, axis=0)
    dist = np.abs(a - bg_found).max(axis=2)
    alpha = np.clip((dist - 6.0) / 14.0, 0.0, 1.0)[..., None]       # background -> 0, subject -> 1
    bg = np.array([int(BG[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
    a = a * alpha + bg * (1.0 - alpha)
    ys, xs = np.nonzero(alpha[..., 0] > 0.5)
    if len(ys):
        cy, cx = (ys.min() + ys.max()) / 2, (xs.min() + xs.max()) / 2
        half = max(ys.max() - ys.min(), xs.max() - xs.min()) / 2 * (1 + 2 * margin)
    else:
        cy, cx, half = a.shape[0] / 2, a.shape[1] / 2, min(a.shape[:2]) / 2
    im = Image.fromarray(a.round().clip(0, 255).astype(np.uint8))
    box = (cx - half, cy - half, cx + half, cy + half)
    canvas = Image.new('RGB', (int(2 * half), int(2 * half)), tuple(int(v) for v in bg))
    canvas.paste(im, (int(round(-box[0])), int(round(-box[1]))))   # outside the image stays BG
    canvas.resize((THUMB_PX, THUMB_PX), Image.LANCZOS).save(out_webp, 'WEBP', quality=82, method=6)
    # duży obraz na stronę ćwiczenia (zamiast figurki SVG): public/exercises/hero/<slug>.webp
    hero = Path(out_webp).parent / 'hero' / Path(out_webp).name
    hero.parent.mkdir(exist_ok=True)
    side = min(HERO_PX, canvas.width)
    canvas.resize((side, side), Image.LANCZOS).save(hero, 'WEBP', quality=80, method=6)


def write_manifest():
    slugs = sorted(p.stem for p in OUT.glob('*.webp'))
    MANIFEST.write_text(json.dumps(slugs, indent=1) + '\n', encoding='utf-8')
    return len(slugs)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--slugs', default='')
    ap.add_argument('--all', action='store_true')
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--jobs', type=int, default=4)
    ap.add_argument('--quality', default='high', choices=('low', 'medium', 'high'))
    ap.add_argument('--style-ref', default='', help='PNG used as a style reference (edit endpoint)')
    ap.add_argument('--key-file', default='')
    ap.add_argument('--tag', default='', help='suffix for raw files (A/B tests); no thumbs are written')
    ap.add_argument('--thumbs-only', action='store_true', help='rebuild the WebP thumbs from existing raws')
    a = ap.parse_args()
    lib = {e['slug']: e for e in json.loads((WORK / 'library.json').read_text(encoding='utf-8'))}
    slugs = list(lib) if a.all else [s for s in a.slugs.split(',') if s]
    missing = [s for s in slugs if s not in SCENES]
    if missing:
        sys.exit(f'no scene for: {missing}')
    RAW.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    if a.thumbs_only:
        for s in slugs:
            if (RAW / f'{s}.png').exists():
                make_thumb(RAW / f'{s}.png', OUT / f'{s}.webp')
        print('manifest', write_manifest())
        return
    key = load_key(a.key_file)
    ref_uri = None
    if a.style_ref:
        ref_uri = 'data:image/png;base64,' + base64.b64encode(Path(a.style_ref).read_bytes()).decode()

    def one(s):
        raw = RAW / f'{s}{a.tag}.png'
        if raw.exists() and not a.force:
            return s, 'skip'
        payload = {'prompt': build_prompt(s, lib[s], bool(ref_uri)), 'quality': a.quality,
                   'image_size': {'width': 1024, 'height': 1024}}
        model = 'openai/gpt-image-2'
        if ref_uri:
            model += '/edit'
            payload['image_urls'] = [ref_uri]
        t = time.time()
        try:
            raw.write_bytes(fal_run(key, model, payload))
        except Exception as e:  # noqa: BLE001
            return s, f'ERROR {e}'
        if not a.tag:
            make_thumb(raw, OUT / f'{s}.webp')
        return s, f'ok {time.time() - t:.0f}s'

    with ThreadPoolExecutor(a.jobs) as ex:
        for s, st in ex.map(one, slugs):
            print(f'{s}: {st}', flush=True)
    if not a.tag:
        print('manifest', write_manifest())


if __name__ == '__main__':
    main()
