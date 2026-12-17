"""Install Pillow for Blender's bundled Python into ROOT/.pydeps/pyXY (no admin rights, no system Python).

    blender -b --factory-startup --python tools/install_pydeps.py

core/paths.py appends that folder to sys.path, so `from PIL import Image` works inside Blender
(look.composite_on_bg, render_press_verify, comparison tools). Re-run after switching to a Blender with a
different Python minor version (the folder name follows the Python version).
"""
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from core import paths  # noqa: E402

PKGS = ['pillow']


def py_exe():
    exe = sys.executable
    # Blender >= 2.91 sets sys.executable to its bundled python; guard against old builds pointing to blender
    if 'blender' in os.path.basename(exe).lower():
        base = os.path.dirname(exe)
        for cand in (os.path.join(sys.prefix, 'bin', 'python.exe'), os.path.join(sys.prefix, 'bin', 'python3'),
                     os.path.join(sys.prefix, 'bin', 'python%d.%d' % sys.version_info[:2]), base):
            if os.path.isfile(cand):
                return cand
    return exe


def main():
    py = py_exe()
    print('[pydeps] python', py, sys.version.split()[0], '->', paths.PYDEPS, flush=True)
    try:
        import PIL  # noqa: F401
        print('[pydeps] Pillow already importable inside Blender:', PIL.__file__, flush=True)
        return 0
    except ImportError:
        pass
    env = dict(os.environ, PIP_DISABLE_PIP_VERSION_CHECK='1')
    if subprocess.run([py, '-m', 'pip', '--version'], env=env).returncode != 0:
        print('[pydeps] bootstrapping pip (ensurepip --user)', flush=True)
        subprocess.run([py, '-m', 'ensurepip', '--user'], env=env, check=True)
    os.makedirs(paths.PYDEPS, exist_ok=True)
    r = subprocess.run([py, '-m', 'pip', 'install', '--upgrade', '--no-deps', '--only-binary', ':all:',
                        '--target', paths.PYDEPS] + PKGS, env=env)
    if r.returncode != 0:
        print('[pydeps] pip install failed (offline?). Pillow is needed for compositing; alternatively set '
              'TANQ_PYTHON to a Python 3 that has numpy + Pillow.', flush=True)
        return r.returncode
    sys.path.append(paths.PYDEPS)
    import PIL  # noqa: F401
    print('[pydeps] OK Pillow', PIL.__version__, flush=True)
    return 0


if __name__ == '__main__':
    code = main()
    if code:
        sys.exit(code)
