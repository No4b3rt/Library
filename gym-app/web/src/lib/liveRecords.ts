import type { ExerciseType, RecordKind, SetValues } from './api';

/** Best result so far per record kind (GET /exercises/records); an exercise never done before has no entry at all. */
export type BestValues = Partial<Record<RecordKind, number>>;

/** Most interesting first: this one is the headline when a set breaks several records at once. */
const ORDER: RecordKind[] = ['weight', 'e1rm', 'set_volume', 'reps', 'distance', 'duration'];

/**
 * Same values as recordValues in server/src/lib/records.ts (checked by server/test/rekordy.test.ts).
 * `bodyKg`: body weight moved in every rep, see lib/bodyweight.ts.
 */
export function recordValues(type: ExerciseType, s: SetValues, bodyKg: number | null = null): BestValues {
  const w = s.weightKg ?? 0;
  const r = s.reps ?? 0;
  const load = w + (type === 'weighted_bodyweight' ? (bodyKg ?? 0) : 0);
  switch (type) {
    case 'weight_reps':
    case 'weighted_bodyweight':
      return {
        reps: r,
        ...(w > 0 && r > 0 ? { weight: w } : {}),
        ...(load > 0 && r > 0 ? { e1rm: r === 1 ? load : load * (1 + Math.min(r, 15) / 30), set_volume: load * r } : {}),
      };
    case 'reps_only':
      return { reps: r };
    case 'duration':
      return { duration: s.durationS ?? 0 };
    case 'distance_duration':
      return { distance: s.distanceM ?? 0, duration: s.durationS ?? 0 };
  }
}

const beats = (value: number | undefined, than: number | undefined): value is number => value !== undefined && than !== undefined && value > than + 1e-9;

/**
 * Records standing in today's workout, by set id — marked like the server marks them once the workout is saved:
 * only against earlier workouts, only the best set of each kind, never a warm-up or a first-ever session.
 */
export function todaysRecords(type: ExerciseType, done: { id: string; values: SetValues }[], best: BestValues | undefined, bodyKg: number | null = null): Map<string, RecordKind[]> {
  const out = new Map<string, RecordKind[]>();
  if (!best) return out;
  for (const kind of ORDER) {
    let top: { id: string; value: number } | null = null;
    for (const s of done) {
      if (s.values.type === 'warmup') continue;
      const value = recordValues(type, s.values, bodyKg)[kind];
      if (beats(value, top?.value ?? best[kind])) top = { id: s.id, value };
    }
    if (top) out.set(top.id, [...(out.get(top.id) ?? []), kind]);
  }
  return out;
}

export interface NewRecord {
  kind: RecordKind;
  value: number;
  /** the best before this set, today's earlier sets included */
  before: number;
}

/** What the set just ticked has beaten: earlier workouts and everything done so far today. */
export function newRecords(type: ExerciseType, set: SetValues, doneBefore: SetValues[], best: BestValues | undefined, bodyKg: number | null = null): NewRecord[] {
  if (!best || set.type === 'warmup') return [];
  const values = recordValues(type, set, bodyKg);
  const today = doneBefore.filter((s) => s.type !== 'warmup').map((s) => recordValues(type, s, bodyKg));
  return ORDER.flatMap((kind) => {
    if (best[kind] === undefined) return [];
    const before = Math.max(best[kind], ...today.map((t) => t[kind] ?? 0));
    const value = values[kind];
    return beats(value, before) ? [{ kind, value, before }] : [];
  });
}
