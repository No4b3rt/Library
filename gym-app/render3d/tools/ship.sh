#!/bin/bash
# Put checked loops into the app and deploy: install files, run tests + build side by side, commit, push.
#   bash tools/ship.sh <slug> [<slug> ...]      (THUMB=1 in front: also replace a wrong drawn thumbnail)
set -e
cd "$(dirname "$0")/.."
for s in "$@"; do python tools/pack_bridge.py "$s" --install ${THUMB:+--thumb} 2>&1 | grep -a "installed\|Error"; done
cd ..
t=$(mktemp); b=$(mktemp)
npm test >"$t" 2>&1 & p1=$!
npm run build --workspace web >"$b" 2>&1 & p2=$!
wait $p1 || { tail -30 "$t"; echo "TESTS FAILED"; exit 1; }
wait $p2 || { tail -30 "$b"; echo "BUILD FAILED"; exit 1; }
grep -aE "^ℹ (pass|fail)" "$t"
git add web/public/anim web/public/exercises web/src/lib/exerciseAnims.json web/src/lib/exerciseThumbs.json web/src/lib/animVersions.json web/src/components/ExercisePreview.tsx web/src/components/ExerciseThumb.tsx web/src/i18n/cwiczenia server/src/db/content server/src/db/exercise-library.ts render3d 2>/dev/null
git diff --cached --name-only
git commit -q -m "TANQ: 3D loops: $*

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push -q 2>&1 | grep -iE "error|reject" || true
git status -sb | head -1
git rev-parse --short HEAD
