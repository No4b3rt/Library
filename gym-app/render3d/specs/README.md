# Exercise specs (data-driven renders in the approved v6 look)

One JSON per app slug (`server/src/db/exercise-library.ts`). `render_exercise.py` merges it over `_base.json`
(the approved v6 shoulder-press settings: background, camera, seated/standing pose blocks) and starts
`v3/render_press_v3.py` with `v3/exercise_hook.py` as `--pre`/`--post`; the hook chains the v6 look hook
(`out/fal/chatgpt/gpt/hook6.py` + `v6/tanq_fal.py`, not in git; override with env `LOOK_HOOK`).

| field | meaning |
|---|---|
| `pose` | `seated_bench` (flat bench, as the press) or `standing` (no bench, feet on the floor) |
| `primary`, `secondary` | app muscle keys highlighted orange (primary) / lighter orange (secondary) |
| `params` | staging_v3 pose params over the pose block; `arm_keys` + `arm_pole` = keyframed arms (`v3/exercise_motion.py`) |
| `cam`, `stage` | overrides of the camera (`yaw`, `fill`, `cam_h`, `pitch`, `lens`) and of `build_stage` |
| `bulge` | deltoid corrective at k = 1 (m); 0 for arm/leg lifts |
| `discs` | dumbbell plates `[[radius, thickness], ...]` (lighter for isolation lifts) |
| `fal` | v6 look props (`press_delts: false` for everything that is not an overhead press) |

`arm_keys`: list of `{k, ua, fa, palm, clav, shelev, wrist_ext}`; `ua`/`fa` = upper-arm / forearm direction
`[out, forward, up]` (mirrored per side), `palm` = palm angle about the forearm from the elbow hinge
(0 neutral, -90 supinated, 90 pronated), `clav`/`shelev` = shoulder-girdle elevation in degrees.

```
python render_exercise.py bicep-curl-dumbbell --res 360x450 --spp 16            # quick stills k=0/k=1
python render_exercise.py --all --mode frames --nf 24 --res 720x900 --spp 32    # loop frames
python core/encode_loop.py --frames out/ex/<slug>/frames --out out/ex/enc --name <slug> --no-alpha
```
The app plays `web/public/anim/<slug>.webm|.mp4` (+ `_poster.webp`) for slugs listed in `web/src/lib/exerciseAnims.json`.
