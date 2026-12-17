import sys, numpy as np
from PIL import Image
raw=Image.open(sys.argv[1]); s=raw.width/1080
a=np.array(raw).astype(float); rgb=a[...,:3]; al=a[...,3]
def lum(a): return 0.2126*a[...,0]+0.7152*a[...,1]+0.0722*a[...,2]
regs=dict(torso=(400,600,650,800),uarmL=(310,330,410,560),uarmR=(570,280,660,460),forearmL=(300,140,370,330),shin=(500,1000,640,1280),thighFar=(650,820,830,900),face=(460,400,570,540))
allv=[]
for k,b in regs.items():
    x0,y0,x1,y1=[round(v*s) for v in b]; c=rgb[y0:y1,x0:x1]; L=lum(c)
    m=(al[y0:y1,x0:x1]>250)&((c[...,0]-c[...,2])<20); v=L[m]; allv.append(v)
    p=np.percentile(v,[2,10,25,50,75,90,98])
    print('%-8s'%k,' '.join('%3.0f'%x for x in p),'| <110 %4.1f >215 %4.1f clip %4.1f'%(100*np.mean(v<110),100*np.mean(v>215),100*np.mean(v>=253)))
v=np.concatenate(allv); print('ALL     ',' '.join('%3.0f'%x for x in np.percentile(v,[2,10,25,50,75,90,98])))
