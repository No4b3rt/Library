"""Write part names onto label renders (anchors from labels_ann.json) and tile the given views."""
import json, sys
from PIL import Image, ImageDraw
ABBR = [('pectoralis_major', 'pec'), ('rectus_abdominis', 'RA'), ('external_oblique', 'ext.obl'),
        ('serratus_anterior', 'serr'), ('latissimus_dorsi', 'lat'), ('trapezius', 'trap'), ('deltoid', 'delt'),
        ('gastrocnemius', 'gastro'), ('extensor', 'ext'), ('flexor', 'flex'), ('_head', ''), ('carpi_', 'c.'),
        ('gluteus', 'glut'), ('biceps', 'bic'), ('triceps', 'tri'), ('sternocleidomastoid', 'SCM'),
        ('tensor_fasciae_latae', 'TFL'), ('semitendinosus', 'semiT'), ('semimembranosus', 'semiM'),
        ('vastus_', 'v.'), ('abductor_pollicis_longus', 'APL'), ('clavicular', 'clav'), ('sternal', 'stern'),
        ('posterior', 'post'), ('anterior', 'ant'), ('lateral', 'lat'), ('medial', 'med'), ('_', ' ')]
d = json.load(open(sys.argv[1]))
ims = []
for path in sys.argv[3:]:
    im = Image.open(path).convert('RGB')
    dr = ImageDraw.Draw(im)
    for x, y, n in d.get(path, []):
        for a, b in ABBR:
            n = n.replace(a, b)
        w = 6 * len(n)
        dr.rectangle([x - w / 2 - 1, y - 6, x + w / 2 + 1, y + 6], fill=(255, 255, 255))
        dr.text((x - w / 2, y - 6), n, fill=(0, 0, 0))
    ims.append(im)
W = sum(i.width for i in ims)
o = Image.new('RGB', (W, ims[0].height))
x = 0
for i in ims:
    o.paste(i, (x, 0)); x += i.width
o.save(sys.argv[2])
