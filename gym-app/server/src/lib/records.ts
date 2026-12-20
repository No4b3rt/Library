import type { ExerciseType, SetType } from '../db/schema.js';

export type RecordKind = 'weight' | 'e1rm' | 'set_volume' | 'reps' | 'duration' | 'distance';

export interface SetLike {
  id: string;
  workoutId: string;
  exerciseId: string;
  exerciseType: ExerciseType;
  type: SetType;
  weightKg: number | null;
  /** body weight moved in every rep (weighted_bodyweight only); missing = unknown, only the added weight counts */
  bodyKg?: number | null;
  reps: number | null;
  durationS: number | null;
  distanceM: number | null;
  completed: boolean;
}

/** Exercises where only a part of the body goes up: the trunk, arms and head are about 2/3 of the body weight. */
const BODY_SHARE: Record<string, number> = { 'back-extension': 0.67 };

/** How much of the body weight one rep lifts. Same as bodyLoad in web/src/lib/bodyweight.ts (checked by server/test/masa-ciala.test.ts). */
export function bodyLoad(type: ExerciseType, slug: string | null | undefined, bodyweightKg: number | null | undefined): number | null {
  if (type !== 'weighted_bodyweight' || !bodyweightKg) return null;
  return Math.round(bodyweightKg * (BODY_SHARE[slug ?? ''] ?? 1) * 10) / 10;
}

/** The whole weight lifted in one rep: what was put on plus, in pull-ups and dips, the body itself. */
export const totalLoad = (set: Pick<SetLike, 'exerciseType' | 'weightKg' | 'bodyKg'>): number =>
  (set.weightKg ?? 0) + (set.exerciseType === 'weighted_bodyweight' ? (set.bodyKg ?? 0) : 0);

/** Epley formula. Only meaningful for reps in 1..15; returns the weight for 1 rep. */
export function estimate1RM(weightKg: number, reps: number): number {
  if (reps <= 0 || weightKg <= 0) return 0;
  if (reps === 1) return weightKg;
  return weightKg * (1 + Math.min(reps, 15) / 30);
}

/** Which record kinds count for a given exercise type, and the value of a set for each kind. */
export function recordValues(set: Pick<SetLike, 'exerciseType' | 'weightKg' | 'bodyKg' | 'reps' | 'durationS' | 'distanceM'>): Partial<Record<RecordKind, number>> {
  const w = set.weightKg ?? 0;
  const r = set.reps ?? 0;
  switch (set.exerciseType) {
    case 'weight_reps':
    case 'weighted_bodyweight': {
      const out: Partial<Record<RecordKind, number>> = { reps: r };
      const load = totalLoad(set);
      // the heaviest weight stays the added one ("+10 kg"); 1RM and volume take the whole load
      if (w > 0 && r > 0) out.weight = w;
      if (load > 0 && r > 0) {
        out.e1rm = estimate1RM(load, r);
        out.set_volume = load * r;
      }
      return out;
    }
    case 'reps_only':
      return { reps: r };
    case 'duration':
      return { duration: set.durationS ?? 0 };
    case 'distance_duration':
      return { distance: set.distanceM ?? 0, duration: set.durationS ?? 0 };
  }
}

/** Volume (kg) contributed by a set: the whole load × reps for weighted exercises. */
export function setVolume(set: Pick<SetLike, 'exerciseType' | 'weightKg' | 'bodyKg' | 'reps' | 'type'>): number {
  if (set.exerciseType !== 'weight_reps' && set.exerciseType !== 'weighted_bodyweight') return 0;
  return totalLoad(set) * (set.reps ?? 0);
}

/**
 * Walks sets in chronological order (caller must sort by workout start, then position)
 * and returns, for every set that beat the previous best for its exercise, the record kinds it broke.
 * Warm-up and unfinished sets never count. The first time an exercise is performed sets no record,
 * and within one workout only the best set of each kind is marked.
 */
export function computeRecords(sets: SetLike[]): Map<string, RecordKind[]> {
  const best = new Map<string, Partial<Record<RecordKind, number>>>(); // exerciseId → best before current workout
  const result = new Map<string, RecordKind[]>();

  let i = 0;
  while (i < sets.length) {
    const workoutId = sets[i].workoutId;
    const inWorkout: SetLike[] = [];
    while (i < sets.length && sets[i].workoutId === workoutId) inWorkout.push(sets[i++]);

    // best candidate within this workout per exercise+kind
    const candidates = new Map<string, { setId: string; value: number }>();
    const seenExercises = new Set<string>();
    for (const s of inWorkout) {
      if (!s.completed || s.type === 'warmup') continue;
      seenExercises.add(s.exerciseId);
      for (const [kind, value] of Object.entries(recordValues(s)) as [RecordKind, number][]) {
        if (!(value > 0)) continue;
        const key = `${s.exerciseId}|${kind}`;
        const cur = candidates.get(key);
        if (!cur || value > cur.value) candidates.set(key, { setId: s.id, value });
      }
    }

    for (const [key, { setId, value }] of candidates) {
      const [exerciseId, kind] = key.split('|') as [string, RecordKind];
      const prev = best.get(exerciseId);
      const prevValue = prev?.[kind];
      if (prev && prevValue !== undefined && value > prevValue + 1e-9) {
        const list = result.get(setId) ?? [];
        list.push(kind);
        result.set(setId, list);
      }
    }
    for (const [key, { value }] of candidates) {
      const [exerciseId, kind] = key.split('|') as [string, RecordKind];
      const prev = best.get(exerciseId) ?? {};
      if (prev[kind] === undefined || value > prev[kind]!) prev[kind] = value;
      best.set(exerciseId, prev);
    }
    // an exercise performed only with zero-valued kinds still counts as "seen"
    for (const id of seenExercises) if (!best.has(id)) best.set(id, {});
  }
  return result;
}
