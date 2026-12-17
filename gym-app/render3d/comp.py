import sys
from PIL import Image
ims=[Image.open(f) for f in sys.argv[2:]]
W=sum(i.width for i in ims); s=Image.new('RGB',(W,max(i.height for i in ims)),(255,255,255)); x=0
for i in ims:
    bg=Image.new('RGBA',i.size,(255,255,255,255)); bg.alpha_composite(i.convert('RGBA')); s.paste(bg.convert('RGB'),(x,0)); x+=i.width
s.save(sys.argv[1])
