import { useEffect, useMemo, useState } from 'react';
import { mix, phase, solve, type AnimDef, type Limb, type Shape, type Skeleton, type Vec } from './engine';
import { anims, fallbackAnim } from './anims';
import { t } from '../i18n';

type Level = 'primary' | 'secondary' | null;
type Segment = 'torso' | 'shoulder' | 'upper' | 'fore' | 'hipJoint' | 'thigh' | 'shin';

const SEGMENTS_BY_MUSCLE: Record<string, Segment[]> = {
  chest: ['torso'], back: ['torso'], lats: ['torso'], lower_back: ['torso'], abs: ['torso'], traps: ['torso', 'shoulder'],
  shoulders: ['shoulder'], biceps: ['upper'], triceps: ['upper'], forearms: ['fore'],
  glutes: ['hipJoint'], abductors: ['hipJoint'], quads: ['thigh'], hamstrings: ['thigh'], adductors: ['thigh'], calves: ['shin'],
};
const ALL: Segment[] = ['torso', 'shoulder', 'upper', 'fore', 'hipJoint', 'thigh', 'shin'];

function levels(primary: string | undefined, secondary: string[]): Record<Segment, Level> {
  const out = Object.fromEntries(ALL.map((s) => [s, null])) as Record<Segment, Level>;
  const apply = (m: string, lvl: Exclude<Level, null>) => {
    const segs = m === 'full_body' || m === 'cardio' ? ALL : SEGMENTS_BY_MUSCLE[m] ?? [];
    const effective = m === 'full_body' || m === 'cardio' ? 'secondary' : lvl;
    for (const s of segs) if (out[s] !== 'primary') out[s] = effective;
  };
  secondary.forEach((m) => apply(m, 'secondary'));
  if (primary) apply(primary, 'primary');
  return out;
}

/**
 * Brightness encodes effort (TANQ palette): body darkest, secondary muscle a muted caramel, primary the
 * brightest amber. "near" = lit side (3D-render light targets), "far" = limbs behind the body (shadow targets).
 * Primary/secondary are the report's 3D light/shadow values. The body deliberately departs from the report
 * (#67696c / #3b3d40 -> #6b6e73 / #4c4f54): the report's shadow grey is nearly invisible on --surface-2 (#1f2125).
 * The ordering body < secondary < primary holds within each side; far primary (#c95b0a) is darker than
 * near secondary (#b88661), so across sides depth wins over effort.
 */
const COLORS = {
  near: { base: '#6b6e73', primary: '#ffa64d', secondary: '#b88661' },
  far: { base: '#4c4f54', primary: '#c95b0a', secondary: '#815940' },
};
/**
 * Equipment: neutral greys no brighter than the near body, so the body and the coloured muscles stay the
 * brightest shapes; `edge` (the render background tone) outlines plates where they overlap the body.
 */
const PROP = { dark: '#3a3e45', light: '#55585e', bar: '#686d74', edge: '#2a2d32' };

function Capsule({ a, b, w, color }: { a: Vec; b: Vec; w: number; color: string }) {
  return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={w} strokeLinecap="round" />;
}

function ShapeEl({ s }: { s: Shape }) {
  const fill = PROP[s.tone ?? 'dark'];
  switch (s.t) {
    case 'rect':
      return <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r ?? 2} fill={fill} />;
    case 'line':
      return <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={fill} strokeWidth={s.w ?? 4} strokeLinecap="round" />;
    case 'poly':
      return <polygon points={s.pts.map((p) => p.join(',')).join(' ')} fill={fill} />;
    case 'circle':
      return <circle cx={s.cx} cy={s.cy} r={s.r} fill={fill} />;
  }
}

function Implement({ def, sk }: { def: AnimDef; sk: Skeleton }) {
  const hands = [sk.arms[0].end, sk.arms[1].end];
  switch (def.implement) {
    case 'barbell':
      if (def.view === 'front') {
        const [r, l] = hands;
        const cx = (r[0] + l[0]) / 2;
        const cy = (r[1] + l[1]) / 2;
        return (
          <g>
            <line x1={cx - 66} y1={cy} x2={cx + 66} y2={cy} stroke={PROP.bar} strokeWidth={3} strokeLinecap="round" />
            {[-58, 58].map((dx) => <rect key={dx} x={cx + dx - 4} y={cy - 15} width={8} height={30} rx={2} fill={PROP.light} />)}
          </g>
        );
      }
      return (
        <g>
          <circle cx={hands[0][0]} cy={hands[0][1]} r={17} fill={PROP.light} stroke={PROP.edge} strokeWidth={2} />
          <circle cx={hands[0][0]} cy={hands[0][1]} r={3} fill={PROP.bar} />
        </g>
      );
    case 'dumbbell':
      if (def.view === 'front') {
        return (
          <g>
            {hands.map((h, i) => (
              <g key={i}>
                <line x1={h[0] - 9} y1={h[1]} x2={h[0] + 9} y2={h[1]} stroke={PROP.bar} strokeWidth={3} />
                <rect x={h[0] - 12} y={h[1] - 6} width={5} height={12} rx={1.5} fill={PROP.light} />
                <rect x={h[0] + 7} y={h[1] - 6} width={5} height={12} rx={1.5} fill={PROP.light} />
              </g>
            ))}
          </g>
        );
      }
      return <circle cx={hands[0][0]} cy={hands[0][1]} r={8} fill={PROP.light} stroke={PROP.edge} strokeWidth={1.5} />;
    case 'kettlebell': {
      const c: Vec = def.view === 'front' ? [(hands[0][0] + hands[1][0]) / 2, (hands[0][1] + hands[1][1]) / 2] : hands[0];
      return (
        <g>
          <circle cx={c[0]} cy={c[1] + 11} r={10} fill={PROP.light} />
          <path d={`M${c[0] - 5},${c[1] + 3} Q${c[0]},${c[1] - 6} ${c[0] + 5},${c[1] + 3}`} stroke={PROP.light} strokeWidth={3} fill="none" />
        </g>
      );
    }
    case 'cable': {
      const a = def.anchor ?? [180, 20];
      const hs = def.view === 'front' ? hands : [hands[0]];
      return (
        <g>
          {hs.map((h, i) => {
            const anchor: Vec = def.view === 'front' && i === 1 ? [2 * (sk.hip[0]) - a[0], a[1]] : a;
            return (
              <g key={i}>
                <line x1={anchor[0]} y1={anchor[1]} x2={h[0]} y2={h[1]} stroke={PROP.bar} strokeWidth={1.2} />
                <circle cx={anchor[0]} cy={anchor[1]} r={4} fill={PROP.light} />
                <rect x={h[0] - 5} y={h[1] - 2.5} width={10} height={5} rx={2} fill={PROP.light} />
              </g>
            );
          })}
        </g>
      );
    }
    case 'handle':
      return <rect x={hands[0][0] - 6} y={hands[0][1] - 3} width={12} height={6} rx={2} fill={PROP.light} />;
    default:
      return null;
  }
}

function ArmEl({ arm, tone, lv }: { arm: Limb; tone: 'near' | 'far'; lv: Record<Segment, Level> }) {
  const c = COLORS[tone];
  return (
    <g>
      <Capsule a={arm.root} b={arm.mid} w={11} color={c[lv.upper ?? 'base']} />
      <Capsule a={arm.mid} b={arm.end} w={9} color={c[lv.fore ?? 'base']} />
      <circle cx={arm.end[0]} cy={arm.end[1]} r={4.5} fill={c.base} />
    </g>
  );
}

function LegEl({ leg, tone, lv }: { leg: Limb & { foot: Vec }; tone: 'near' | 'far'; lv: Record<Segment, Level> }) {
  const c = COLORS[tone];
  return (
    <g>
      <Capsule a={leg.root} b={leg.mid} w={15} color={c[lv.thigh ?? 'base']} />
      <Capsule a={leg.mid} b={leg.end} w={11} color={c[lv.shin ?? 'base']} />
      <Capsule a={leg.end} b={leg.foot} w={7} color={c.base} />
    </g>
  );
}

function Body({ sk, lv }: { sk: Skeleton; lv: Record<Segment, Level> }) {
  const n = COLORS.near;
  const f = COLORS.far;
  const torsoColor = n[lv.torso ?? 'base'];
  const neckBase: Vec = sk.shoulder;
  if (sk.view === 'side') {
    // glute "joint" sits slightly behind the hip line
    const back = sk.torsoAngle - 90;
    const g: Vec = [sk.hip[0] + Math.sin((back * Math.PI) / 180) * 4, sk.hip[1] - Math.cos((back * Math.PI) / 180) * 4];
    return (
      <g>
        <LegEl leg={sk.legs[1]} tone="far" lv={lv} />
        <ArmEl arm={sk.arms[1]} tone="far" lv={lv} />
        <circle cx={sk.arms[1].root[0]} cy={sk.arms[1].root[1]} r={7} fill={f[lv.shoulder ?? 'base']} />
        <Capsule a={neckBase} b={sk.head} w={8} color={n.base} />
        <circle cx={sk.head[0]} cy={sk.head[1]} r={10} fill={n.base} />
        <Capsule a={sk.hip} b={sk.shoulder} w={25} color={torsoColor} />
        <circle cx={g[0]} cy={g[1]} r={11} fill={n[lv.hipJoint ?? 'base']} />
        <LegEl leg={sk.legs[0]} tone="near" lv={lv} />
        <circle cx={sk.shoulder[0]} cy={sk.shoulder[1]} r={8} fill={n[lv.shoulder ?? 'base']} />
        <ArmEl arm={sk.arms[0]} tone="near" lv={lv} />
      </g>
    );
  }
  // front view
  const [aR, aL] = sk.arms;
  const [lR, lL] = sk.legs;
  const hipR = lR.root;
  const hipL = lL.root;
  const torso = `M${aR.root[0]},${aR.root[1] - 2} L${hipR[0] + 3},${hipR[1]} L${hipL[0] - 3},${hipL[1]} L${aL.root[0]},${aL.root[1] - 2} Z`;
  return (
    <g>
      <LegEl leg={lR} tone="near" lv={lv} />
      <LegEl leg={lL} tone="near" lv={lv} />
      <circle cx={hipR[0]} cy={hipR[1]} r={9} fill={n[lv.hipJoint ?? 'base']} />
      <circle cx={hipL[0]} cy={hipL[1]} r={9} fill={n[lv.hipJoint ?? 'base']} />
      <Capsule a={neckBase} b={sk.head} w={8} color={n.base} />
      <circle cx={sk.head[0]} cy={sk.head[1]} r={10} fill={n.base} />
      <path d={torso} fill={torsoColor} stroke={torsoColor} strokeWidth={8} strokeLinejoin="round" />
      <ArmEl arm={aR} tone="near" lv={lv} />
      <ArmEl arm={aL} tone="near" lv={lv} />
      <circle cx={aR.root[0]} cy={aR.root[1]} r={7.5} fill={n[lv.shoulder ?? 'base']} />
      <circle cx={aL.root[0]} cy={aL.root[1]} r={7.5} fill={n[lv.shoulder ?? 'base']} />
    </g>
  );
}

function usePhase(def: AnimDef, animate: boolean) {
  const [t, setT] = useState(1);
  useEffect(() => {
    if (!animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setT(1);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setT(phase((now - start) / 1000, def.speed ?? 1.1));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [def, animate]);
  return t;
}

/** lowest drawn point of a pose (feet, hands, knees, head, hips incl. their stroke radius) */
function lowest(sk: Skeleton): number {
  const ys = [
    sk.head[1] + 10,
    sk.hip[1] + 12,
    ...sk.arms.flatMap((a) => [a.mid[1] + 5.5, a.end[1] + 4.5]),
    ...sk.legs.flatMap((l) => [l.mid[1] + 7.5, l.end[1] + 5.5, l.foot[1] + 3.5]),
  ];
  return Math.max(...ys);
}

/**
 * Exercises without equipment props are posed freely; snap them so the lowest point of the
 * motion touches the floor (keeps floor work from sinking into it or floating above it).
 */
function groundShift(def: AnimDef): number {
  if (def.props?.length || def.front?.length) return 0;
  const low = Math.max(...def.frames.map((f) => lowest(solve(f, def.view))));
  return GROUND - low;
}

const GROUND = 186;
const FIGURE_LABEL = t('Ilustracja ćwiczenia');
const shiftCache = new WeakMap<AnimDef, number>();

export function ExerciseFigure({ anim, primary, secondary = [], animate = false, size, frame, className }: {
  anim?: string | null;
  primary?: string;
  secondary?: string[];
  animate?: boolean;
  size?: number;
  /** static frame 0..1 when not animating (default: end position) */
  frame?: number;
  className?: string;
}) {
  const def = (anim && anims[anim]) || fallbackAnim;
  const t = usePhase(def, animate);
  const lv = useMemo(() => levels(primary, secondary), [primary, secondary]);
  let dy = shiftCache.get(def);
  if (dy === undefined) shiftCache.set(def, (dy = groundShift(def)));
  const pose = mix(def.frames[0], def.frames[1], animate ? t : frame ?? 1);
  const sk = solve({ ...pose, hip: [pose.hip[0], pose.hip[1] + dy] }, def.view);
  return (
    <svg viewBox="-8 -18 216 216" width={size} height={size} className={className} role="img" aria-label={FIGURE_LABEL}>
      <line x1={8} y1={186} x2={192} y2={186} stroke="var(--border, #2e3136)" strokeWidth={2} />
      {def.props?.map((s, i) => <ShapeEl key={i} s={s} />)}
      <Body sk={sk} lv={lv} />
      <Implement def={def} sk={sk} />
      {def.front?.map((s, i) => <ShapeEl key={i} s={s} />)}
    </svg>
  );
}
