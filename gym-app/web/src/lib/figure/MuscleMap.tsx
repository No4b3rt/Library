/**
 * Stylized front/back body map. Each muscle group is a set of shapes drawn on the left half
 * (x < 50) and mirrored, so both sides stay symmetric.
 */
import { t } from '../i18n';

type Region =
  | { k: 'e'; cx: number; cy: number; rx: number; ry: number; rot?: number }
  | { k: 'p'; pts: string }
  | { k: 'r'; x: number; y: number; w: number; h: number };

const e = (cx: number, cy: number, rx: number, ry: number, rot = 0): Region => ({ k: 'e', cx, cy, rx, ry, rot });
const p = (pts: string): Region => ({ k: 'p', pts });
const r = (x: number, y: number, w: number, h: number): Region => ({ k: 'r', x, y, w, h });

const FRONT: Record<string, Region[]> = {
  traps: [p('45,29 37,35 46,35')],
  shoulders: [e(30.5, 42, 6.5, 8, 20)],
  chest: [p('48.5,37 36,38 33,47 37,55 48.5,56')],
  biceps: [e(27, 59, 4.6, 10.5, 12)],
  forearms: [p('22,71 30,72 27,95 19.5,94')],
  abs: [r(41, 58.5, 7.5, 10), r(41, 70, 7.5, 10), r(41.5, 81.5, 7, 10), p('39,58 34.5,60.5 35.5,82 39.5,90')],
  abductors: [p('34,91 39,93 37.5,104 32.5,101')],
  quads: [p('36.5,101 46.5,105 45,137 37.5,140 33.5,120')],
  adductors: [p('47.5,102 49.3,103 48.5,124 46.2,129')],
  calves: [p('36.5,150 44.5,150 43,178 38.5,178')],
};

const BACK: Record<string, Region[]> = {
  traps: [p('49.5,27 37.5,36 44,42 49.5,58')],
  shoulders: [e(30.5, 42, 6.5, 8, 20)],
  back: [p('37,40 43.5,44 44,57 36,51')],
  lats: [p('36,52 45,59 46,79 38.5,72 35,60')],
  lower_back: [r(42.5, 74, 7, 16)],
  triceps: [e(27, 58, 4.8, 11, 12)],
  forearms: [p('22,71 30,72 27,95 19.5,94')],
  glutes: [e(41.5, 100, 8.5, 9)],
  abductors: [p('33.5,93 38,92 36,104 32.5,103')],
  hamstrings: [p('34,111 48.5,111 46.5,140 37,140')],
  adductors: [p('48,111 49.4,112 49,128 47,130')],
  calves: [e(40.5, 158, 5.6, 12.5)],
};

/** neutral body parts drawn under the muscles */
const BASE: Region[] = [
  e(26.5, 59, 5.6, 12, 12), // upper arm
  e(21, 101, 3.8, 5.5), // hand
  e(41.5, 145, 4.5, 5), // knee
  p('36,150 45,150 43.5,180 38,180'), // shin
  e(41, 185, 5, 3), // foot
  p('33,47 48.5,44 48.5,96 34,94'), // torso fill
  p('33.5,98 48.5,100 47.5,140 36,141'), // thigh fill
];

const ALL_MUSCLES = [...new Set([...Object.keys(FRONT), ...Object.keys(BACK)])];
const CARDIO = ['quads', 'hamstrings', 'glutes', 'calves'];

/**
 * fill = body silhouette, base = inactive muscle. Brightness encodes effort: body < idle < secondary < primary.
 * Kept in sync with --muscle-* tokens in styles.css (hex here so the SVG also works outside the app's CSS).
 */
export const MAP_COLORS = { base: '#55585e', fill: '#3b3d41', primary: '#f98924', secondary: '#9a633b' };

function Shape({ s, fill }: { s: Region; fill: string }) {
  if (s.k === 'e') return <ellipse cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} transform={s.rot ? `rotate(${s.rot} ${s.cx} ${s.cy})` : undefined} fill={fill} />;
  if (s.k === 'r') return <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={2} fill={fill} />;
  return <polygon points={s.pts} fill={fill} strokeLinejoin="round" stroke={fill} strokeWidth={0.8} />;
}

function Half({ map, color }: { map: Record<string, Region[]>; color: (m: string) => string }) {
  return (
    <>
      {BASE.map((s, i) => <Shape key={`b${i}`} s={s} fill={MAP_COLORS.fill} />)}
      {Object.entries(map).map(([m, shapes]) => shapes.map((s, i) => <Shape key={`${m}${i}`} s={s} fill={color(m)} />))}
    </>
  );
}

function Body({ map, color, x }: { map: Record<string, Region[]>; color: (m: string) => string; x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <circle cx={50} cy={15} r={9.5} fill={MAP_COLORS.fill} />
      <rect x={45.5} y={23} width={9} height={8} fill={MAP_COLORS.fill} />
      <Half map={map} color={color} />
      <g transform="translate(100 0) scale(-1 1)">
        <Half map={map} color={color} />
      </g>
    </g>
  );
}

export function muscleLevels(primary: string | string[] | undefined, secondary: string[]): Map<string, 'primary' | 'secondary'> {
  const out = new Map<string, 'primary' | 'secondary'>();
  const expand = (m: string) => (m === 'full_body' ? ALL_MUSCLES : m === 'cardio' ? CARDIO : [m]);
  for (const m of secondary.flatMap(expand)) out.set(m, 'secondary');
  for (const pm of [primary ?? []].flat()) for (const m of expand(pm)) out.set(m, pm === 'full_body' || pm === 'cardio' ? 'secondary' : 'primary');
  return out;
}

export function MuscleMap({ primary, secondary = [], size = 180, labels = true }: { primary?: string | string[]; secondary?: string[]; size?: number; labels?: boolean }) {
  const lv = muscleLevels(primary, secondary);
  const color = (m: string) => {
    const l = lv.get(m);
    return l ? MAP_COLORS[l] : MAP_COLORS.base;
  };
  return (
    <svg viewBox={`0 ${labels ? -4 : 0} 210 ${labels ? 204 : 192}`} width={size * 1.05} height={size} role="img" aria-label={t('Mapa pracujących mięśni')}>
      <Body map={FRONT} color={color} x={0} />
      <Body map={BACK} color={color} x={110} />
      {labels && (
        <g fontSize={8} fill="var(--text-muted, #8e9299)" textAnchor="middle">
          <text x={50} y={199}>{t('Przód')}</text>
          <text x={160} y={199}>{t('Tył')}</text>
        </g>
      )}
    </svg>
  );
}
