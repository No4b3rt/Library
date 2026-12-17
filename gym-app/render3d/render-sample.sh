#!/usr/bin/env bash
# Render the sample exercise (seated dumbbell overhead press = app slug shoulder-press-dumbbell):
# two stills (start + lockout), the motion frames and the app loop assets, all under out/sample/.
#   ./render-sample.sh [--quick] [--v3] [--device auto|cpu|gpu] [--stills-only|--loop-only]
#   --quick  small/fast smoke test (low res + few samples)      --v3  use v3/render_press_v3.py (work in progress)
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"
QUICK=0; VER=v2; DEVICE=auto; DO_STILLS=1; DO_LOOP=1
while [[ $# -gt 0 ]]; do
  case "$1" in
    --quick) QUICK=1 ;;
    --v3) VER=v3 ;;
    --v2) VER=v2 ;;
    --device) DEVICE="$2"; shift ;;
    --stills-only) DO_LOOP=0 ;;
    --loop-only) DO_STILLS=0 ;;
    -h|--help) sed -n 2,5p "$0"; exit 0 ;;
    *) echo "unknown option $1"; exit 2 ;;
  esac
  shift
done
B="${BLENDER:-}"
[[ -z "$B" && -f .blender-path ]] && B="$(cat .blender-path)"
[[ -z "$B" ]] && B="$(command -v blender || true)"
[[ -n "$B" ]] || { echo "Blender not found: run ./setup.sh first or set BLENDER"; exit 1; }
SCRIPT=v2/render_press.py; [[ $VER == v3 ]] && SCRIPT=v3/render_press_v3.py
SLUG=shoulder-press-dumbbell
OUT="out/sample/$VER"
if (( QUICK )); then
  STILL=(--res 540x675 --ss 1 --spp 24); LOOP=(--res 360x450 --spp 12 --nf 8)
else
  STILL=(--res 1080x1350 --ss 2 --spp 128); LOOP=(--res 720x900 --spp 48 --nf 24)
fi
t0=$SECONDS
if (( DO_STILLS )); then
  "$B" -b --python-exit-code 1 --python "$SCRIPT" -- --device "$DEVICE" --mode stills "${STILL[@]}" --ks 0,1 --tag "$SLUG" --out "$OUT/stills"
fi
if (( DO_LOOP )); then
  "$B" -b --python-exit-code 1 --python "$SCRIPT" -- --device "$DEVICE" --mode frames "${LOOP[@]}" --out "$OUT/frames"
  "$B" -b --factory-startup --python-exit-code 1 --python core/encode_loop.py -- --frames "$OUT/frames" --out "$OUT/final" --name "$SLUG" --fps 20 \
    || echo "[render-sample] encoding failed (ffmpeg missing?) - frames are in $OUT/frames"
fi
echo "[render-sample] done in $(( SECONDS - t0 )) s -> $ROOT/$OUT"
