import type { ExerciseType, RoutineExercise, RoutineInput, SetType, SetValues } from './api';
import { normalizeSupersets } from './superset';

/** An exercise of the running workout, as far as the routine is concerned. */
export interface SessionExercise {
  exerciseId: string;
  /** exercise the routine planned in this place; missing for exercises added during the workout */
  plannedId?: string;
  name: string;
  type: ExerciseType;
  restSeconds: number | null;
  supersetGroup: number | null;
  sets: { type: SetType; target?: SetValues | null; weightKg: number | null }[];
}

export type RoutineChange =
  | { kind: 'replaced'; from: string; to: string }
  | { kind: 'added' | 'removed' | 'setTypes'; name: string }
  | { kind: 'sets' | 'rest'; name: string; from: number; to: number }
  | { kind: 'order' | 'supersets' };

/** Index of the routine exercise each exercise of the workout stands for; null = added during the workout. */
function matchRoutine(session: SessionExercise[], routine: RoutineExercise[]): (number | null)[] {
  const out: (number | null)[] = session.map(() => null);
  const used = new Set<number>();
  const pass = (wanted: (e: SessionExercise) => string | undefined) =>
    session.forEach((e, i) => {
      const id = wanted(e);
      if (out[i] !== null || id === undefined) return;
      const r = routine.findIndex((x, k) => x.exerciseId === id && !used.has(k));
      if (r < 0) return;
      out[i] = r;
      used.add(r);
    });
  pass((e) => (e.plannedId === e.exerciseId ? e.exerciseId : undefined)); // left as planned
  pass((e) => e.exerciseId); // removed and added again
  pass((e) => e.plannedId); // replaced with another exercise
  return out;
}

/** Marking a set "to failure" records how it went; it does not change the plan. */
const plannedType = (s: SessionExercise['sets'][number]): SetType => (s.type === 'failure' && s.target && s.target.type !== 'failure' ? s.target.type : s.type);

/** Who is in a superset with whom, limited to exercises present in both the routine and the workout. */
function partners(list: { supersetGroup: number | null }[], idOf: (i: number) => number | null): string {
  const groups = new Map<number, number[]>();
  normalizeSupersets(list).forEach((e, i) => {
    const id = idOf(i);
    if (e.supersetGroup !== null && id !== null) groups.set(e.supersetGroup, [...(groups.get(e.supersetGroup) ?? []), id]);
  });
  return [...groups.values()].filter((g) => g.length > 1).map((g) => g.sort((a, b) => a - b).join('+')).sort().join(' ');
}

/**
 * What was changed in the plan during the workout. Weights, reps and notes are the result of the day, not a change
 * of the routine, and sets left unticked still belong to the plan.
 */
export function routineChanges(session: SessionExercise[], routine: RoutineExercise[], defaultRest: number): RoutineChange[] {
  const match = matchRoutine(session, routine);
  const changes: RoutineChange[] = [];
  session.forEach((e, i) => {
    const r = match[i] === null ? null : routine[match[i]];
    if (!r) return void changes.push({ kind: 'added', name: e.name });
    if (r.exerciseId !== e.exerciseId) changes.push({ kind: 'replaced', from: r.name, to: e.name });
    // a routine exercise without sets starts with one empty set
    const before: SetType[] = r.sets.length ? r.sets.map((s) => s.type) : ['normal'];
    const after = e.sets.map(plannedType);
    if (after.length !== before.length) changes.push({ kind: 'sets', name: e.name, from: before.length, to: after.length });
    else if (after.some((type, k) => type !== before[k])) changes.push({ kind: 'setTypes', name: e.name });
    const [from, to] = [r.restSeconds ?? defaultRest, e.restSeconds ?? defaultRest];
    if (from !== to) changes.push({ kind: 'rest', name: e.name, from, to });
  });
  routine.forEach((r, k) => { if (!match.includes(k)) changes.push({ kind: 'removed', name: r.name }); });
  const order = match.filter((m) => m !== null);
  if (order.some((m, i) => i > 0 && m < order[i - 1])) changes.push({ kind: 'order' });
  if (partners(session, (i) => match[i]) !== partners(routine, (k) => (match.includes(k) ? k : null))) changes.push({ kind: 'supersets' });
  return changes;
}

const isReps = (type: ExerciseType) => type === 'weight_reps' || type === 'weighted_bodyweight' || type === 'reps_only';

/** The routine rebuilt from the workout: its exercises, order, sets, rests and supersets, with the planned rep ranges kept. */
export function updatedRoutine(session: SessionExercise[], routine: { name: string; notes: string; exercises: RoutineExercise[] }, defaultRest: number): RoutineInput {
  const match = matchRoutine(session, routine.exercises);
  const groups = normalizeSupersets(session);
  return {
    name: routine.name,
    notes: routine.notes,
    exercises: session.map((e, i) => {
      const r = match[i] === null ? null : routine.exercises[match[i]];
      const same = r?.exerciseId === e.exerciseId;
      return {
        exerciseId: e.exerciseId,
        // the default rest stays "default", so it follows the profile setting
        restSeconds: (e.restSeconds ?? defaultRest) === (r?.restSeconds ?? defaultRest) ? r?.restSeconds ?? null : e.restSeconds,
        notes: same ? r.notes : '',
        supersetGroup: groups[i].supersetGroup,
        sets: e.sets.map((s, k) => {
          const type = plannedType(s);
          if (same && s.target) return { ...s.target, type };
          // another exercise in the same place keeps the rep range, but not the old weight
          const range = r && isReps(r.type) && isReps(e.type) ? r.sets[Math.min(k, r.sets.length - 1)] : undefined;
          return { type, weightKg: s.weightKg, reps: range?.reps ?? null, repsMax: range?.repsMax ?? null, durationS: null, distanceM: null };
        }),
      };
    }),
  };
}
