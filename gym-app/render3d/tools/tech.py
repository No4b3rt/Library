"""Print the technique notes of one exercise: python tools/tech.py <slug>"""
import glob, json, os, sys
for f in glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'technika', '*.json')):
    d = json.load(open(f, encoding='utf-8'))
    for x in (d if isinstance(d, list) else d.get('exercises', [])):
        if x['slug'] == sys.argv[1]:
            for k in ('setup', 'start', 'peak', 'hold', 'mistakes', 'picture', 'app_text'):
                print('T', k, ':', x.get(k))
