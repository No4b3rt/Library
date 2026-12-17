"""tile images side by side: python3 tile.py OUT IN1 IN2 ... (scaled to the first one's height)"""
import sys
from PIL import Image
ims = [Image.open(p).convert('RGB') for p in sys.argv[2:]]
H = ims[0].height
ims = [i.resize((round(i.width * H / i.height), H), Image.LANCZOS) for i in ims]
c = Image.new('RGB', (sum(i.width for i in ims) + 10 * (len(ims) - 1), H), (255, 255, 255))
x = 0
for i in ims:
    c.paste(i, (x, 0)); x += i.width + 10
c.save(sys.argv[1]); print(c.size)
