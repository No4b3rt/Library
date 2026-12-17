"""Composite transparent frames on white, ping-pong with holds, encode MP4 + WebM + thumbnail."""
import glob, os, subprocess, sys
from PIL import Image
src = sorted(glob.glob('out/frames/f*.png'))
name = sys.argv[1] if len(sys.argv) > 1 else 'press'
hold = 4
order = list(range(len(src))) + [len(src) - 1] * hold + list(range(len(src) - 1, -1, -1)) + [0] * hold
seq = 'out/seq'
os.makedirs(seq, exist_ok=True)
for f in glob.glob(seq + '/*.png'):
    os.remove(f)
cache = {}
for j, i in enumerate(order):
    if i not in cache:
        im = Image.open(src[i]).convert('RGBA')
        bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
        bg.alpha_composite(im)
        cache[i] = bg.convert('RGB')
    cache[i].save(f'{seq}/s{j:03d}.png')
dst = 'out/final'
os.makedirs(dst, exist_ok=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '24', '-i', f'{seq}/s%03d.png', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-preset', 'slow', '-movflags', '+faststart', f'{dst}/{name}.mp4'], check=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '24', '-i', f'{seq}/s%03d.png', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', '-row-mt', '1', f'{dst}/{name}.webm'], check=True)
thumb = cache[0].copy()
thumb.resize((360, 360), Image.LANCZOS).save(f'{dst}/{name}_thumb.webp', quality=88)
thumb.save(f'{dst}/{name}_poster.png')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '24', '-i', f'{seq}/s%03d.png', '-vf', 'scale=360:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse', f'{dst}/{name}_preview.gif'], check=True)
for f in sorted(os.listdir(dst)):
    print(f, os.path.getsize(os.path.join(dst, f)) // 1024, 'KB')
