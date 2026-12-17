/**
 * A tiny 2D "mannequin" rig. Angles are absolute, in degrees: 0 = up, 90 = the way the figure faces
 * (screen right in side view), 180 = down, 270 = behind. Exercise animations are two poses; the
 * renderer interpolates between them.
 */
export type Vec = [number, number];

export interface Pose {
  hip: Vec;
  torso: number;
  /** neck/head direction; defaults to torso */
  neck?: number;
  /** [upper arm, forearm] — near side in side view, screen-right arm in front view */
  arm: [number, number];
  /** far / screen-left arm; side view defaults to `arm`, front view defaults to the mirror of `arm` */
  arm2?: [number, number];
  /** [thigh, shin] */
  leg: [number, number];
  leg2?: [number, number];
}

export type Implement = 'barbell' | 'dumbbell' | 'kettlebell' | 'cable' | 'handle' | 'none';

export type Shape =
  | { t: 'rect'; x: number; y: number; w: number; h: number; r?: number; tone?: 'dark' | 'light' }
  | { t: 'line'; x1: number; y1: number; x2: number; y2: number; w?: number; tone?: 'dark' | 'light' }
  | { t: 'poly'; pts: Vec[]; tone?: 'dark' | 'light' }
  | { t: 'circle'; cx: number; cy: number; r: number; tone?: 'dark' | 'light' };

export interface AnimDef {
  view: 'side' | 'front';
  frames: [Pose, Pose];
  implement?: Implement;
  /** cable anchor (for 'cable'), in world coordinates */
  anchor?: Vec;
  /** equipment drawn behind the figure (bench, rack, machine) */
  props?: Shape[];
  /** drawn in front of the figure */
  front?: Shape[];
  /** seconds for one A→B leg */
  speed?: number;
}

export const L = { torso: 54, neck: 7, head: 10, upper: 30, fore: 27, thigh: 42, shin: 40, foot: 13 };

const rad = (d: number) => (d * Math.PI) / 180;
export const dir = (a: number, len: number): Vec => [Math.sin(rad(a)) * len, -Math.cos(rad(a)) * len];
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];

export interface Limb {
  root: Vec;
  mid: Vec;
  end: Vec;
}

export interface Skeleton {
  view: 'side' | 'front';
  hip: Vec;
  shoulder: Vec;
  head: Vec;
  torsoAngle: number;
  /** [near, far] in side view; [right, left] in front view */
  arms: [Limb, Limb];
  legs: [Limb & { foot: Vec }, Limb & { foot: Vec }];
}

function limb(root: Vec, a1: number, l1: number, a2: number, l2: number): Limb {
  const mid = add(root, dir(a1, l1));
  return { root, mid, end: add(mid, dir(a2, l2)) };
}

export function solve(p: Pose, view: 'side' | 'front'): Skeleton {
  const shoulder = add(p.hip, dir(p.torso, L.torso));
  const head = add(shoulder, dir(p.neck ?? p.torso, L.neck + L.head));
  const mirror = (a: [number, number]): [number, number] => [-a[0], -a[1]];
  if (view === 'side') {
    const arm2 = p.arm2 ?? p.arm;
    const leg2 = p.leg2 ?? p.leg;
    const legWithFoot = (lg: [number, number]) => {
      const l = limb(p.hip, lg[0], L.thigh, lg[1], L.shin);
      return { ...l, foot: add(l.end, dir(lg[1] - 90, L.foot)) };
    };
    return {
      view, hip: p.hip, shoulder, head, torsoAngle: p.torso,
      arms: [limb(shoulder, p.arm[0], L.upper, p.arm[1], L.fore), limb(shoulder, arm2[0], L.upper, arm2[1], L.fore)],
      legs: [legWithFoot(p.leg), legWithFoot(leg2)],
    };
  }
  // front view: shoulders and hips are offset sideways (perpendicular to the torso)
  const side = (a: number, d: number): Vec => dir(a + 90, d);
  const arm2 = p.arm2 ?? mirror(p.arm);
  const leg2 = p.leg2 ?? mirror(p.leg);
  const sR = add(shoulder, side(p.torso, 18));
  const sL = add(shoulder, side(p.torso, -18));
  const hR = add(p.hip, side(p.torso, 10));
  const hL = add(p.hip, side(p.torso, -10));
  const legF = (root: Vec, lg: [number, number], outward: number) => {
    const l = limb(root, lg[0], L.thigh, lg[1], L.shin);
    return { ...l, foot: add(l.end, [outward * 7, 0] as Vec) };
  };
  return {
    view, hip: p.hip, shoulder, head, torsoAngle: p.torso,
    arms: [limb(sR, p.arm[0], L.upper, p.arm[1], L.fore), limb(sL, arm2[0], L.upper, arm2[1], L.fore)],
    legs: [legF(hR, p.leg, 1), legF(hL, leg2, -1)],
  };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp2 = (a: [number, number], b: [number, number], t: number): [number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

export function mix(a: Pose, b: Pose, t: number): Pose {
  return {
    hip: lerp2(a.hip, b.hip, t),
    torso: lerp(a.torso, b.torso, t),
    neck: a.neck !== undefined || b.neck !== undefined ? lerp(a.neck ?? a.torso, b.neck ?? b.torso, t) : undefined,
    arm: lerp2(a.arm, b.arm, t),
    arm2: a.arm2 || b.arm2 ? lerp2(a.arm2 ?? a.arm, b.arm2 ?? b.arm, t) : undefined,
    leg: lerp2(a.leg, b.leg, t),
    leg2: a.leg2 || b.leg2 ? lerp2(a.leg2 ?? a.leg, b.leg2 ?? b.leg, t) : undefined,
  };
}

/** Smooth back-and-forth 0→1→0 with short holds at both ends. */
export function phase(seconds: number, legS: number): number {
  const hold = 0.25;
  const cycle = 2 * (legS + hold);
  const t = seconds % cycle;
  const ease = (x: number) => (1 - Math.cos(Math.PI * x)) / 2;
  if (t < legS) return ease(t / legS);
  if (t < legS + hold) return 1;
  if (t < 2 * legS + hold) return 1 - ease((t - legS - hold) / legS);
  return 0;
}
