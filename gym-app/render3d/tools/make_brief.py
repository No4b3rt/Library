"""Technique files + target sheet for one ChatGPT batch, from out/bridge/technika/<name>.json.

    python tools/make_brief.py push pull lower
Writes out/bridge/technika/<name>.md (read by ChatGPT through Blender) and <name>.jpg (target pictures, numbered, the wrong
ones marked) and checks that every slug has two sources."""
import json
import os
import re
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.dirname(ROOT)
T = os.path.join(ROOT, 'out', 'bridge', 'technika')
RAW = os.path.join(APP, 'tools', 'thumbs-ai', 'work', 'raw')
lib = {m[0]: m[1:] for m in re.findall(r"^\s+\['([a-z0-9-]+)', '([^']+)', '(\w+)', '(\w+)'(?:, \[([^\]]*)\])?",
       open(os.path.join(APP, 'server', 'src', 'db', 'exercise-library.ts'), encoding='utf-8').read(), re.M)}


def app_steps(slug):
    """The steps the user reads in the app next to the loop."""
    for n in (1, 2, 3):
        t = open(os.path.join(APP, 'server', 'src', 'db', 'content', f'part{n}.ts'), encoding='utf-8').read()
        m = re.search(r"^  '" + re.escape(slug) + r"': \{\s+steps: \[(.*?)\n    \],", t, re.M | re.S)
        if m:
            return re.findall(r"^\s+'(.*)',$", m[1], re.M)
    return []


if sys.argv[1] == '--steps':
    print('\n'.join(f'APP {i}. {k}' for i, k in enumerate(app_steps(sys.argv[2]), 1)) or '!! no steps in the app')
    sys.exit()
font = ImageFont.truetype('arial.ttf', 20)
n = int(os.environ.get('START', 1))
for name in sys.argv[1:]:
    items = json.load(open(os.path.join(T, name + '.json'), encoding='utf-8'))
    md = [f'# Technika: {name}', '', 'O ruchu decyduje ten opis, nie obraz docelowy. Katy: 180 = prosto.', '']
    cols = min(4, len(items))
    sheet = Image.new('RGB', (cols * 480, -(-len(items) // cols) * 520), (20, 21, 24))
    d = ImageDraw.Draw(sheet)
    for i, x in enumerate(items):
        pl, prim, _, sec = lib[x['slug']]
        if len({s['url'].split('/')[2] for s in x['sources']}) < 2:
            print('!! fewer than two sources:', x['slug'])
        bad = not x['picture'].lower().startswith('ok')
        md += [f"## {n}. {x['slug']} ({pl})", f"- Podswietlenie: hp = {prim}; hs = {sec.replace(chr(39), '') or 'brak'}",
               f"- Sprzet i ustawienie: {x['setup']}", f"- Klatka 1: {x['start']}", f"- Klatka 24: {x['peak']}",
               f"- Stale w kazdej klatce: {x['hold']}", f"- Typowe bledy animacji: {x['mistakes']}",
               f"- Obraz docelowy: {x['picture']}",
               '- Kroki w aplikacji, obok petli (kazdy musi byc widoczny w ruchu): ' + ' '.join(app_steps(x['slug'])), '']
        c, r = i % cols * 480, i // cols * 520
        p = os.path.join(RAW, x['slug'] + '.png')
        if os.path.exists(p):
            sheet.paste(Image.open(p).convert('RGB').resize((480, 480), Image.LANCZOS), (c, r + 40))
        d.text((c + 8, r + 8), f"{n}. {x['slug']}" + ('  BRAK OBRAZU' if not os.path.exists(p) else '  OBRAZ Z BLEDEM' if bad else ''),
               fill=(255, 120, 90) if bad else (230, 230, 230), font=font)
        n += 1
    open(os.path.join(T, name + '.md'), 'w', encoding='utf-8', newline='\n').write('\n'.join(md))
    sheet.save(os.path.join(T, name + '.jpg'), quality=88)
    print(name, len(items), 'exercises, next number', n)
