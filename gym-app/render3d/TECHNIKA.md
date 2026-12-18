# Exercise technique: check it twice, before the brief and before the upload

The target pictures (fal.ai) set the look, framing and equipment only. Some of them show the exercise wrongly, so the
movement always comes from this file. For every new exercise:

1. **Before the brief:** read at least two independent guides (StrengthLog, NASM, ACE, Healthline, Legion, BarBend …)
   and the app's own steps in `server/src/db/content/`. Where they disagree, take the majority and write it down here.
   Put into the brief: who holds what and how (grip, which hand), where the resistance comes from, start and peak as
   joint angles, what must stay still.
2. **Before the upload:** `blender -b out/bridge/<slug>.blend --python tools/check_form.py` (angles + side, front and
   top views; read-only) and compare with the numbers below. A 3/4 camera hides mistakes. Then look at the frames.

| slug | start | peak | must hold | guides |
|---|---|---|---|---|
| lat-pulldown | elbow ≥ 165°, bar overhead | bar at the upper chest, elbows down and slightly back | overhand, wider than shoulders; torso 10–20° back, still; thighs under the pad | StrengthLog, NASM, Healthline |
| seated-cable-row | arms nearly straight, back straight | handle at the abdomen, elbows just behind the torso | torso near vertical, elbows close to the body, knees slightly bent | StrengthLog, Legion, BarBend |
| incline-chest-press-machine | handles at the upper chest, under the collarbones | arms nearly straight, not locked | back pad 30–45°, elbows 45–60° from the torso | Gravitus, Liftosaur |
| lateral-raise-cable | hand with the handle in front of the hips | arm out to the side, hand at shoulder height, not above | the hand FARTHER from the machine works; low pulley, cable crosses in front of the body; elbow 150–170° | Healthline, Legion, WorkoutLabs, Gravitus (Liftosaur alone: near hand) |
| overhead-triceps-extension | dumbbell behind the head, elbow 70–90° | arms nearly straight overhead | one dumbbell hanging vertically, both palms under the inside of the top plate; upper arms near vertical and still, elbows forward | ACE, Healthline |
| preacher-curl-dumbbell | elbow 160–165°, no hyperextension | forearm just before vertical | upper arm flat on the pad in every frame, armpit at its top edge, palm up | BodySpec, Catalyst Athletics |
| cable-crunch | kneeling, facing the machine, hands with the rope beside the head | spine rounded, elbows toward mid-thigh | hips high and still (< 3 cm), knee angle constant, hands fixed to the head | Legion, Breaking Muscle (FitnessVolt alone: hips hinge) |
| v-up | lying, arms overhead, legs straight | V, balance on the glutes, hands toward the feet | legs and torso rise together, knees ≥ 170° | WebMD, Rogue, Liftosaur |

## Push, Pull, Lower and later batches

Checked descriptions live in `technika/<batch>.json` (setup, start, peak, what must hold, typical mistakes, what the target
picture shows wrongly, where guides disagree, sources). `python tools/make_brief.py push pull lower` turns the copies in
`out/bridge/technika/` into the text file ChatGPT reads through Blender and a numbered sheet of target pictures on which the
wrong ones are marked. Variants chosen: cable-row-single-arm half-kneeling, knee-raise-parallel-bars on a captain's chair,
reverse-fly-cable one-arm with the far hand. squat-barbell and leg-press run straight -> bottom -> straight.
