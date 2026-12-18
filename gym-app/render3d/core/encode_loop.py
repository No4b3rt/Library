"""Encode rendered motion frames into app-ready loop assets (ffmpeg only; no Pillow, no bpy needed).

Input: a frames directory written by `render_press.py --mode frames` (v2/v3):
    DIR/fNNN.png        transparent RGBA frames (k = 0 .. 1, start -> lockout)
    DIR/comp/fNNN.png   the same frames composited on the light background (+ contact shadows)
Output (DIR_OUT, NAME = exercise slug):
    NAME.mp4             H.264 ping-pong loop on the light background (Safari/iOS fallback)
    NAME.webm            VP9 ping-pong loop on the light background
    NAME_alpha.webm      VP9 + alpha loop (transparent, for the dark app UI; Chrome/Firefox/Android)
    NAME_poster.png/.webp  first frame, light background
    NAME_thumb.webp      thumbnail (width --thumb, default 360 px), light background
    NAME_thumb_alpha.webp  transparent thumbnail

Run with any Python 3 or with Blender's:
    python3 core/encode_loop.py --frames out/sample/frames --out out/sample/final --name shoulder-press-dumbbell
    blender -b --factory-startup --python core/encode_loop.py -- --frames ... --out ... --name ...
ffmpeg: env FFMPEG, else PATH (Windows: `winget install Gyan.FFmpeg`, then open a new terminal).
"""
import argparse
import glob
import os
import shutil
import struct
import subprocess
import sys

BG = '0xF1F1F1'   # look.BG (241,241,241); v3 look uses ~252: pass --bg 0xFCFCFC


def find_ffmpeg():
    cands = [os.environ.get('FFMPEG'), shutil.which('ffmpeg')]
    if os.name == 'nt':
        la = os.environ.get('LOCALAPPDATA', '')
        cands.append(os.path.join(la, 'Microsoft', 'WinGet', 'Links', 'ffmpeg.exe'))
        cands += glob.glob(os.path.join(la, 'Microsoft', 'WinGet', 'Packages', 'Gyan.FFmpeg*', '*', 'bin', 'ffmpeg.exe'))
    for c in cands:
        if c and os.path.isfile(c):
            return c
    return None


def png_size(path):
    with open(path, 'rb') as f:
        head = f.read(24)
    if head[:8] != b'\x89PNG\r\n\x1a\n':
        raise ValueError('not a PNG: %s' % path)
    return struct.unpack('>II', head[16:24])


def pingpong(n, hold):
    return list(range(n)) + [n - 1] * hold + list(range(n - 2, 0, -1)) + [0] * hold


def run(ff, args):
    cmd = [ff, '-y', '-loglevel', 'error'] + args
    print('[encode] ffmpeg', ' '.join(cmd[4:]), flush=True)
    subprocess.run(cmd, check=True)


def main(argv):
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--frames', required=True, help='frames dir (fNNN.png RGBA, optional comp/fNNN.png)')
    ap.add_argument('--out', required=True)
    ap.add_argument('--name', default='loop')
    ap.add_argument('--fps', type=int, default=20)
    ap.add_argument('--hold', type=int, default=6, help='frames held at each end of the ping-pong')
    ap.add_argument('--cycle', action='store_true', help='the frames are one full forward cycle (walking, running): no ping-pong')
    ap.add_argument('--thumb', type=int, default=360, help='thumbnail width in px')
    ap.add_argument('--poster-frame', type=int, default=0)
    ap.add_argument('--bg', default=BG, help='light background colour for frames without comp/ (ffmpeg colour)')
    ap.add_argument('--no-alpha', action='store_true', help='skip the transparent variants')
    ap.add_argument('--crf-mp4', type=int, default=23)
    ap.add_argument('--crf-webm', type=int, default=36)
    a = ap.parse_args(argv)

    ff = find_ffmpeg()
    if not ff:
        sys.exit('[encode] ffmpeg not found. Windows: winget install Gyan.FFmpeg (then a new terminal); '
                 'macOS: brew install ffmpeg; Linux: apt install ffmpeg. Or set FFMPEG=path.')
    src = sorted(glob.glob(os.path.join(a.frames, 'f[0-9]*.png')))
    if len(src) < 2:
        sys.exit('[encode] no frames in %s (expected fNNN.png)' % a.frames)
    comp = [os.path.join(a.frames, 'comp', os.path.basename(p)) for p in src]
    has_comp = all(os.path.isfile(p) for p in comp)
    w, h = png_size(src[0])
    os.makedirs(a.out, exist_ok=True)
    order = list(range(len(src))) if a.cycle else pingpong(len(src), a.hold)

    def seq(files, tag):
        d = os.path.join(a.out, '.seq_' + a.name + '_' + tag)
        shutil.rmtree(d, ignore_errors=True)
        os.makedirs(d)
        for j, i in enumerate(order):
            shutil.copyfile(files[i], os.path.join(d, 's%04d.png' % j))
        return os.path.join(d, 's%04d.png')

    even = 'scale=trunc(iw/2)*2:trunc(ih/2)*2'
    rgba_pat = seq(src, 'rgba')
    if has_comp:
        light_in = ['-framerate', str(a.fps), '-i', seq(comp, 'light')]
        light_vf = even
        poster_src = comp[a.poster_frame]
    else:  # composite the RGBA frames on a flat colour
        light_in = ['-framerate', str(a.fps), '-i', rgba_pat,
                    '-f', 'lavfi', '-i', 'color=c=%s:s=%dx%d:r=%d' % (a.bg, w, h, a.fps)]
        light_vf = None
        poster_src = None
    base = os.path.join(a.out, a.name)

    def light(codec_args, dst):
        if light_vf:
            run(ff, light_in + ['-vf', light_vf] + codec_args + [dst])
        else:
            run(ff, light_in + ['-filter_complex', '[1:v][0:v]overlay=shortest=1,' + even] + codec_args + [dst])

    light(['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', str(a.crf_mp4), '-preset', 'slow',
           '-movflags', '+faststart', '-an'], base + '.mp4')
    light(['-c:v', 'libvpx-vp9', '-pix_fmt', 'yuv420p', '-b:v', '0', '-crf', str(a.crf_webm), '-row-mt', '1',
           '-an'], base + '.webm')
    if poster_src:
        shutil.copyfile(poster_src, base + '_poster.png')
    else:
        run(ff, ['-i', src[a.poster_frame], '-f', 'lavfi', '-i', 'color=c=%s:s=%dx%d' % (a.bg, w, h),
                 '-filter_complex', '[1:v][0:v]overlay', '-frames:v', '1', base + '_poster.png'])
    run(ff, ['-i', base + '_poster.png', '-c:v', 'libwebp', '-quality', '85', base + '_poster.webp'])
    run(ff, ['-i', base + '_poster.png', '-vf', 'scale=%d:-2:flags=lanczos' % a.thumb, '-c:v', 'libwebp',
             '-quality', '85', base + '_thumb.webp'])
    if not a.no_alpha:
        run(ff, ['-framerate', str(a.fps), '-i', rgba_pat, '-vf', even, '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p',
                 '-b:v', '0', '-crf', str(a.crf_webm), '-row-mt', '1', '-auto-alt-ref', '0', '-an',
                 base + '_alpha.webm'])
        run(ff, ['-i', src[a.poster_frame], '-vf', 'scale=%d:-2:flags=lanczos' % a.thumb, '-c:v', 'libwebp',
                 '-quality', '85', '-pix_fmt', 'yuva420p', base + '_thumb_alpha.webp'])
    for d in glob.glob(os.path.join(a.out, '.seq_' + a.name + '_*')):
        shutil.rmtree(d, ignore_errors=True)
    for f in sorted(glob.glob(base + '*')):
        print('[encode] %-40s %6d KB' % (os.path.basename(f), os.path.getsize(f) // 1024), flush=True)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
