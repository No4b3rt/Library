#!/usr/bin/env bash
# render3d setup for Linux / macOS: finds Blender, fetches the MakeHuman (CC0) data, installs Pillow for
# Blender's Python and checks ffmpeg + the Cycles GPU. Safe to re-run.
#   ./setup.sh                 (env: BLENDER=/path/to/blender, TANQ_MH_DATA=/existing/makehuman/data, MH_REF=<sha>)
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"
MH_REPO="https://github.com/makehumancommunity/makehuman"
MH_REF="${MH_REF:-a8bc2d54ff0ac92e78ff71431b1023eda42bf482}"   # master as of 2024-06-26 (pipeline developed on it)
MH_PATHS=(makehuman/data/3dobjs makehuman/data/targets makehuman/data/rigs)

say() { printf '\033[1m[setup]\033[0m %s\n' "$*"; }
warn() { printf '\033[33m[setup] WARNING:\033[0m %s\n' "$*"; }
die() { printf '\033[31m[setup] ERROR:\033[0m %s\n' "$*"; exit 1; }

# ---------------------------------------------------------------- 1. Blender
find_blender() {
  if [[ -n "${BLENDER:-}" && -x "${BLENDER}" ]]; then echo "$BLENDER"; return; fi
  if [[ -f "$ROOT/.blender-path" ]]; then local p; p="$(cat "$ROOT/.blender-path")"; [[ -x "$p" ]] && { echo "$p"; return; }; fi
  if command -v blender >/dev/null 2>&1; then command -v blender; return; fi
  local c
  for c in /Applications/Blender.app/Contents/MacOS/Blender "$HOME/Applications/Blender.app/Contents/MacOS/Blender" \
           /snap/bin/blender /usr/bin/blender /opt/blender*/blender "$HOME"/blender*/blender \
           "$HOME/.steam/steam/steamapps/common/Blender/blender"; do
    [[ -x "$c" ]] && { echo "$c"; return; }
  done
}
B="$(find_blender || true)"
[[ -n "$B" ]] || die "Blender not found. Install Blender >= 4.2 (5.x recommended) or set BLENDER=/path/to/blender."
echo "$B" > "$ROOT/.blender-path"
VER="$("$B" -b --factory-startup --version 2>/dev/null | sed -n 's/^Blender \([0-9][0-9]*\)\.\([0-9][0-9]*\).*/\1 \2/p' | head -1)"
[[ -n "$VER" ]] || die "could not run '$B --version'"
read -r MAJ MIN <<<"$VER"
say "Blender $MAJ.$MIN at $B"
if (( MAJ < 4 || (MAJ == 4 && MIN < 2) )); then die "Blender >= 4.2 required (found $MAJ.$MIN)"; fi
if (( MAJ < 5 )); then warn "Blender $MAJ.$MIN < 5.x: the scripts were developed on 5.3.1; prefer the latest 5.x."; fi

# ---------------------------------------------------------------- 2. MakeHuman data (CC0, not committed)
mh_ok() { [[ -f "$1/3dobjs/base.obj" && -f "$1/rigs/default.mhskel" && -d "$1/targets/macrodetails" ]]; }
if [[ -n "${TANQ_MH_DATA:-}" ]]; then
  mh_ok "$TANQ_MH_DATA" || die "TANQ_MH_DATA=$TANQ_MH_DATA does not look like makehuman/data"
  say "MakeHuman data (TANQ_MH_DATA): $TANQ_MH_DATA"
elif mh_ok "$ROOT/mh/makehuman/data"; then
  say "MakeHuman data present: mh/makehuman/data"
elif command -v git >/dev/null 2>&1; then
  say "sparse-fetching MakeHuman data ($MH_REF, ~130 MB) into mh/ ..."
  rm -rf "$ROOT/mh"
  git init -q "$ROOT/mh"
  git -C "$ROOT/mh" remote add origin "$MH_REPO"
  git -C "$ROOT/mh" sparse-checkout set --cone "${MH_PATHS[@]}"
  git -C "$ROOT/mh" fetch -q --depth 1 --filter=blob:none origin "$MH_REF"
  git -C "$ROOT/mh" -c advice.detachedHead=false checkout -q FETCH_HEAD
  mh_ok "$ROOT/mh/makehuman/data" || die "MakeHuman sparse checkout incomplete"
  say "MakeHuman data OK"
else
  command -v curl >/dev/null && command -v unzip >/dev/null || die "need git, or curl + unzip, to fetch MakeHuman data"
  say "git not found: downloading the MakeHuman zip (large) ..."
  tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
  curl -fL --retry 3 -o "$tmp/mh.zip" "https://codeload.github.com/makehumancommunity/makehuman/zip/$MH_REF"
  unzip -q "$tmp/mh.zip" "makehuman-$MH_REF/makehuman/data/3dobjs/*" "makehuman-$MH_REF/makehuman/data/targets/*" \
        "makehuman-$MH_REF/makehuman/data/rigs/*" -d "$tmp"
  rm -rf "$ROOT/mh"; mkdir -p "$ROOT/mh"
  mv "$tmp/makehuman-$MH_REF/makehuman" "$ROOT/mh/makehuman"
  mh_ok "$ROOT/mh/makehuman/data" || die "MakeHuman zip extract incomplete"
  say "MakeHuman data OK"
fi

# ---------------------------------------------------------------- 3. Pillow for Blender's Python
"$B" -b --factory-startup --python-exit-code 1 --python "$ROOT/tools/install_pydeps.py" || die "Pillow install failed (see above)"

# ---------------------------------------------------------------- 4. ffmpeg
if command -v ffmpeg >/dev/null 2>&1 || [[ -n "${FFMPEG:-}" ]]; then
  say "ffmpeg: $(command -v ffmpeg || echo "$FFMPEG")"
else
  warn "ffmpeg not found (needed for MP4/WebM/WebP loops): macOS 'brew install ffmpeg', Debian/Ubuntu 'sudo apt install ffmpeg'"
fi

# ---------------------------------------------------------------- 5. report (GPU, Pillow, data)
"$B" -b --factory-startup --python-exit-code 1 --python "$ROOT/tools/check_env.py" -- --device auto
say "done. Next: ./render-sample.sh   (or ./render-sample.sh --quick for a fast smoke test)"
