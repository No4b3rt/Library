import type { ExerciseType, SetValues } from './api';

const nf = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 });

export const fmtNum = (n: number) => nf.format(n);
export const fmtKg = (n: number) => `${nf.format(n)} kg`;
export const fmtVolume = (n: number) => `${nf0.format(Math.round(n))} kg`;

export function fmtDuration(totalS: number): string {
  const s = Math.max(0, Math.round(totalS));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h} h ${m} min`;
  if (m > 0) return `${m} min`;
  return `${s} s`;
}

/** 1:05:09 / 5:09 – for running clocks. */
export function fmtClock(totalS: number): string {
  const s = Math.max(0, Math.floor(totalS));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

export const fmtDistance = (m: number) => (m >= 1000 ? `${nf.format(m / 1000)} km` : `${nf0.format(m)} m`);

export const fmtDate = (iso: string | Date) =>
  new Date(iso).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const fmtShortDate = (iso: string | Date) => new Date(iso).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' });
export const fmtTime = (iso: string | Date) => new Date(iso).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });

/** "60 kg × 8", "12 powt.", "1:30", "5 km · 25:00" */
export function fmtSet(type: ExerciseType, s: Pick<SetValues, 'weightKg' | 'reps' | 'durationS' | 'distanceM'>): string {
  switch (type) {
    case 'weight_reps':
      return `${fmtNum(s.weightKg ?? 0)} kg × ${s.reps ?? 0}`;
    case 'weighted_bodyweight':
      return s.weightKg ? `+${fmtNum(s.weightKg)} kg × ${s.reps ?? 0}` : `${s.reps ?? 0} powt.`;
    case 'reps_only':
      return `${s.reps ?? 0} powt.`;
    case 'duration':
      return fmtClock(s.durationS ?? 0);
    case 'distance_duration':
      return `${fmtDistance(s.distanceM ?? 0)} · ${fmtClock(s.durationS ?? 0)}`;
  }
}

/** Accepts "62,5", "62.5", "" → number | null. */
export function parseNum(s: string): number | null {
  const t = s.trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** "1:30" or "90" (seconds) → seconds. */
export function parseClock(s: string): number | null {
  const t = s.trim();
  if (t === '') return null;
  if (t.includes(':')) {
    const parts = t.split(':').map((p) => Number(p));
    if (parts.some((p) => !Number.isFinite(p) || p < 0)) return null;
    return parts.reduce((acc, p) => acc * 60 + p, 0);
  }
  return parseNum(t);
}

export const numToInput = (n: number | null | undefined) => (n === null || n === undefined ? '' : String(n).replace('.', ','));
export const clockToInput = (n: number | null | undefined) => (n === null || n === undefined ? '' : fmtClock(n));

export const pluralSets = (n: number) => plural(n, 'seria', 'serie', 'serii');

/** Polish plural: plural(5, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń') → 'ćwiczeń' */
export function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one;
  const d = n % 10;
  const dd = n % 100;
  return d >= 2 && d <= 4 && (dd < 10 || dd >= 20) ? few : many;
}
