import { dir, L, type AnimDef, type Implement, type Pose, type Shape, type Vec } from './engine';

/* ---------- helpers ---------- */
const G = 186; // ground
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];
const at = (p: Vec, angle: number, d: number): Vec => add(p, dir(angle, d));
/** a straight plank (bench pad, backrest) between two points, `w` thick */
const slab = (a: Vec, b: Vec, w = 7, tone: 'dark' | 'light' = 'dark'): Shape => ({ t: 'line', x1: a[0], y1: a[1], x2: b[0], y2: b[1], w, tone });
const post = (x: number, top: number, w = 5): Shape => ({ t: 'rect', x: x - w / 2, y: top, w, h: G - top, r: 1 });
const flatBench = (x1: number, x2: number, top: number): Shape[] => [
  { t: 'rect', x: x1, y: top, w: x2 - x1, h: 7, r: 3 },
  post(x1 + 10, top + 7),
  post(x2 - 10, top + 7),
];
/** hip position so that a figure with the given torso angle rests its back on a pad at `padTop` */
const STAND: Pose = { hip: [100, 101], torso: 0, arm: [180, 180], leg: [180, 180] };
const stand = (o: Partial<Pose> = {}): Pose => ({ ...STAND, ...o });

const pair = (a: Pose, b: Pose): [Pose, Pose] => [a, b];
const withImpl = (d: AnimDef, implement: Implement): AnimDef => ({ ...d, implement });

/* ---------- lying presses ---------- */
const lyingHip: Vec = [118, 128];
const lyingLegs: [number, number] = [115, 180];
const benchProps = flatBench(36, 134, 141);
const bench_press: AnimDef = {
  view: 'side',
  implement: 'barbell',
  props: [...benchProps, { t: 'rect', x: 58, y: 40, w: 5, h: 146, r: 1 }, { t: 'rect', x: 50, y: 56, w: 18, h: 5, r: 1 }],
  frames: pair(
    { hip: lyingHip, torso: -90, arm: [112, -8], leg: lyingLegs },
    { hip: lyingHip, torso: -90, arm: [8, 4], leg: lyingLegs },
  ),
};
const bench_press_db: AnimDef = { ...bench_press, implement: 'dumbbell', props: benchProps };
const floor_press_db: AnimDef = {
  view: 'side',
  implement: 'dumbbell',
  frames: pair(
    { hip: [120, 173], torso: -90, arm: [172, 2], leg: [40, 160] },
    { hip: [120, 173], torso: -90, arm: [8, 4], leg: [40, 160] },
  ),
};

function inclined(torso: number, hip: Vec): Shape[] {
  const back = torso - 90;
  const sh = at(hip, torso, L.torso + 8);
  return [
    slab(at(at(hip, back, 15), torso, -4), at(sh, back, 15), 8),
    { t: 'rect', x: hip[0] - 14, y: hip[1] + 12, w: 36, h: 7, r: 3 },
    post(hip[0] + 2, hip[1] + 19),
    { t: 'line', x1: at(hip, back, 15)[0], y1: at(hip, back, 15)[1], x2: hip[0] - 20, y2: G, w: 4 },
  ];
}
const incline_hip: Vec = [114, 142];
const incline_press: AnimDef = {
  view: 'side',
  implement: 'barbell',
  props: inclined(-52, incline_hip),
  frames: pair(
    { hip: incline_hip, torso: -52, arm: [172, 28], leg: [100, 178] },
    { hip: incline_hip, torso: -52, arm: [14, 10], leg: [100, 178] },
  ),
};
const incline_press_db = withImpl(incline_press, 'dumbbell');

const decline_hip: Vec = [120, 124];
const decline_press: AnimDef = {
  view: 'side',
  implement: 'barbell',
  props: [slab(at(decline_hip, -15, 14), at(at(decline_hip, -105, 64), -15, 14), 8), post(70, 150), post(120, 140)],
  frames: pair(
    { hip: decline_hip, torso: -105, arm: [118, -18], leg: [118, 182] },
    { hip: decline_hip, torso: -105, arm: [2, 0], leg: [118, 182] },
  ),
};

/* ---------- seated machines ---------- */
function seat(hip: Vec, torso: number, high = true): Shape[] {
  const back = torso - 90;
  return [
    { t: 'rect', x: hip[0] - 16, y: hip[1] + 12, w: 40, h: 7, r: 3 },
    post(hip[0] + 4, hip[1] + 19, 6),
    ...(high ? [slab(at(hip, back, 15), at(at(hip, torso, L.torso + 6), back, 15), 9)] : []),
  ];
}
const seatedHip: Vec = [86, 140];
const seatedLegs: [number, number] = [90, 180];
const machine_chest_press: AnimDef = {
  view: 'side',
  implement: 'handle',
  props: [...seat(seatedHip, -6), { t: 'rect', x: 150, y: 40, w: 10, h: 146, r: 2 }, { t: 'line', x1: 155, y1: 60, x2: 130, y2: 92, w: 4 }],
  frames: pair(
    { hip: seatedHip, torso: -6, arm: [250, 88], leg: seatedLegs },
    { hip: seatedHip, torso: -6, arm: [92, 90], leg: seatedLegs },
  ),
};
const machine_shoulder_press: AnimDef = {
  view: 'side',
  implement: 'handle',
  props: [...seat(seatedHip, -6), { t: 'rect', x: 40, y: 0, w: 8, h: 186, r: 2 }],
  frames: pair(
    { hip: seatedHip, torso: -6, arm: [150, 5], leg: seatedLegs },
    { hip: seatedHip, torso: -6, arm: [10, 5], leg: seatedLegs },
  ),
};
const seated_db_press: AnimDef = {
  view: 'side',
  implement: 'dumbbell',
  props: seat(seatedHip, -4),
  frames: pair(
    { hip: seatedHip, torso: -4, arm: [160, 2], leg: seatedLegs },
    { hip: seatedHip, torso: -4, arm: [6, 2], leg: seatedLegs },
  ),
};
const machine_row: AnimDef = {
  view: 'side',
  implement: 'handle',
  props: [
    { t: 'rect', x: seatedHip[0] - 16, y: seatedHip[1] + 12, w: 40, h: 7, r: 3 },
    post(seatedHip[0] + 4, seatedHip[1] + 19, 6),
    { t: 'rect', x: 116, y: 82, w: 8, h: 36, r: 3, tone: 'light' },
    { t: 'rect', x: 160, y: 30, w: 10, h: 156, r: 2 },
  ],
  frames: pair(
    { hip: seatedHip, torso: 6, arm: [92, 92], leg: seatedLegs },
    { hip: seatedHip, torso: -4, arm: [210, 92], leg: seatedLegs },
  ),
};
const leg_extension: AnimDef = {
  view: 'side',
  props: [...seat(seatedHip, -12), { t: 'circle', cx: 0, cy: 0, r: 0 }],
  frames: pair(
    { hip: seatedHip, torso: -12, arm: [175, 175], leg: [90, 178] },
    { hip: seatedHip, torso: -12, arm: [175, 175], leg: [90, 92] },
  ),
};
const seated_leg_curl: AnimDef = {
  view: 'side',
  props: [...seat(seatedHip, -12), { t: 'rect', x: 92, y: 120, w: 40, h: 7, r: 3, tone: 'light' }],
  frames: pair(
    { hip: seatedHip, torso: -12, arm: [150, 110], leg: [92, 100] },
    { hip: seatedHip, torso: -12, arm: [150, 110], leg: [92, 195] },
  ),
};
const hip_abduction: AnimDef = {
  view: 'front',
  props: [{ t: 'rect', x: 72, y: 112, w: 56, h: 8, r: 3 }, post(100, 120, 8)],
  frames: pair(
    { hip: [100, 104], torso: 0, arm: [175, 175], leg: [178, 182] },
    { hip: [100, 104], torso: 0, arm: [175, 175], leg: [140, 160] },
  ),
};
const hip_adduction: AnimDef = { ...hip_abduction, frames: [hip_abduction.frames[1], hip_abduction.frames[0]] };
const leg_press: AnimDef = {
  view: 'side',
  props: [
    slab([40, 150], [78, 108], 9),
    { t: 'rect', x: 40, y: 150, w: 60, h: 8, r: 3 },
    post(60, 158, 8),
    slab([150, 70], [176, 104], 8, 'light'),
    { t: 'line', x1: 120, y1: 150, x2: 190, y2: 60, w: 5 },
  ],
  frames: pair(
    { hip: [86, 140], torso: -48, arm: [120, 100], leg: [20, 145] },
    { hip: [86, 140], torso: -48, arm: [120, 100], leg: [48, 58] },
  ),
};
const hack_squat: AnimDef = {
  view: 'side',
  props: [slab([46, 160], [112, 30], 9), slab([120, 184], [160, 178], 6, 'light')],
  frames: pair(
    { hip: [100, 120], torso: -24, arm: [150, 70], leg: [110, 205] },
    { hip: [86, 86], torso: -24, arm: [150, 70], leg: [158, 162] },
  ),
};

/* ---------- squats & lunges ---------- */
const squatDown: Pose = { hip: [86, 141], torso: 38, arm: [120, 300], leg: [92, 202] };
const squatUp: Pose = stand({ torso: 4, arm: [130, 300] });
const squat: AnimDef = { view: 'side', implement: 'barbell', frames: pair(squatDown, squatUp), props: [] };
// bar on the back: rendered by drawing the plate at the shoulder via arm pose (hands at the bar)
const front_squat: AnimDef = {
  view: 'side', implement: 'barbell',
  frames: pair({ hip: [88, 140], torso: 20, arm: [140, 330], leg: [96, 200] }, stand({ torso: 2, arm: [140, 330] })),
};
const goblet_squat: AnimDef = {
  view: 'side', implement: 'kettlebell',
  frames: pair({ hip: [88, 141], torso: 24, arm: [160, 340], leg: [94, 200] }, stand({ torso: 2, arm: [165, 345] })),
};
const bw_squat: AnimDef = {
  view: 'side',
  frames: pair({ hip: [86, 141], torso: 34, arm: [90, 90], leg: [92, 202] }, stand({ arm: [90, 90] })),
};
const split = (frontThigh: number, frontShin: number, backThigh: number, backShin: number, hipY: number, x = 96): Pose => ({
  hip: [x, hipY], torso: 2, arm: [180, 180], leg: [frontThigh, frontShin], leg2: [backThigh, backShin],
});
const lunge: AnimDef = {
  view: 'side', implement: 'dumbbell',
  frames: pair(split(95, 180, 185, 255, 141), split(150, 175, 205, 195, 105)),
};
const walking_lunge = lunge;
const reverse_lunge: AnimDef = { ...lunge, implement: 'none', frames: pair(split(95, 180, 185, 255, 141), stand()) };
const bulgarian: AnimDef = {
  view: 'side', implement: 'dumbbell',
  props: flatBench(14, 56, 132),
  frames: pair(
    { hip: [94, 140], torso: 10, arm: [180, 180], leg: [100, 180], leg2: [205, 300] },
    { hip: [98, 108], torso: 4, arm: [180, 180], leg: [160, 178], leg2: [210, 285] },
  ),
};
const step_up: AnimDef = {
  view: 'side', implement: 'dumbbell',
  props: [{ t: 'rect', x: 108, y: 146, w: 50, h: 40, r: 3 }],
  frames: pair(
    { hip: [92, 108], torso: 8, arm: [180, 180], leg: [118, 190], leg2: [182, 182] },
    { hip: [120, 64], torso: 0, arm: [180, 180], leg: [180, 180], leg2: [150, 210] },
  ),
};

/* ---------- hinges ---------- */
const deadlift: AnimDef = {
  view: 'side', implement: 'barbell',
  frames: pair({ hip: [80, 128], torso: 62, arm: [178, 180], leg: [118, 196] }, stand({ torso: -4, arm: [184, 184] })),
};
const sumo_deadlift: AnimDef = {
  view: 'front', implement: 'barbell',
  frames: pair({ hip: [100, 140], torso: 0, arm: [182, 180], leg: [140, 175] }, { hip: [100, 104], torso: 0, arm: [182, 180], leg: [165, 170] }),
};
const rdl: AnimDef = {
  view: 'side', implement: 'barbell',
  frames: pair({ hip: [84, 104], torso: 82, arm: [178, 180], leg: [165, 186] }, stand({ torso: -2, arm: [182, 182] })),
};
const rdl_db = withImpl(rdl, 'dumbbell');
const kb_swing: AnimDef = {
  view: 'side', implement: 'kettlebell',
  frames: pair({ hip: [84, 118], torso: 60, arm: [200, 200], leg: [150, 196] }, stand({ torso: -4, arm: [90, 90] })),
};
const back_extension: AnimDef = {
  view: 'side',
  props: [slab([96, 130], [140, 168], 10), { t: 'line', x1: 120, y1: 150, x2: 128, y2: G, w: 5 }, slab([160, 172], [176, 182], 6, 'light')],
  // arms crossed on the chest; the body rises from hanging to in line with the legs
  frames: pair(
    { hip: [110, 118], torso: 196, arm: [350, 186], leg: [122, 130] },
    { hip: [110, 118], torso: 300, arm: [95, 290], leg: [122, 130] },
  ),
};
const superman: AnimDef = {
  view: 'side',
  frames: pair(
    { hip: [116, 174], torso: 270, arm: [270, 270], leg: [90, 90] },
    { hip: [116, 174], torso: 282, arm: [282, 284], leg: [84, 84] },
  ),
};
const hip_thrust: AnimDef = {
  view: 'side', implement: 'barbell',
  props: flatBench(20, 72, 128),
  frames: pair(
    { hip: [96, 168], torso: -62, arm: [40, 70], leg: [62, 168] },
    { hip: [110, 128], torso: -88, arm: [-2, 70], leg: [92, 178] },
  ),
};
const glute_bridge: AnimDef = {
  view: 'side',
  frames: pair(
    { hip: [100, 174], torso: 272, arm: [180, 90], leg: [52, 160] },
    { hip: [102, 150], torso: 250, arm: [160, 92], leg: [80, 168] },
  ),
};
const single_leg_bridge: AnimDef = {
  ...glute_bridge,
  frames: pair({ ...glute_bridge.frames[0], leg2: [60, 110] }, { ...glute_bridge.frames[1], leg2: [88, 100] }),
};
const cable_kickback: AnimDef = {
  view: 'side', implement: 'none',
  props: [{ t: 'rect', x: 160, y: 10, w: 10, h: 176, r: 2 }, { t: 'line', x1: 165, y1: 178, x2: 60, y2: 180, w: 1.5, tone: 'light' }],
  frames: pair(
    { hip: [100, 101], torso: 30, arm: [120, 120], leg: [180, 180], leg2: [185, 180] },
    { hip: [100, 101], torso: 30, arm: [120, 120], leg: [180, 180], leg2: [235, 200] },
  ),
};

/* ---------- pulls ---------- */
const pull_up: AnimDef = {
  view: 'front',
  props: [{ t: 'line', x1: 30, y1: -6, x2: 170, y2: -6, w: 5 }, post(34, -8, 6), post(166, -8, 6)],
  frames: pair(
    { hip: [100, 118], torso: 0, arm: [25, 5], leg: [176, 186] },
    { hip: [100, 84], torso: 0, arm: [110, 15], leg: [176, 190] },
  ),
};
const chin_up = pull_up;
const lat_pulldown: AnimDef = {
  view: 'front', implement: 'barbell',
  props: [{ t: 'rect', x: 70, y: 140, w: 60, h: 8, r: 3 }, post(100, 148, 8), { t: 'rect', x: 74, y: 112, w: 52, h: 6, r: 3, tone: 'light' }, { t: 'line', x1: 100, y1: -14, x2: 100, y2: 20, w: 1.5, tone: 'light' }],
  frames: pair(
    { hip: [100, 128], torso: 0, arm: [32, 8], leg: [92, 180], leg2: [-92, 180] },
    { hip: [100, 128], torso: 0, arm: [118, 12], leg: [92, 180], leg2: [-92, 180] },
  ),
};
const straight_arm_pulldown: AnimDef = {
  view: 'side', implement: 'cable', anchor: [168, 6],
  props: [{ t: 'rect', x: 170, y: 0, w: 10, h: 186, r: 2 }],
  frames: pair(stand({ torso: 22, hip: [92, 102], arm: [65, 60], leg: [172, 182] }), stand({ torso: 22, hip: [92, 102], arm: [175, 172], leg: [172, 182] })),
};
const barbell_row: AnimDef = {
  view: 'side', implement: 'barbell',
  frames: pair({ hip: [88, 110], torso: 70, arm: [182, 180], leg: [160, 192] }, { hip: [88, 110], torso: 70, arm: [255, 175], leg: [160, 192] }),
};
const t_bar_row = barbell_row;
const db_row: AnimDef = {
  view: 'side', implement: 'dumbbell',
  props: flatBench(100, 160, 128),
  frames: pair(
    { hip: [86, 104], torso: 84, arm: [180, 180], arm2: [178, 178], leg: [190, 180], leg2: [150, 100] },
    { hip: [86, 104], torso: 84, arm: [262, 178], arm2: [178, 178], leg: [190, 180], leg2: [150, 100] },
  ),
};
const cable_row: AnimDef = {
  view: 'side', implement: 'cable', anchor: [186, 140],
  props: [{ t: 'rect', x: 30, y: 158, w: 110, h: 7, r: 3 }, post(50, 165), post(124, 165), slab([150, 148], [156, 180], 6, 'light'), { t: 'rect', x: 184, y: 20, w: 10, h: 166, r: 2 }],
  frames: pair(
    { hip: [74, 148], torso: 20, arm: [92, 92], leg: [88, 102] },
    { hip: [74, 148], torso: -2, arm: [220, 92], leg: [88, 102] },
  ),
};
const inverted_row: AnimDef = {
  view: 'side', implement: 'none',
  props: [{ t: 'line', x1: 30, y1: 102, x2: 80, y2: 102, w: 5 }, post(34, 102), post(76, 102)],
  frames: pair(
    { hip: [105, 167], torso: 279, arm: [3, 3], leg: [99, 99] },
    { hip: [104, 147], torso: 292, arm: [60, 292], leg: [112, 112] },
  ),
};
const face_pull: AnimDef = {
  view: 'side', implement: 'cable', anchor: [186, 48],
  props: [{ t: 'rect', x: 184, y: 0, w: 10, h: 186, r: 2 }],
  frames: pair(stand({ arm: [80, 80] }), stand({ arm: [265, 30] })),
};
const upright_row: AnimDef = {
  view: 'side', implement: 'barbell',
  frames: pair(stand({ arm: [176, 178] }), stand({ arm: [250, 20] })),
};
const shrug: AnimDef = {
  view: 'front', implement: 'barbell',
  frames: pair(stand({ arm: [176, 178] }), stand({ hip: [100, 101], arm: [176, 178], neck: 0, torso: 0 })),
};
const shrug_db = withImpl(shrug, 'dumbbell');
const farmers_walk: AnimDef = {
  view: 'side', implement: 'dumbbell',
  frames: pair(
    { hip: [96, 103], torso: 0, arm: [178, 178], leg: [160, 190], leg2: [200, 220] },
    { hip: [104, 103], torso: 0, arm: [182, 182], leg: [200, 220], leg2: [160, 190] },
  ),
};

/* ---------- shoulders ---------- */
const ohp: AnimDef = {
  view: 'side', implement: 'barbell',
  frames: pair(stand({ arm: [155, 0] }), stand({ arm: [4, 2] })),
};
const arnold_press = seated_db_press;
const lateral_raise: AnimDef = {
  view: 'front', implement: 'dumbbell',
  frames: pair(stand({ arm: [168, 172] }), stand({ arm: [92, 95] })),
};
const cable_lateral_raise: AnimDef = { ...lateral_raise, implement: 'handle' };
const front_raise: AnimDef = {
  view: 'side', implement: 'dumbbell',
  frames: pair(stand({ arm: [178, 180] }), stand({ arm: [90, 88] })),
};
const reverse_fly: AnimDef = {
  view: 'front', implement: 'dumbbell',
  frames: pair({ hip: [100, 108], torso: 0, arm: [175, 178], leg: [172, 186] }, { hip: [100, 108], torso: 0, arm: [100, 105], leg: [172, 186] }),
};

/* ---------- chest (other) ---------- */
const chest_fly: AnimDef = {
  view: 'side', implement: 'dumbbell', props: benchProps,
  frames: pair(
    { hip: lyingHip, torso: -90, arm: [160, 150], leg: lyingLegs },
    { hip: lyingHip, torso: -90, arm: [6, 2], leg: lyingLegs },
  ),
};
const cable_crossover: AnimDef = {
  view: 'front', implement: 'cable', anchor: [186, 10],
  props: [{ t: 'rect', x: 186, y: 0, w: 10, h: 186, r: 2 }, { t: 'rect', x: 4, y: 0, w: 10, h: 186, r: 2 }],
  frames: pair(stand({ arm: [65, 80] }), stand({ arm: [200, 230] })),
};
const pec_deck: AnimDef = {
  view: 'front',
  props: [{ t: 'rect', x: 72, y: 128, w: 56, h: 8, r: 3 }, post(100, 136, 8), { t: 'rect', x: 84, y: 40, w: 32, h: 90, r: 4 }],
  frames: pair(
    { hip: [100, 118], torso: 0, arm: [95, 5], leg: [178, 182] },
    { hip: [100, 118], torso: 0, arm: [210, 340], leg: [178, 182] },
  ),
};
const push_up: AnimDef = {
  view: 'side',
  // hands and toes stay planted; the straight body pivots on the toes
  frames: pair(
    { hip: [105, 171], torso: 279, arm: [75, 180], leg: [99, 99] },
    { hip: [111, 150], torso: 294, arm: [161, 161], leg: [114, 114] },
  ),
};
const diamond_push_up = push_up;
const pike_push_up: AnimDef = {
  view: 'side',
  frames: pair(
    { hip: [110, 88], torso: 230, arm: [175, 210], leg: [140, 140] },
    { hip: [110, 88], torso: 215, arm: [200, 200], leg: [140, 140] },
  ),
};
const dips: AnimDef = {
  view: 'side',
  props: [{ t: 'line', x1: 70, y1: 92, x2: 130, y2: 92, w: 5 }, post(124, 92, 6)],
  frames: pair(
    { hip: [100, 118], torso: 16, arm: [220, 170], leg: [170, 220] },
    { hip: [100, 82], torso: 6, arm: [178, 178], leg: [172, 215] },
  ),
};
const bench_dips: AnimDef = {
  view: 'side',
  props: flatBench(40, 90, 112),
  frames: pair(
    { hip: [86, 150], torso: 0, arm: [235, 175], leg: [90, 175] },
    { hip: [86, 118], torso: 0, arm: [190, 182], leg: [110, 170] },
  ),
};

/* ---------- arms ---------- */
const curl: AnimDef = { view: 'side', implement: 'barbell', frames: pair(stand({ arm: [180, 176] }), stand({ arm: [172, 30] })) };
const curl_db = withImpl(curl, 'dumbbell');
const hammer_curl = curl_db;
const cable_curl: AnimDef = { ...curl, implement: 'cable', anchor: [150, 184], props: [{ t: 'rect', x: 146, y: 176, w: 14, h: 10, r: 2 }] };
const preacher_curl: AnimDef = {
  view: 'side', implement: 'barbell',
  props: [...seat([84, 140], 0, false), slab([104, 84], [132, 118], 9), post(124, 118, 5)],
  frames: pair({ hip: [84, 140], torso: 10, arm: [140, 130], leg: seatedLegs }, { hip: [84, 140], torso: 10, arm: [140, 20], leg: seatedLegs }),
};
const incline_curl: AnimDef = {
  view: 'side', implement: 'dumbbell',
  props: inclined(-35, incline_hip),
  frames: pair({ hip: incline_hip, torso: -35, arm: [195, 190], leg: [100, 178] }, { hip: incline_hip, torso: -35, arm: [195, 40], leg: [100, 178] }),
};
const concentration_curl: AnimDef = {
  view: 'side', implement: 'dumbbell',
  props: flatBench(60, 120, 146),
  frames: pair(
    { hip: [86, 134], torso: 40, arm: [175, 176], leg: [95, 180] },
    { hip: [86, 134], torso: 40, arm: [175, 330], leg: [95, 180] },
  ),
};
const pushdown: AnimDef = {
  view: 'side', implement: 'cable', anchor: [128, 4],
  props: [{ t: 'rect', x: 140, y: 0, w: 10, h: 186, r: 2 }],
  frames: pair(stand({ torso: 8, arm: [178, 60] }), stand({ torso: 8, arm: [178, 176] })),
};
const pushdown_rope = pushdown;
const overhead_ext_db: AnimDef = {
  view: 'side', implement: 'dumbbell',
  frames: pair(stand({ arm: [-8, -150] }), stand({ arm: [-8, -2] })),
};
const overhead_ext_cable: AnimDef = {
  view: 'side', implement: 'cable', anchor: [24, 120],
  props: [{ t: 'rect', x: 10, y: 0, w: 10, h: 186, r: 2 }],
  frames: pair(
    { hip: [104, 104], torso: 22, arm: [20, -140], leg: [170, 180], leg2: [200, 190] },
    { hip: [104, 104], torso: 22, arm: [30, 34], leg: [170, 180], leg2: [200, 190] },
  ),
};
const skullcrusher: AnimDef = {
  view: 'side', implement: 'barbell', props: benchProps,
  frames: pair({ hip: lyingHip, torso: -90, arm: [-14, -150], leg: lyingLegs }, { hip: lyingHip, torso: -90, arm: [-14, -10], leg: lyingLegs }),
};
const wrist_curl: AnimDef = {
  view: 'side', implement: 'barbell',
  props: flatBench(50, 110, 146),
  frames: pair({ hip: [80, 134], torso: 30, arm: [150, 100], leg: [92, 180] }, { hip: [80, 134], torso: 30, arm: [150, 82], leg: [92, 180] }),
};

/* ---------- calves ---------- */
const calf_raise: AnimDef = {
  view: 'side',
  props: [{ t: 'rect', x: 92, y: 180, w: 30, h: 6, r: 1 }],
  frames: pair(stand({ hip: [100, 98] }), stand({ hip: [100, 88] })),
};
const seated_calf_raise: AnimDef = {
  view: 'side',
  props: [...seat(seatedHip, 0, false), { t: 'rect', x: 92, y: 122, w: 46, h: 7, r: 3, tone: 'light' }],
  frames: pair({ hip: seatedHip, torso: 0, arm: [150, 100], leg: [90, 180] }, { hip: [86, 134], torso: 0, arm: [150, 100], leg: [90, 180] }),
};

/* ---------- core ---------- */
const crunch: AnimDef = {
  view: 'side',
  frames: pair(
    { hip: [110, 174], torso: 270, arm: [300, 120], leg: [50, 150] },
    { hip: [110, 174], torso: 296, arm: [320, 140], leg: [50, 150] },
  ),
};
const cable_crunch: AnimDef = {
  view: 'side', implement: 'cable', anchor: [110, 0],
  props: [{ t: 'rect', x: 150, y: 0, w: 10, h: 186, r: 2 }],
  frames: pair(
    { hip: [80, 138], torso: 20, arm: [30, 170], leg: [178, 90] },
    { hip: [80, 138], torso: 95, arm: [110, 250], leg: [178, 90] },
  ),
};
const hanging_leg_raise: AnimDef = {
  view: 'side',
  props: [{ t: 'line', x1: 60, y1: -10, x2: 140, y2: -10, w: 5 }],
  frames: pair({ hip: [100, 108], torso: 0, arm: [0, 0], leg: [182, 182] }, { hip: [100, 108], torso: -6, arm: [0, 0], leg: [92, 100] }),
};
const plank: AnimDef = {
  view: 'side',
  frames: pair(
    { hip: [100, 158], torso: 263, arm: [180, 90], leg: [96, 96] },
    { hip: [100, 157], torso: 263, arm: [180, 90], leg: [96, 96] },
  ),
};
const side_plank: AnimDef = {
  view: 'front',
  frames: pair(
    { hip: [100, 150], torso: 290, arm: [180, 270], arm2: [0, 0], leg: [110, 110], leg2: [110, 110] },
    { hip: [100, 146], torso: 288, arm: [180, 270], arm2: [0, 0], leg: [110, 110], leg2: [110, 110] },
  ),
};
const russian_twist: AnimDef = {
  view: 'side',
  // seated V, leaning back; the hands sweep from one hip to the other
  frames: pair(
    { hip: [96, 170], torso: 330, neck: 345, arm: [165, 95], arm2: [170, 100], leg: [55, 125] },
    { hip: [96, 170], torso: 334, neck: 350, arm: [105, 35], arm2: [110, 40], leg: [55, 125] },
  ),
};
const ab_wheel: AnimDef = {
  view: 'side',
  front: [],
  frames: pair(
    { hip: [96, 140], torso: 30, arm: [150, 150], leg: [178, 90] },
    { hip: [112, 156], torso: 80, arm: [96, 96], leg: [150, 90] },
  ),
};
const mountain_climber: AnimDef = {
  view: 'side',
  frames: pair(
    { hip: [100, 146], torso: 262, arm: [178, 178], leg: [100, 98], leg2: [260, 150] },
    { hip: [100, 146], torso: 262, arm: [178, 178], leg: [260, 150], leg2: [100, 98] },
  ),
  speed: 0.45,
};

/* ---------- full body & cardio ---------- */
const clean_press: AnimDef = {
  view: 'side', implement: 'barbell',
  frames: pair({ hip: [82, 130], torso: 55, arm: [180, 180], leg: [120, 194] }, stand({ arm: [4, 2] })),
  speed: 1.3,
};
const burpee: AnimDef = {
  view: 'side',
  frames: pair({ hip: [100, 146], torso: 262, arm: [178, 178], leg: [100, 98] }, stand({ hip: [100, 92], arm: [0, 0], leg: [182, 182] })),
  speed: 0.8,
};
const run: AnimDef = {
  view: 'side',
  frames: pair(
    { hip: [100, 104], torso: 8, arm: [210, 120], arm2: [140, 60], leg: [150, 190], leg2: [210, 280] },
    { hip: [100, 104], torso: 8, arm: [140, 60], arm2: [210, 120], leg: [210, 280], leg2: [150, 190] },
  ),
  speed: 0.4,
};
const treadmill: AnimDef = { ...run, props: [{ t: 'rect', x: 30, y: 184, w: 150, h: 6, r: 2 }, { t: 'line', x1: 170, y1: 184, x2: 160, y2: 70, w: 4 }, { t: 'rect', x: 140, y: 64, w: 34, h: 8, r: 3 }] };
const cycling: AnimDef = {
  view: 'side',
  props: [
    { t: 'rect', x: 66, y: 98, w: 30, h: 6, r: 3 }, { t: 'line', x1: 82, y1: 104, x2: 100, y2: 160, w: 5 },
    { t: 'line', x1: 100, y1: 160, x2: 150, y2: 70, w: 5 }, { t: 'rect', x: 138, y: 64, w: 26, h: 6, r: 3 },
    { t: 'circle', cx: 105, cy: 158, r: 12, tone: 'light' }, { t: 'rect', x: 60, y: 180, w: 110, h: 6, r: 2 },
  ],
  frames: pair(
    { hip: [82, 92], torso: 40, arm: [100, 120], leg: [120, 170], leg2: [150, 230] },
    { hip: [82, 92], torso: 40, arm: [100, 120], leg: [150, 230], leg2: [120, 170] },
  ),
  speed: 0.5,
};
const rowing_machine: AnimDef = {
  view: 'side', implement: 'handle',
  props: [{ t: 'rect', x: 20, y: 172, w: 170, h: 6, r: 2 }, { t: 'rect', x: 150, y: 150, w: 26, h: 30, r: 3 }, { t: 'line', x1: 150, y1: 165, x2: 170, y2: 150, w: 4, tone: 'light' }],
  frames: pair(
    { hip: [100, 156], torso: 40, arm: [110, 100], leg: [40, 150] },
    { hip: [56, 156], torso: -18, arm: [200, 90], leg: [84, 98] },
  ),
  speed: 0.8,
};
const stair_climber: AnimDef = {
  view: 'side',
  props: [{ t: 'rect', x: 120, y: 30, w: 8, h: 156, r: 2 }, { t: 'line', x1: 124, y1: 74, x2: 108, y2: 74, w: 4 }],
  frames: pair(
    { hip: [96, 96], torso: 10, arm: [120, 80], leg: [140, 195], leg2: [180, 180] },
    { hip: [96, 96], torso: 10, arm: [120, 80], leg: [180, 180], leg2: [140, 195] },
  ),
  speed: 0.6,
};
const jump_rope: AnimDef = {
  view: 'front',
  front: [],
  frames: pair(stand({ arm: [160, 130] }), stand({ hip: [100, 92], arm: [160, 130] })),
  speed: 0.3,
};

export const fallbackAnim: AnimDef = { view: 'side', frames: pair(stand(), stand()) };

export const anims: Record<string, AnimDef> = {
  bench_press, bench_press_db, floor_press_db, incline_press, incline_press_db, decline_press,
  machine_chest_press, machine_shoulder_press, seated_db_press, arnold_press, machine_row,
  leg_extension, seated_leg_curl, hip_abduction, hip_adduction, leg_press, hack_squat,
  squat, front_squat, goblet_squat, bw_squat, lunge, walking_lunge, reverse_lunge, bulgarian, step_up,
  deadlift, sumo_deadlift, rdl, rdl_db, kb_swing, back_extension, superman, hip_thrust, glute_bridge, single_leg_bridge, cable_kickback,
  pull_up, chin_up, lat_pulldown, straight_arm_pulldown, barbell_row, t_bar_row, db_row, cable_row, inverted_row, face_pull, upright_row,
  shrug, shrug_db, farmers_walk, ohp, lateral_raise, cable_lateral_raise, front_raise, reverse_fly,
  chest_fly, cable_crossover, pec_deck, push_up, diamond_push_up, pike_push_up, dips, bench_dips,
  curl, curl_db, hammer_curl, cable_curl, preacher_curl, incline_curl, concentration_curl,
  pushdown, pushdown_rope, overhead_ext_db, overhead_ext_cable, skullcrusher, wrist_curl,
  calf_raise, seated_calf_raise, crunch, cable_crunch, hanging_leg_raise, plank, side_plank, russian_twist, ab_wheel, mountain_climber,
  clean_press, burpee, run, treadmill, cycling, rowing_machine, stair_climber, jump_rope,
};

/** Built-in exercise slug → animation. Custom exercises fall back to a neutral pose. */
export const ANIM_BY_SLUG: Record<string, string> = {
  'bench-press-barbell': 'bench_press', 'incline-bench-press-barbell': 'incline_press', 'decline-bench-press-barbell': 'decline_press',
  'bench-press-dumbbell': 'bench_press_db', 'incline-bench-press-dumbbell': 'incline_press_db', 'chest-fly-dumbbell': 'chest_fly', 'standing-underhand-fly-dumbbell': 'front_raise',
  'cable-crossover': 'cable_crossover', 'low-cable-fly': 'cable_crossover', 'chest-press-machine': 'machine_chest_press', 'incline-chest-press-machine': 'machine_chest_press', 'pec-deck': 'pec_deck', 'push-up': 'push_up',
  'dips-chest': 'dips', 'bench-press-smith': 'bench_press', 'deadlift-barbell': 'deadlift', 'pull-up': 'pull_up', 'chin-up': 'chin_up',
  'lat-pulldown': 'lat_pulldown', 'lat-pulldown-close': 'lat_pulldown', 'lat-pulldown-single-arm': 'lat_pulldown', 'bent-over-row-barbell': 'barbell_row', 'row-dumbbell': 'db_row',
  'seated-cable-row': 'cable_row', 'cable-row-single-arm': 'cable_row', 't-bar-row': 't_bar_row', 'machine-row': 'machine_row', 'straight-arm-pulldown': 'straight_arm_pulldown',
  'back-extension': 'back_extension', 'shrug-barbell': 'shrug', 'shrug-dumbbell': 'shrug_db', 'overhead-press-barbell': 'ohp',
  'shoulder-press-dumbbell': 'seated_db_press', 'arnold-press': 'arnold_press', 'lateral-raise-dumbbell': 'lateral_raise',
  'lateral-raise-cable': 'cable_lateral_raise', 'lu-raise-dumbbell': 'lateral_raise', 'front-raise-dumbbell': 'front_raise', 'reverse-fly-dumbbell': 'reverse_fly', 'reverse-fly-cable': 'reverse_fly',
  'face-pull': 'face_pull', 'shoulder-press-machine': 'machine_shoulder_press', 'upright-row': 'upright_row',
  'bicep-curl-barbell': 'curl', 'bicep-curl-dumbbell': 'curl_db', 'hammer-curl': 'hammer_curl', 'preacher-curl': 'preacher_curl', 'preacher-curl-dumbbell': 'preacher_curl',
  'incline-curl-dumbbell': 'incline_curl', 'cable-curl': 'cable_curl', 'behind-back-curl-cable': 'cable_curl', 'concentration-curl': 'concentration_curl',
  'triceps-pushdown': 'pushdown', 'triceps-pushdown-rope': 'pushdown_rope', skullcrusher: 'skullcrusher',
  'overhead-triceps-extension': 'overhead_ext_db', 'overhead-triceps-cable': 'overhead_ext_cable', 'close-grip-bench-press': 'bench_press',
  'dips-triceps': 'dips', 'bench-dips': 'bench_dips', 'wrist-curl': 'wrist_curl', 'farmers-walk': 'farmers_walk',
  'squat-barbell': 'squat', 'front-squat': 'front_squat', 'goblet-squat': 'goblet_squat', 'leg-press': 'leg_press', 'hack-squat': 'hack_squat',
  'leg-extension': 'leg_extension', 'bulgarian-split-squat': 'bulgarian', 'lunge-dumbbell': 'lunge', 'walking-lunge': 'walking_lunge',
  'romanian-deadlift': 'rdl', 'romanian-deadlift-dumbbell': 'rdl_db', 'lying-leg-curl': 'lying_leg_curl', 'seated-leg-curl': 'seated_leg_curl',
  'hip-thrust': 'hip_thrust', 'hip-thrust-machine': 'hip_thrust', 'glute-bridge': 'glute_bridge', 'sumo-deadlift': 'sumo_deadlift', 'cable-kickback': 'cable_kickback',
  'hip-abduction': 'hip_abduction', 'hip-adduction': 'hip_adduction', 'standing-calf-raise': 'calf_raise', 'seated-calf-raise': 'seated_calf_raise',
  crunch: 'crunch', 'cable-crunch': 'cable_crunch', 'v-up': 'crunch', 'hanging-leg-raise': 'hanging_leg_raise', 'knee-raise-parallel-bars': 'hanging_leg_raise', plank: 'plank', 'russian-twist': 'russian_twist',
  'ab-wheel': 'ab_wheel', 'kettlebell-swing': 'kb_swing', 'clean-and-press': 'clean_press', burpee: 'burpee',
  'bodyweight-squat': 'bw_squat', 'reverse-lunge-bodyweight': 'reverse_lunge', 'step-up-dumbbell': 'step_up', 'single-leg-glute-bridge': 'single_leg_bridge',
  superman: 'superman', 'pike-push-up': 'pike_push_up', 'diamond-push-up': 'diamond_push_up', 'inverted-row': 'inverted_row',
  'side-plank': 'side_plank', 'mountain-climber': 'mountain_climber', 'calf-raise-bodyweight': 'calf_raise', 'floor-press-dumbbell': 'floor_press_db',
  running: 'run', treadmill: 'treadmill', cycling: 'cycling', 'rowing-machine': 'rowing_machine', 'stair-climber': 'stair_climber', 'jump-rope': 'jump_rope',
};

const lying_leg_curl: AnimDef = {
  view: 'side',
  props: [{ t: 'rect', x: 30, y: 150, w: 120, h: 8, r: 3 }, post(50, 158), post(130, 158)],
  frames: pair(
    { hip: [110, 138], torso: 270, neck: 280, arm: [200, 100], leg: [90, 90] },
    { hip: [110, 138], torso: 270, neck: 280, arm: [200, 100], leg: [90, -20] },
  ),
};
anims.lying_leg_curl = lying_leg_curl;

/** custom exercises have no slug: draw a typical movement for their main muscle */
const BY_MUSCLE: Record<string, [string, string?]> = {
  chest: ['bench_press', 'bench_press_db'], back: ['barbell_row', 'db_row'], lats: ['lat_pulldown'], traps: ['shrug', 'shrug_db'],
  shoulders: ['ohp', 'seated_db_press'], biceps: ['curl', 'curl_db'], triceps: ['pushdown', 'overhead_ext_db'], forearms: ['wrist_curl'],
  abs: ['crunch'], lower_back: ['back_extension'], quads: ['squat', 'goblet_squat'], hamstrings: ['rdl', 'rdl_db'], glutes: ['hip_thrust', 'glute_bridge'],
  calves: ['calf_raise'], adductors: ['hip_adduction'], abductors: ['hip_abduction'], cardio: ['run'], full_body: ['burpee'],
};

export function animFor(look: { slug?: string | null; muscleGroup: string; equipment?: string }): string {
  if (look.slug && ANIM_BY_SLUG[look.slug]) return ANIM_BY_SLUG[look.slug];
  const [barbell, dumbbell] = BY_MUSCLE[look.muscleGroup] ?? ['stand'];
  const pick = look.equipment === 'dumbbell' || look.equipment === 'bodyweight' || look.equipment === 'none' ? dumbbell ?? barbell : barbell;
  return anims[pick] ? pick : 'stand';
}
