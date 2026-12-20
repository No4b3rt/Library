import type { ExerciseType, SetValues } from './api';

/**
 * What to change compared with last session, judged separately for every working set
 * (the rule the Built With Science app documents; the background is double progression):
 *   at or above the top of the rep range → more weight, reps restart at the bottom
 *   inside the range                     → same weight, one rep more
 *   below the range                      → less weight, so that the reps fit the range again
 * Later sets are often weaker, so judging each set alone lets the first one be heavier than the last.
 */
export interface SetAdvice {
  weight: 'up' | 'down' | 'same';
  reps: 'up' | 'down';
  /** reps to aim for in this set */
  goal: number;
  /** rough load that should bring the reps back into the range (only with weight: 'down') */
  weightHint: number | null;
  /** the set the advice comes from, and whether it was done today or in the last session */
  from: { weightKg: number | null; reps: number };
  today: boolean;
}

/** A set as the workout screen knows it; `done` are the values logged today once it is ticked. */
export interface PlannedSet {
  type: SetValues['type'];
  target?: SetValues | null;
  /** weight typed in today, if any */
  weightKg?: number | null;
  done?: SetValues | null;
}

/** Last session's sets lined up with today's: warm-ups with warm-ups, the n-th working set with the n-th one. */
export function alignPrevious(types: SetValues['type'][], previous: SetValues[]): (SetValues | undefined)[] {
  const warmups = previous.filter((s) => s.type === 'warmup');
  const working = previous.filter((s) => s.type !== 'warmup');
  let w = 0;
  let n = 0;
  return types.map((type) => (type === 'warmup' ? warmups[w++] : working[n++]));
}

/**
 * Load for `reps` reps, predicted from a set done with another number of reps (Epley), rounded down to 0.5 kg.
 * `bodyKg` is lifted too (pull-ups, dips), but only the added weight can change.
 */
export function loadForReps(weightKg: number, done: number, reps: number, bodyKg = 0): number {
  return Math.max(0, Math.floor((((weightKg + bodyKg) * (1 + done / 30)) / (1 + reps / 30) - bodyKg) * 2) / 2);
}

function judge(type: ExerciseType, target: SetValues, weightKg: number | null, reps: number, today: boolean, bodyKg: number): SetAdvice | null {
  const min = target.reps;
  if (min === null || min <= 0) return null;
  const max = target.repsMax ?? min;
  const from = { weightKg, reps };
  if (type === 'reps_only') return reps < max ? { weight: 'same', reps: 'up', goal: Math.max(min, reps + 1), weightHint: null, from, today } : null;
  const load = weightKg ?? 0;
  if (load <= 0 && type !== 'weighted_bodyweight') return null;
  if (reps >= max) return { weight: 'up', reps: 'down', goal: min, weightHint: null, from, today };
  if (reps >= min) return { weight: 'same', reps: 'up', goal: reps + 1, weightHint: null, from, today };
  // nothing to take off: without added weight the only way is more reps
  if (load <= 0) return { weight: 'same', reps: 'up', goal: min, weightHint: null, from, today };
  // fatigue goes on building up within a workout, so the sets left today aim for the middle of the range
  const aim = today ? Math.round((min + max) / 2) : min;
  return { weight: 'down', reps: 'up', goal: min, weightHint: loadForReps(load, reps, aim, bodyKg) || null, from, today };
}

/** Advice for every set; null where there is nothing to say (warm-ups, drop sets, no history, no target). */
export function adviseSets(type: ExerciseType, sets: PlannedSet[], previous: SetValues[], bodyKg = 0): (SetAdvice | null)[] {
  if (type !== 'weight_reps' && type !== 'weighted_bodyweight' && type !== 'reps_only') return sets.map(() => null);
  const prev = alignPrevious(sets.map((s) => s.type), previous);
  let last: SetValues | null = null; // the latest working set done today
  return sets.map((s, i) => {
    if (s.type === 'warmup' || s.type === 'drop') return null;
    if (s.done) {
      last = s.done;
      return null;
    }
    if (!s.target) return null;
    const min = s.target.reps;
    const max = s.target.repsMax ?? min;
    // today's result beats last session's: a set that missed the range (or ran past it) changes the next ones
    if (type !== 'reps_only' && min !== null && max !== null && last?.weightKg && last.reps !== null) {
      const planned = s.weightKg ?? prev[i]?.weightKg ?? s.target.weightKg ?? last.weightKg;
      if ((last.reps < min && planned >= last.weightKg) || (last.reps > max && planned <= last.weightKg)) return judge(type, s.target, last.weightKg, last.reps, true, bodyKg);
    }
    const p = prev[i];
    const a = p && p.reps !== null ? judge(type, s.target, p.weightKg, p.reps, false, bodyKg) : null;
    // the heavier load turned out to be too much today: stay at last session's weight
    if (a?.weight === 'up' && min !== null && last?.weightKg && last.reps !== null && last.reps < min) return { ...a, weight: 'same', reps: 'up', goal: a.from.reps + 1 };
    return a;
  });
}

/**
 * Values used when a set is ticked with empty inputs (and shown greyed-out as hints): last session's weight
 * and the routine's rep target. `typedWeight` is the weight already entered for this set today.
 */
export function fillFor(target: SetValues | null | undefined, prev: SetValues | undefined, typedWeight: number | null = null): SetValues | null {
  if (!target) return prev ?? null;
  let reps = target.reps;
  if (target.repsMax && target.reps !== null && prev?.reps != null) {
    const change = typedWeight === null || prev.weightKg === null ? 0 : typedWeight - prev.weightKg;
    if (change === 0) reps = prev.reps; // the same weight: the same reps as last time
    else if (change < 0) reps = Math.min(target.repsMax, Math.max(target.reps, prev.reps));
  } else if (reps === null) reps = prev?.reps ?? null;
  return {
    type: target.type,
    // last session's weight wins over the one saved in the routine, which goes out of date
    weightKg: prev?.weightKg ?? target.weightKg ?? null,
    reps,
    repsMax: target.repsMax ?? null,
    durationS: target.durationS ?? prev?.durationS ?? null,
    distanceM: target.distanceM ?? prev?.distanceM ?? null,
  };
}
