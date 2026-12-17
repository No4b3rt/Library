# render3d - handoff for the next Claude Code session

You are continuing work that was started in a cloud sandbox (Linux, 4 CPUs, no GPU). The user now runs
everything on their **Windows 10 Pro laptop** (build 19045; Intel i7-9750HF 6C/12T, 16 GB RAM, NVIDIA GeForce GTX 1660 Ti 6 GB, driver 610.74; Blender already installed). This file is the only
context you get - read it fully before changing anything. The user writes in Polish; answer in Polish.

## 0. First steps on the PC

Getting the code: this folder lives in the user's GitHub repo `No4b3rt/Library` at `gym-app/render3d/` on
branch `claude/gracious-dijkstra-2m2s1i` (see section 9). If it is missing in the PC checkout:
`git fetch origin` then `git checkout claude/gracious-dijkstra-2m2s1i` and `git pull`. Nothing outside the
repo is needed from the old cloud sandbox: setup downloads the MakeHuman data itself, and the only manual
asset is the Hevy screenshot (step 4).

Prerequisites on the PC: Blender (>= 4.2, ideally 5.x), Git for Windows (recommended; without it setup falls
back to a large zip download), ffmpeg (for the MP4/WebM/WebP loops only). No system Python is needed.

Claude Code on Windows: the Bash tool runs Git Bash. Call the PowerShell scripts from it as shown below
(`powershell -NoProfile -ExecutionPolicy Bypass -File ...`); do **not** use `setup.sh` / `render-sample.sh`
there (they assume a Unix Blender path). Full-quality renders can exceed the 10-minute tool timeout: run them
in the background with output to a log file and poll the log.

1. Run the setup from the repo folder `gym-app/render3d/` (from Claude Code prefer the direct PowerShell call,
   the `.bat` wrappers are for double-clicking):
   `powershell -NoProfile -ExecutionPolicy Bypass -File setup.ps1`
   It finds `blender.exe` (env `BLENDER`, PATH, `C:\Program Files\Blender Foundation\Blender *\`, Steam
   libraries, the `.blend` file association; or `-Blender "D:\...\blender.exe"`), checks the version (>= 4.2
   required, < 5.x warned; the code was developed on **Blender 5.3.1**), sparse-fetches the MakeHuman data into
   `mh/` (~140 MB, pinned commit, git or zip fallback), installs Pillow for Blender's own Python into
   `.pydeps/pyXY/` (no system Python, no admin), checks ffmpeg (`winget install Gyan.FFmpeg`, then a new
   terminal) and prints which Cycles GPU backend was found (`tools/check_env.py`). It writes the Blender path
   to `.blender-path` (gitignored) for the other scripts.
2. Smoke test: `powershell -NoProfile -ExecutionPolicy Bypass -File render-sample.ps1 -Quick`, then the full
   sample `render-sample.ps1` (v2) and `render-sample.ps1 -V3` (v3, work in progress). Outputs go to
   `out/sample/<v2|v3>/{stills,frames,final}`. Show the user the stills and the loop.
3. Record the GPU timings (see section 8) and tell the user.
4. Ask the user to put their Hevy reference screenshot in `render3d/ref/hevy_crop.png` (folder is gitignored;
   never commit it). The comparison tools (`v2/make_compare.py`, `v3/tools/*`, `v3/zoom_v3.py`,
   `v3/lookdiag/stats.py`) read it from there.

`.bat` wrappers pause only when double-clicked; set `TANQ_NOPAUSE=1` if you ever call them from a shell.
Linux/macOS equivalents: `./setup.sh`, `./render-sample.sh [--quick] [--v3] [--device ...]`.

### Verification status (Dec 2026, before the move)

* Linux, Blender 5.3.1, fresh copy of this folder: `setup.sh` (git sparse fetch of MakeHuman, Pillow into
  `.pydeps`, env check) and `render-sample.sh --quick` (stills, frames, all loop/thumbnail files, ~2-3 min on
  4 CPUs) work; `--device auto` falls back to CPU, `--device gpu` fails as designed.
* `setup.ps1` and `render-sample.ps1 -Quick` were run end to end under PowerShell 7.4 **on Linux** (git
  sparse path, Pillow, env check, stills + loop + encode) and produced the same outputs.
* **Windows status (2026-12-17):** check_env and render-sample (quick, full v2, full v3) verified on the
  user's Windows 10 PC (Windows PowerShell 5.1 called from Git Bash, OptiX on a GTX 1660 Ti), see section 8.
  setup.ps1 had already been run there (`.blender-path`, `.pydeps`, `mh/` present). Not exercised yet: the
  codeload zip fallback (no git) and blender.exe discovery via Steam / file association. If something fails,
  fix the script (not just the one-off run) and tell the user.
* Troubleshooting: re-run `setup.ps1` (idempotent); Pillow alone:
  `& (Get-Content .blender-path) -b --factory-startup --python tools\install_pydeps.py`; environment report:
  `& (Get-Content .blender-path) -b --factory-startup --python tools\check_env.py -- --device auto`.

### Known limitations (not made portable)

* Comparison tools need `ref/hevy_crop.png` (the user's own Hevy screenshot; gitignored, never commit).
* `look_hbm.py` / `inspect_hbm.py` need the Blender Human Base Meshes bundle (.blend, CC0), which setup does
  not download; they were only used for inspection.
* Old v1 `encode.py` only works when run from `render3d/`; use `core/encode_loop.py` instead.
* Some v2/v3 test scripts expect `out/v2/anatomy/rest.npz`, which is written by
  `v2/test_anatomy_dump.py` (run inside Blender); run that first if one complains.
* If Pillow is not importable inside Blender, the old code falls back to a system Python
  (`TANQ_PYTHON`, `python3`, `python`, `py`) that also needs numpy + Pillow; normally never reached.

## 1. Product context

* **TANQ** is a Hevy-like Polish gym-tracking PWA in `gym-app/` (React + Vite web in `gym-app/web`, Fastify
  server in `gym-app/server`). UI language Polish.
* Exercise library: **101 exercises** in `gym-app/server/src/db/exercise-library.ts`, rows
  `[slug, name, muscle, equipment, secondary?, type?]`. Primary muscle keys used there: `chest shoulders
  triceps biceps forearms abs back lats traps lower_back glutes quads hamstrings adductors abductors calves`
  plus `cardio` and `full_body` (no single muscle: needs a highlight policy, e.g. several groups or none).
  Equipment: barbell 20, dumbbell 23, bodyweight 23, machine 17, cable 13, smith 1, kettlebell 1, other 2,
  none 1. The sample exercise here is `shoulder-press-dumbbell` ("Wyciskanie hantli nad głową siedząc",
  primary `shoulders`, secondary `triceps`).
* Today the app shows **animated SVG figures**: `gym-app/web/src/lib/figure/{Figure.tsx,anims.ts,engine.ts,
  MuscleMap.tsx}`, used by `web/src/components/ExerciseThumb.tsx` (list thumbnails),
  `web/src/components/ExercisePreview.tsx` (`ExerciseHero`, `animate`) and `web/src/dev/FigureGallery.tsx`.
  `animFor(look)` maps slug -> animation. **Goal: replace them with 3D-rendered loops + thumbnails** (keep
  the SVG as fallback for slugs without renders).

## 2. User requirements so far

* Quality must be **at least Hevy's, ideally better**. The user judged v2 "weak, unnatural vs Hevy - make it
  very close to theirs". v3 is the answer to that (in progress).
* Style = Hevy-like: light-grey, high-key anatomical male figure, **orange highlighted working muscles**, flat
  light background, portrait framing (4:5 delivery, e.g. 1080x1350 / 720x900).
* Highlight colours (TANQ palette, see `gym-app/docs/reports/Kolory aplikacji TANQ.md`): lit `#FFA64D`,
  mid `#F98924` (TANQ Amber, the brand accent), shadow `#C95B0A`. Secondary muscles: same hue, weaker
  (report suggests muted caramel `#b88661`; current code uses a ~75 % strength tint, `--secondary`).
* The app is dark (`#0f1012` background): there the figure must be on a **transparent background**
  (`*_alpha.webm`, `*_thumb_alpha.webp` from `core/encode_loop.py`). Light variants are kept too.

## 3. Licensing rules (public repo!)

* Only CC0 or own work. MakeHuman 1.x assets (mesh, targets, rig, weights) are **CC0**; Blender Human Base
  Meshes are CC0 (were only inspected: `inspect_hbm.py`, `look_hbm.py`).
* **Never use BodyParts3D or Z-Anatomy** (CC BY-SA, share-alike). The muscle atlas in `v2/anatomy.py` is own
  work drawn from general anatomical knowledge - keep it that way.
* **Never commit Hevy screenshots, crops, comparisons that contain them, or any Hevy assets.** The repo is
  public. `ref/` is gitignored; comparison images (`out/...compare*.png`) contain the reference - do not copy
  them into tracked folders. `samples/` holds only our own renders.
* The MakeHuman data is not committed (`mh/` gitignored); setup fetches it.

## 4. Layout

```
render3d/
  core/            NEW shared helpers (repo-owned): paths.py (ROOT, MH_DATA, OUT, REF, .pydeps), device.py
                   (Cycles GPU), encode_loop.py (ffmpeg loop/thumbnail assets)
  tools/           port_scratch.py (copy + make-portable from the old scratch layout), install_pydeps.py,
                   check_env.py
  *.py (root)      v1 base modules imported by v2/v3 via ROOT on sys.path: mhbody.py (MakeHuman loader),
                   athlete.py (body preset), body_v2.py, plus v1 prototypes (pose.py, press.py, studio.py,
                   muscles.py, encode.py, debug scripts)
  v2/              v2 pipeline: anatomy.py, look.py, staging.py, render_press.py (+ verify, tests, probes)
  v3/              v3 work in progress: body_v3, anatomy_v3, anatomy_style_v3, look_v3, staging_v3,
                   render_press_v3 (+ probes, lookdiag/, tools/)
  STYLE_SPEC.md    detailed visual spec of the Hevy-like target (written against the reference; read it)
  samples/v2/      small committed samples (WebP stills, MP4/WebM loops, thumbnails) - our renders only
  setup.ps1/.bat/.sh, render-sample.ps1/.bat/.sh, README.md (Polish, for the user), HANDOFF.md (this)
  mh/ out/ ref/ .pydeps/ .blender-path   gitignored, machine-local
```

Portability rules (already applied): every path derives from `__file__`. Files that needed it got a small
"r3d portable paths" prelude (walks up to `core/paths.py`, defines `_R3D`, imports `core.paths`).
MakeHuman data dir = env `TANQ_MH_DATA` or `ROOT/mh/makehuman/data`; outputs under `ROOT/out` (env
`TANQ_OUT`); reference under `ROOT/ref`. MakeHuman text files are opened as UTF-8 (Windows codepage safe).
When Pillow is missing inside Blender, the old fallbacks call `core.paths.system_python()` (env
`TANQ_PYTHON`, python3, python, py) - normally not needed because setup installs Pillow into `.pydeps`.

All Blender entry points run as `blender -b --python-exit-code 1 --python SCRIPT -- ARGS` (`--python-exit-code
1` makes Python errors fail the process; without it Blender exits 0). Paths in ARGS may be relative to
`render3d/`.

### GPU (core/device.py)

`look.setup_render` (v2) and `look_v3.setup_render` (v3) force CPU and then call `core.device.apply(scene)`,
so every render script uses the GPU automatically. Mode: CLI `--device auto|cpu|gpu` (every Blender script
with argparse accepts it), else env `TANQ_DEVICE`, default `auto`. Backend order OPTIX, CUDA, HIP, METAL,
ONEAPI (override with env `TANQ_GPU_BACKENDS`), all devices of the chosen backend enabled, CPU excluded;
`auto` falls back to CPU, `gpu` raises. The choice is printed as `[device] mode=... -> GPU OPTIX: ...`.
`--threads N` only matters on CPU.

## 5. Pipeline (v2, stable) - modules and APIs

Coordinates everywhere: metres, z up, character faces -y, +x = character's left; armature space = world
space minus rig location (rig never rotated).

* `mhbody.py` - `build_human(name, gender, age, muscle, weight, extra=[(target_rel_path, weight)], ...)`
  -> `(body, rig, joints)`: MakeHuman base mesh + macro targets (`macrodetails/universal-*`, race) + extra
  targets + default skeleton (`rigs/default.mhskel`) + skin weights (`default_weights.mhw`). Reads only
  `data/3dobjs`, `data/targets`, `data/rigs` (exactly what setup fetches).
* `athlete.py` - `ATHLETE` preset (muscle 1.0, weight 0.38, v-shape/pec/lat/abs/arm/leg targets).
* `body_v2.py` - `build(subdiv=2, extra=())` -> `(body, rig)`: ATHLETE + ideal proportions, subdivision
  applied (vertex groups kept), Armature modifier re-added. ~216k verts at subdiv 2.
* `v2/anatomy.py` - own 58-part muscle atlas: polygons in 2D charts (limb cylinders, torso cylinder, ortho
  projections), signed distances, argmax competition -> tiled muscles with grooves; left side modelled,
  mirrored. `compute(body, rig)` (rest pose, before posing) returns a dict:
  `names`, `key_of` (part -> app muscle key, e.g. deltoid_anterior -> shoulders), `score`, `label` (per-vertex
  part index), `groove` (0..1), `gsd` (crisp groove sign fields, one per colour bit), `gstr` (groove strength),
  `disp` (relief, metres, soft ceiling), `fib` (coordinate across fibres), `fibw` (striation weight), `s_all`
  (per-part signed distances), `bridge`, `polys`. `highlight(result, primary_keys, secondary_keys)` ->
  `(hp, hs)` signed fields (> 0 inside, crisp outline). Keys produced by the atlas: chest shoulders triceps
  biceps forearms abs obliques lats back traps lower_back glutes quads hamstrings adductors abductors calves
  neck (+ knee); `render_press.REKEY` splits e.g. `deltoid_posterior -> shoulders_rear`,
  `serratus_* -> serratus` so the press highlights only anterior+lateral delts. `mesh_from_blender`,
  `mesh_from_npz` for offline tests (`v2/test_anatomy_unit.py` checks key coverage).
* `v2/look.py` - illustrative look: `setup_render(w, h, spp, threads)` (Cycles, OIDN accurate, Standard +
  Medium High Contrast, transparent film, then `core.device.apply`), `setup_lights(center, cam)`,
  `body_material(body=, edge, groove_k, stri_k, stri_spacing, rim_min, ao_dist, rim_w, ao_min, lit_stri, ...)`
  reading mesh attributes `hp hs groove fib fibw hair hairh brow eye shorts`, `head_masks(body, rig)` (crew
  cut, brows, eyes), `make_shorts(body, rig, ...)`, `write_attr`, `face_targets()` (masculine face targets),
  `composite_on_bg(png_in, png_out, bg=(241,)*3, downscale, shadows)` (linear-light composite, Lanczos
  downscale with de-ringing, faint contact shadows).
* `v2/staging.py` - props + pose + camera for the seated dumbbell press: `make_flat_bench`,
  `make_plate_dumbbell`, `pose_press(body, rig, k, params)` (k 0 = bottom, 1 = lockout; IK arms, power grip
  solved against the handle and cached in `out/v2/staging/cache`, straddle legs, feet flat), `build_stage(body,
  rig, params, bench_front, bench_yaw)` (bench + dumbbells, glutes on pad, soles on z=0),
  `setup_camera(w, h, stage, yaw, lens, cam_h, pitch, fill, top_margin)` (fixed portrait camera fitted to the
  whole motion), `check_contacts` (penetration/gap diagnostics logged per frame), `DEFAULTS` (all pose params).
* `v2/render_press.py` - the integrated render. CLI: `--mode stills|frames --res WxH --ss N (supersample, Lanczos
  down) --spp --nf (frames) --ks 0,1 (stills) --out DIR --tag NAME --device --cam JSON --params JSON --stage JSON
  --look JSON --disp --exposure --secondary keys --bulge --axilla JSON --csmooth JSON|off --shared-cam --border
  --blend --threads`. Stills: `OUT/TAG_kNNN.png` (+ `raw/` RGBA), per-pose camera refit. Frames: `OUT/fNNN.png`
  RGBA + `OUT/comp/fNNN.png`. Adds deltoid bulge / axilla hollow shape keys and a corrective smooth.
  `render_press_verify.py` logs tone/orange metrics (`[verify] {...}`).
* `core/encode_loop.py` - frames dir -> `NAME.mp4`, `NAME.webm` (light), `NAME_alpha.webm` (VP9 alpha, for
  the dark UI), `NAME_poster.png/.webp`, `NAME_thumb.webp`, `NAME_thumb_alpha.webp` (360 px wide). Ping-pong
  with holds, 20 fps. ffmpeg only.

## 6. v3 (in progress - the current focus)

Started because the user found v2 unnatural. A critique loop (render -> compare side by side with the Hevy
crop -> score naturalness/closeness 0-10 -> fix) targets **>= 8.5/10 vs Hevy**; not reached yet. The v3 files
were copied mid-flight and may be re-synced (`python3 tools/port_scratch.py <old_scratch_r3d> --only v3`
rewrites paths automatically - it only applies to the old cloud layout).

* `v3/body_v3.py` - leaner "men's physique" model on the same MakeHuman topology/skeleton: narrower shoulders,
  smaller v-shape/pecs/lats, lighter arms/thighs, longer torso/neck/upper arm, bigger hands, optional axilla
  re-weighting (fixes the LBS balloon at lockout). `build(subdiv, extra, targets={...})`.
* `v3/anatomy_v3.py` - evaluates the (v3-tuned) atlas on the v2-shaped reference mesh and transfers fields by
  vertex index (same topology). `compute(body, rig, post=...)`.
* `v3/anatomy_style_v3.py` - Hevy-like restyle of the anatomy result: broad domes (`DOME_EXP`, `SMOOTH_IT`),
  per-boundary groove strengths (strong: linea alba, ab intersections, lower pec, delt notch, serratus,
  obliques, lat edge, iliac line, knee; medium halved and broken by noise; minor removed), per-part striation
  weights. `restyle(r, mesh, atlas)` in place.
* `v3/look_v3.py` - high-key look: Standard view + look None + custom `TONE_CURVE`, `EXPOSURE` as light gain,
  soft key from upper left + camera headlight, low specular, cylinder falloff, narrow cavity AO, TANQ orange
  `PRIM_TINT` (lit ~#FFA64D / mid #F98924 / shadow #C95B0A) with a darker inner border (`HL_BORDER`),
  `LIMB_DARK`, background **252** grey, sub-pixel soften of the subject (`SOFTEN_PX`).
* `v3/staging_v3.py` - pose naturalness: much less shoulder shrug at lockout, nod at the skull not the neck,
  head yaw, soft "( )" arm framing at lockout, camera lens 95 / height 1.0 m / pitch 5 / yaw 42, matte black
  plates, darker pad.
* `v3/render_press_v3.py` - integrated v3 render; same CLI as v2 plus `--body JSON --pecflat JSON --style 0|1
  --soften PX --bg R,G,B --limb JSON --stylep JSON --lookp JSON --bodyver v3|v2`. Falls back to the v2 module
  if a v3 module fails to import (logged in `FALLBACKS`). Other v3 scripts are A/B test renders
  (`render_body_v3`, `render_staging_v3`, `render_look_test`) and probes.
* Known gaps (fix these first): shoulder bulk / mass at lockout (deltoid + trap region too big, LBS), the
  tiptoe foot (near foot not flat / plantarflexed look), **plastic look** from grooves everywhere (Hevy shows
  fewer, softer separations), and overall **mid-grey tone vs Hevy's high-key** (Hevy lit planes 225-240,
  much brighter overall). See STYLE_SPEC.md for the numeric targets (it was written for v2; v3 deliberately
  softens the "grooves everywhere" parts of it).

## 6b. PC iteration 1 (2026-12-17) - findings against the user's Hevy screenshots

The user sent four Hevy screenshots (phone, ~930 px wide): seated DB overhead press, DB triceps extension,
cable lat pulldown, incline DB press. Cropped subjects are in `ref/` (gitignored, NEVER commit):
`hevy_seated_ohp_db.png` (= `hevy_crop.png`, 322x510), `hevy_triceps_ext_db.png`, `hevy_lat_pulldown.png`,
`hevy_incline_press_db.png`. They are much smaller than the 660x1050 crop STYLE_SPEC was written against, so
the old region-based tools (`v3/lookdiag/stats.py`, `v3/tools/look_cmp_v3.py`) no longer line up; use the new
resolution-independent `v3/tools/tone_stats.py` (upper-body skin percentiles + gradient "detail" at a matched
509 px subject height) and `v3/tools/zoom_band.py` (same body band side by side).

Measured (upper-body skin, sRGB luminance; grad = detail):

| | p25 | p50 | p75 | p95 | grad p50 |
|---|---|---|---|---|---|
| Hevy OHP | 147 | 184 | 218 | 244 | 13.8 |
| v2 | 110 | 163 | 207 | 254 | 13.7 |
| v3 before | 166 | 204 | 223 | 236 | 6.6 |
| v3 it1 (now default) | 143 | 179 | 198 | 220 | 7.8 |

* Hevy background is ~252-255, not 241 (STYLE_SPEC is outdated there; v3 already uses 252).
* v2 has Hevy's amount of detail but is too dark and too bulky; v3 had the better pose/body but was washed out
  and flat (half the detail). `--exposure` (not `--lookp EXPOSURE`, the CLI overwrites it) is the tone knob.
* Things that did NOT raise detail much: `--disp` (relief is capped by `anatomy_style_v3.CEIL_KNEE` 7 mm),
  `--style 0`, `--bodyver v2`, stronger grooves/striations, `MED`/`WEAK`, moving the key light. So the
  flatness comes from the v3 look (material/lighting), not the anatomy fields: Hevy shades every big muscle
  (pecs, delts, lats, quads) as a dome with a dark lower/outer falloff; v3 lights frontally and evenly.
* Adopted as defaults (it1): `--exposure 0.2`; look `groove_k 0.6, ao_min 0.3, cav_min 0.25, stri_k 0.4`;
  pec_flat off; body pectoral 1.0, v-shape 0.40, dorsi 0.6, shoulder-dist-decr 0.4; staging `top_out 0.15`
  (arms open into a V like Hevy) and `gh_below_chin 0.30` (lower shoulders, visible neck). Old v3 stills are
  kept locally in `out/v3_before_it1/`.
* Still open (next): (1) big-form dome shading in `look_v3.body_material` (per-part falloff from the atlas
  `s_all`/dome fields, or a matcap-like facing term per muscle) to reach grad ~12-14 while keeping p50 ~180;
  (2) highlights p75/p95 too compressed (TONE_CURVE shoulder, 198/220 vs 218/244); (3) head: Hevy's is
  larger with a 3/4 face, ours reads small and long; (4) arms thicker (biceps/triceps) and more pec volume;
  (5) Hevy's OHP highlight also covers the near-side serratus/upper pec edge - TANQ keeps its own mapping
  (shoulders primary, triceps secondary) unless the user asks otherwise.
* **PC it2 (same day): big-form dome shading** - fixes open point (1). `render_press_v3.dome_field()` writes a
  per-vertex `dome` attribute (0 on a muscle outline -> 1 at its thickest part, sine profile per atlas tile,
  weighted per part by `DOME_W`, 1 on bare skin); `look_v3.body_material(dome_k, dome_gamma, dome_bump,
  dome_dist)` darkens toward each outline (`1 - dome_k*(1-dome)^dome_gamma`) and adds a broad bump (lit
  upper side, dark lower/outer side). Defaults `dome_k 0.75, dome_gamma 2, dome_bump 2.5, dome_dist 0.012`,
  `--exposure 0.55`. tone_stats at lockout: p25/p50/p75/p95 127/172/205/231, grad p50 13.5 (Hevy
  147/184/218/244, 13.8). Weak dome on the neck (SCM 0.2) and forearms (0.4): stronger read as dark ropes.
  Still open: mid shadows a bit too dark (<110: 18 % vs 8.5 %), highlights compressed, head, arm thickness.
* **PC it3 (same day)** - fixes of it2's leftovers, all now defaults:
  * Facet stairs on the bent far thigh (bottom pose) came from the dome bump: the attribute is linear per
    triangle, so its bump gradient jumps at every edge of the stretched thigh triangles. `DOME_SMOOTH` 4 -> 16
    with `dome_bump` 2.5 -> 6.0 removes them and keeps the volume (25 iterations without a stronger bump lost
    half the detail). New CLI `--rpp JSON` overrides render_press_v3 globals (`DOME_SMOOTH`, `DOME_W` ...).
  * Shadows: `TONE_CURVE` toe/mids lifted ((0.1,0.13),(0.3,0.36),(0.6,0.64),(0.9,0.82),...) and lighter
    silhouette rims (`rim_min` 0.18 -> 0.32, `limb_rim_min` 0.08 -> 0.22). `ao_min`/`cav_min` changes did
    nothing measurable. Most remaining <110 pixels are silhouette rims, abs grooves and the hair.
  * Head: `head-scale-horiz/depth/vert-incr` 0.8/0.6/0.4 + `head-square` 0.3; `head_yaw`/`head_yaw_top`
    20/16 -> 10/10 (3/4 face like Hevy instead of a profile).
  * Arms: `upperarm-scale-horiz/depth-incr` 0.8, `lowerarm-scale-horiz/depth-incr` 0.4/0.3,
    `upperarm-muscle-incr` 1.0, `upperarm-shoulder-muscle-incr` 0.8.
  * tone_stats at lockout (720x900 test): p25/p50/p75/p95 138/184/209/233, <110 16 %, grad p50 11.9 (Hevy
    147/184/218/244, 8.5 %, 13.8). Bottom pose: p25 103 (was 96).
  * Still open: face reads flat/pale (Hevy has darker brow/eye sockets), highlights still compressed
    (p75/p95), fine striation moire on the thigh at small sizes, the bottom pose is darker than the top.
* Other references give framing for later specs: triceps extension = standing, near-frontal, small in frame;
  lat pulldown = back 3/4 view with a full machine; incline press = incline bench, 3/4 from the feet side.

## 7. Next steps (in order)

1. **Finish the v3 look** with the user: render on the PC (fast GPU iterations), compare with their Hevy
   screenshot in `ref/`, iterate until they say it is as good as / better than Hevy. Promote v3 to the default
   in `render-sample.*` when it wins.
2. **Data-driven exercise specs for all 101 slugs**: one pose/motion file per slug (e.g. `specs/<slug>.json`
   or `.py`): keyframes (k -> joint targets/IK goals), props (`barbell`, `dumbbell`, `cable` + stack/handle,
   `machine` (simplified generic machines), `bench` (flat/incline/decline), `pull-up bar`, `bodyweight`/none,
   kettlebell, smith), stance (standing/seated/lying/hanging), camera (yaw, framing), primary/secondary
   highlight from the app keys (`muscle`, `secondary` of the library row; mapping via `anatomy` `key_of`;
   define policies for `cardio`/`full_body`). Generalise `staging.py` (it is press-specific today) into
   reusable pose primitives + prop builders. Start with high-traffic exercises (bench press, squat, deadlift,
   rows, pull-ups, curls) and reuse poses across variants.
3. **Batch renderer**: `render_batch.py --slugs ... --device auto` -> per slug: motion frames, loop
   MP4/WebM (ping-pong), poster, 360 px WebP thumbnail, in a transparent variant (dark UI) and/or a dark-bg
   variant; skip slugs whose spec+code hash did not change; parallel-safe output folders.
4. **App integration**: put assets under e.g. `gym-app/web/public/exercises/<slug>/` (or a CDN), add a manifest,
   replace `ExerciseFigure` in `ExerciseThumb` / `ExerciseHero` with `<video autoplay loop muted playsinline>`
   + poster/thumbnail `<img>`, keep the SVG figure as fallback when a slug has no render. Note: VP9 alpha
   WebM does not play with transparency in Safari/iOS - for iOS use the light/dark-background MP4 (or HEVC
   with alpha later).
5. **Commit outputs size-consciously**: WebM/MP4 small (CRF ~36 VP9 / ~23 H.264, 720x900 or smaller),
   WebP thumbnails; never commit PNG frame dumps (`out/` is ignored).

## 8. Timing data

### User's PC (verified 2026-12-17): Windows 10, GTX 1660 Ti 6 GB, driver 610.74, Blender 5.3.1, OptiX

* Setup was already done on the PC (`.blender-path`, `.pydeps/py313`, `mh/`); `tools/check_env.py` -> RESULT OK,
  `[device] mode=auto -> GPU OPTIX: NVIDIA GeForce GTX 1660 Ti`. `render-sample.ps1` works from Git Bash via
  `powershell -NoProfile -ExecutionPolicy Bypass -File ...` (Windows PowerShell 5.1), no script fixes needed.
* `render-sample -Quick` (v2): **122 s** total (stills ~4 s each, frames ~2.3 s each; the rest is scene build).
* Full v2 sample: **590 s**; full v3 sample: **630-690 s**. Stills 1080x1350 `--ss 2` 128 spp: **~95-135 s**
  each (cloud CPU: 7-10 min). Motion frames 720x900 48 spp: **~7.5 s** each (cloud: 25 s). Scene build
  ~25-40 s per Blender process (v3 longer), it dominates short test renders.
* The 1660 Ti has no RT cores, so OptiX gains nothing: CUDA was ~12 % faster on a 720x900 64 spp still
  (7.0 s vs 8.0 s). Try `TANQ_GPU_BACKENDS=CUDA` for long batches.
* Fast look iteration: one v3 still at 720x900 `--ss 1 --spp 64 --ks 1` = ~45 s per variant (incl. build).

### Cloud (4 CPUs, no GPU, Blender 5.3.1)

* 1080x1350, `--ss 2` (renders 2160x2700), 128 spp still: ~7-10 min each.
* 720x900, 48 spp motion frame: ~25 s each (24 frames ~10 min). Scene build ~15-20 s per process.
* `render-sample --quick` (540x675 stills + 8 frames at 360x450): ~3 min.
* Expect a GPU to be 10-50x faster on the render part (OptiX/CUDA on NVIDIA, HIP on AMD, oneAPI on Intel Arc).
  Measure and report the real numbers on the PC.

## 9. Git

* Branch: `claude/gracious-dijkstra-2m2s1i` (keep working on it unless the user says otherwise).
* Commit message trailer: copy the format from `git log -1` (the previous commits end with a
  `Co-Authored-By: ...` line and a `Claude-Session: ...` line - reuse the same trailer lines the system gives
  you in this session).
* Never commit `mh/`, `out/`, `ref/`, `.pydeps/`, Hevy material or large binaries.
