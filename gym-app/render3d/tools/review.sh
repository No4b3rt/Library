#!/bin/bash
# One finished Blender Bridge exercise: pack the frames, measure the joints, build one picture to look at.
#   bash tools/review.sh <slug>      -> out/bridge/review_<slug>.png (top: render frames, below: side / front / top)
cd "$(dirname "$0")/.." || exit 1
s=$1; d=out/bridge
cat "$d/frames/$s/done.txt"; echo
python tools/make_brief.py --steps "$s"  # compare every step with the frames, one by one
python tools/pack_bridge.py "$s" 2>&1 | grep -a "touches\|expected\|empty\|Error" &
"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b "$d/$s.blend" --python tools/check_form.py 2>&1 | grep -a "^VT\|Error" &
"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b "$d/$s.blend" --python tools/check_twist.py 2>&1 | grep -a "^TW\|Error" | cut -c1-260 &
"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b "$d/$s.blend" --python tools/check_shoulders.py 2>&1 | grep -a "Traceback\|Error" &
wait
python tools/check_jumps.py "$s"
python tools/check_shoulders.py "$s"   # close-ups: out/bridge/shoulders.png
python - "$s" <<'PY'
import glob
import sys
from PIL import Image
s = sys.argv[1]
S = Image.new('RGB', (1920, 1520), (31, 33, 37))
F = sorted(glob.glob(f'out/bridge/work/{s}/comp/f*.png'))
for i, f in enumerate((0, 8 / 23, 14 / 23, 1)):
    S.paste(Image.open(F[round(f * (len(F) - 1))]).resize((480, 600), Image.LANCZOS), (i * 480, 0))
for i, v in enumerate(('side', 'front', 'top')):
    for j, f in enumerate(('01', '24')):
        S.paste(Image.open(f'out/bridge/pomiar/{s}_{f}_{v}.png').convert('RGB').resize((460, 460)), (i * 470 + 10, 600 + j * 460))
S.save(f'out/bridge/review_{s}.png')
PY
