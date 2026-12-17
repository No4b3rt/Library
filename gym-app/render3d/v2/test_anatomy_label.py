"""Draw the chart labels saved by test_anatomy_iso_bl.py onto the renders and tile them."""
import json, sys
from PIL import Image, ImageDraw
d = json.load(open(sys.argv[1]))
ims = []
for path, labs in d.items():
    im = Image.open(path).convert('RGB')
    dr = ImageDraw.Draw(im)
    for x, y, t, tag in labs:
        c = (200, 0, 0) if tag == 'u' else (0, 0, 200)
        dr.rectangle([x + 2, y - 6, x + 6 + 6 * len(t), y + 6], fill=(255, 255, 255))
        dr.text((x + 4, y - 6), t, fill=c)
    ims.append(im)
W = sum(i.width for i in ims)
out = Image.new('RGB', (W, ims[0].height))
x = 0
for i in ims:
    out.paste(i, (x, 0)); x += i.width
out.save(sys.argv[2])
