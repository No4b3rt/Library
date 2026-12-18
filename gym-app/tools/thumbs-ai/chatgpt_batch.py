"""Free-ChatGPT route for the exercise thumbnails (see chatgpt_helpers.js).

  python tools/thumbs-ai/chatgpt_batch.py next 3   -> JSON {slug: full prompt} for the next exercises without a thumb
  python tools/thumbs-ai/chatgpt_batch.py import   -> moves Downloads/tanqthumb_<slug>.png into work/raw/, builds the
                                                      WebP thumbs and the manifest, prints what it imported
  python tools/thumbs-ai/chatgpt_batch.py status   -> how many thumbs exist / are missing
Run from gym-app/.
"""
import json
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import generate as g  # noqa: E402

DOWNLOADS = Path.home() / 'Downloads'


def library():
    return {e['slug']: e for e in json.loads((g.WORK / 'library.json').read_text(encoding='utf-8'))}


def missing(lib):
    have = {p.stem for p in g.OUT.glob('*.webp')}
    return [s for s in lib if s not in have]


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'status'
    lib = library()
    if cmd == 'next':
        n = int(sys.argv[2]) if len(sys.argv) > 2 else 3
        todo = missing(lib)[:n]
        print(json.dumps({s: 'Generate an image. ' + g.build_prompt(s, lib[s]) for s in todo}, indent=1))
    elif cmd == 'import':
        g.RAW.mkdir(parents=True, exist_ok=True)
        done = []
        for f in sorted(DOWNLOADS.glob('tanqthumb_*.png')):
            s = f.stem[len('tanqthumb_'):]
            if s not in lib:
                print('unknown slug, left in Downloads:', f.name)
                continue
            shutil.move(str(f), g.RAW / f'{s}.png')
            g.make_thumb(g.RAW / f'{s}.png', g.OUT / f'{s}.webp')
            done.append(s)
        print('imported', done)
        print('manifest', g.write_manifest())
    else:
        m = missing(lib)
        print(f'{len(lib) - len(m)} of {len(lib)} done, {len(m)} missing')


if __name__ == '__main__':
    main()
