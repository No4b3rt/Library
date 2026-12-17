"""Copy the pipeline from a scratch working dir (the old cloud sandbox layout) into this repo folder and make
it portable. Deterministic and idempotent: re-run it whenever the scratch copy changed (e.g. v3 work).

    python3 tools/port_scratch.py SRC_R3D [--dst ROOT] [--only v3] [--dry]

SRC_R3D is the old scratch folder that holds mhbody.py, v2/, v3/ ... (e.g. <scratch>/r3d).
Never copied: venv/, mh/ (MakeHuman data, fetched by setup), out/ (renders), __pycache__, logs.

Rewrites (per .py file):
  * hard-coded scratch paths -> `_R3D` (the render3d root, found by walking up to core/paths.py):
      '<scratch>/r3d/...'  -> _R3D + '/...'          '<scratch>/ref/...' -> _R3D + '/ref/...'
      R = '<scratch>/'     -> _R3D + '/'  and  R + 'r3d/...' -> R + '...'
      docstring `B=<scratch>/dl/blender-.../blender` -> `B=${BLENDER:-blender}`
  * mhbody.DATA -> core.paths.MH_DATA (env TANQ_MH_DATA); MakeHuman files opened as UTF-8 (Windows)
  * subprocess ['python3', ...] -> [_r3d_paths.system_python(), ...]
  * `X.cycles.device = 'CPU'` -> followed by core.device.apply(X)  (GPU auto-select)
  * argparse parsers in Blender scripts get `--device auto|cpu|gpu`
  * a small prelude (after the module docstring) defines _R3D / _r3d_paths where any rewrite needs it.
Fails (exit 1) if any absolute '/tmp/...' literal or scratch-dir reference survives.
"""
import argparse
import ast
import os
import re
import shutil
import sys

# the patterns are assembled from pieces so that grepping the repo for leftover sandbox paths stays clean
_PAD = 'scratch' + 'pad'
_TMPC = '/tmp/' + 'claude'
SCRATCH_RE = _TMPC + r'-0/s/\d+/' + _PAD
ROOT_FILES_SKIP = {'pip.log'}
SKIP_DIRS = {'venv', 'mh', 'out', '__pycache__', '.git', 'node_modules'}
SKIP_EXT = {'.pyc', '.log', '.png', '.jpg', '.jpeg', '.npz', '.blend', '.blend1', '.mp4', '.webm', '.gif', '.webp',
            '.pid', '.txt'}

PRELUDE = '''\
# --- r3d portable paths (inserted by tools/port_scratch.py) ------------------------------------------------
import os as _os  # noqa: E402
import sys as _sys  # noqa: E402
_R3D = _os.path.dirname(_os.path.abspath(__file__))
while not _os.path.isfile(_os.path.join(_R3D, 'core', 'paths.py')) and _os.path.dirname(_R3D) != _R3D:
    _R3D = _os.path.dirname(_R3D)
if _R3D not in _sys.path:
    _sys.path.insert(0, _R3D)
import core.paths as _r3d_paths  # noqa: E402  (MH data dir, out/, ref/, Blender-local Pillow in .pydeps)
# --- end r3d -------------------------------------------------------------------------------------------------
'''
MARK = '# --- r3d portable paths'


def port_py(text, rel):
    """Return (new_text, notes)."""
    notes = []
    need = False
    t = text
    # docstring/comment blender binary
    t2 = re.sub(SCRATCH_RE + r'/dl/blender-[^/\s]+/blender', '${BLENDER:-blender}', t)
    if t2 != t:
        notes.append('blender path in docs')
    t = t2
    # string literals
    for pat, rep in ((r"""(f?)(['"])""" + SCRATCH_RE + r'/r3d', r'_R3D + \1\2'),
                     (r"""(f?)(['"])""" + SCRATCH_RE + r'/', r'_R3D + \1\2/')):
        t2 = re.sub(pat, rep, t)
        if t2 != t:
            need = True
            notes.append('paths')
        t = t2
    t = re.sub(r"""(\bR\s*\+\s*)(['"])r3d/""", r'\1\2', t)
    # MakeHuman data
    t2 = re.sub(r"^DATA = os\.path\.join\(os\.path\.dirname\(__file__\), 'mh', 'makehuman', 'data'\)[ \t]*$",
                'DATA = _r3d_paths.MH_DATA  # env TANQ_MH_DATA, default ROOT/mh/makehuman/data', t, flags=re.M)
    if t2 != t:
        need = True
        notes.append('MH_DATA')
    t = t2
    # MakeHuman text files are UTF-8 (default.mhskel has non-ASCII bytes); Windows' locale codec would fail
    t2 = t.replace('for line in open(path):', "for line in open(path, encoding='utf-8'):")
    t2 = re.sub(r"json\.load\(open\((os\.path\.join\([^()]*\))\)\)", r"json.load(open(\1, encoding='utf-8'))", t2)
    if t2 != t:
        notes.append('utf-8')
    t = t2
    # PIL fallback interpreter
    t2 = re.sub(r"""\[(['"])python3\1,""", '[_r3d_paths.system_python(),', t)
    if t2 != t:
        need = True
        notes.append('system_python')
    t = t2
    # Cycles device hook
    if 'core.device' not in t:
        t2 = re.sub(r"""^(\s*)(\w+)\.cycles\.device = (['"])CPU\3[ \t]*$""",
                    r"\1\2.cycles.device = 'CPU'\n"
                    r"\1import core.device as _r3d_device  # noqa: E402  GPU if available (--device / TANQ_DEVICE)\n"
                    r"\1_r3d_device.apply(\2)", t, flags=re.M)
        if t2 != t:
            need = True
            notes.append('device')
        t = t2
    # --device CLI flag for Blender scripts
    if 'import bpy' in t and "'--device'" not in t:
        t2 = re.sub(r"""^(\s*)(\w+) = argparse\.ArgumentParser\((.*)\)[ \t]*$""",
                    r"\g<0>\n\1\2.add_argument('--device', default='auto', choices=('auto', 'cpu', 'gpu'), "
                    r"help='Cycles device, read by core/device.py')", t, flags=re.M)
        if t2 != t:
            notes.append('--device')
        t = t2
    if need and MARK not in t:
        t = insert_prelude(t, rel)
    return t, notes


def insert_prelude(t, rel):
    lines = t.splitlines(keepends=True)
    at = 0
    try:
        body = ast.parse(t).body
    except SyntaxError as e:
        raise SystemExit('%s: cannot parse after rewrite: %s' % (rel, e))
    i = 0
    if body and isinstance(body[0], ast.Expr) and isinstance(getattr(body[0], 'value', None), ast.Constant) \
            and isinstance(body[0].value.value, str):
        at = body[0].end_lineno
        i = 1
    while i < len(body) and isinstance(body[i], ast.ImportFrom) and body[i].module == '__future__':
        at = body[i].end_lineno
        i += 1
    return ''.join(lines[:at]) + PRELUDE + ''.join(lines[at:])


def iter_files(src, only):
    for dp, dns, fns in os.walk(src):
        rel_dir = os.path.relpath(dp, src)
        top = rel_dir.split(os.sep)[0]
        dns[:] = [d for d in dns if d not in SKIP_DIRS]
        if only and top not in only:
            continue
        for fn in sorted(fns):
            ext = os.path.splitext(fn)[1].lower()
            if fn in ROOT_FILES_SKIP or ext in SKIP_EXT:
                continue
            yield os.path.normpath(os.path.join(rel_dir, fn))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src')
    ap.add_argument('--dst', default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    ap.add_argument('--only', default='', help='comma list of top-level entries to port (e.g. v3 or v3,v2)')
    ap.add_argument('--dry', action='store_true')
    a = ap.parse_args()
    only = set(filter(None, a.only.split(',')))
    bad = []
    n = 0
    for rel in iter_files(a.src, only):
        if rel.startswith(('core' + os.sep, 'tools' + os.sep)):
            continue   # repo-owned
        s = os.path.join(a.src, rel)
        d = os.path.join(a.dst, rel)
        if rel.endswith('.py'):
            with open(s, encoding='utf-8') as f:
                text = f.read()
            new, notes = port_py(text, rel)
            if re.search(r'''['"]/tmp/|''' + _TMPC + '|' + _PAD, new):
                bad.append(rel)
            print('%-40s %s' % (rel, ','.join(sorted(set(notes)))))
            if not a.dry:
                os.makedirs(os.path.dirname(d), exist_ok=True)
                with open(d, 'w', encoding='utf-8', newline='\n') as f:
                    f.write(new)
        else:
            print('%-40s (copied)' % rel)
            if not a.dry:
                os.makedirs(os.path.dirname(d), exist_ok=True)
                shutil.copyfile(s, d)
        n += 1
    print('%d files' % n)
    if bad:
        print('UNPORTED /tmp or scratch-dir references remain in:', *bad, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    main()
