"""Local jumps in finished frames: per 30 px block, a frame step much bigger than the steps before and after it.
python tools/check_jumps.py <slug> [...]   (reads out/bridge/work/<slug>/comp)"""
import glob
import sys

import numpy as np
from PIL import Image

for s in sys.argv[1:]:
    F = sorted(glob.glob(f'out/bridge/work/{s}/comp/f*.png'))
    A = np.stack([np.asarray(Image.open(f).convert('RGB'), np.float32) for f in F])
    d = np.abs(np.diff(A, axis=0)).mean(3)
    n, h, w = d.shape
    b = d[:, :h // 30 * 30, :w // 30 * 30].reshape(n, h // 30, 30, w // 30, 30).mean((2, 4))
    nb = np.maximum(b[:-2], b[2:])
    r = b[1:-1] - 1.8 * nb
    out = [(r[i, y, x], i + 1, x * 30, y * 30, b[i + 1, y, x], nb[i, y, x]) for i, y, x in np.argwhere(r > 6)]
    out.sort(reverse=True)
    print(f'JUMP {s} frames {len(F)}: {len(out)} blocks |', '; '.join(f'f{i}->f{i + 1} at ({x},{y}) {v:.0f} vs {m:.0f}' for _, i, x, y, v, m in out[:6]))
