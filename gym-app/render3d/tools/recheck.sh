#!/bin/bash
# A re-render that changes only the skin: short numbers + one picture (frames on top, shoulders below).
#   bash tools/recheck.sh <slug>   -> out/bridge/look.png
cd "$(dirname "$0")/.." || exit 1
bash tools/review.sh "$1" 2>&1 | grep -E "^TW|^JUMP|^VT.*(L|R): elbow|Skok|touches|Kroki|przenik|Error" | cut -c1-230
python - "$1" <<'PY'
import sys
from PIL import Image
a = Image.open(f'out/bridge/review_{sys.argv[1]}.png').crop((0, 0, 1920, 600))
b = Image.open('out/bridge/shoulders.png')
b = b.resize((1920, b.height * 1920 // b.width))
l = Image.new('RGB', (1920, 600 + b.height))
l.paste(a, (0, 0))
l.paste(b, (0, 600))
l.save('out/bridge/look.png')
PY
