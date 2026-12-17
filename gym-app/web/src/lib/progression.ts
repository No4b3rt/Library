import type { SetValues } from './api';

const working = (sets: SetValues[]) => sets.filter((s) => s.type !== 'warmup');

export interface ProgressionHint {
  /** top of the routine's rep range that was reached in every working set */
  repsMax: number;
  /** bottom of the range — where reps restart after adding weight */
  repsMin: number | null;
}

/**
 * Double progression (the rule Hevy Trainer, StrongLifts and Boostcamp use): when every working set of the
 * last session reached the top of the rep range at the working weight, it is time to add weight.
 * Like Hevy, we only signal the direction — the lifter picks the new load.
 */
export function suggestProgression(targets: (SetValues | null | undefined)[], previous: SetValues[]): ProgressionHint | null {
  const range = targets.find((t) => t && t.type !== 'warmup' && t.repsMax);
  if (!range?.repsMax) return null;
  const prev = working(previous).filter((s) => s.reps !== null);
  if (prev.length === 0) return null;
  const top = Math.max(...prev.map((s) => s.weightKg ?? 0));
  if (top <= 0) return null;
  const atTop = prev.filter((s) => (s.weightKg ?? 0) >= top);
  if (!atTop.every((s) => (s.reps ?? 0) >= range.repsMax!)) return null;
  return { repsMax: range.repsMax, repsMin: range.reps };
}

/**
 * Values used when a set is ticked with empty inputs (and shown greyed-out as hints):
 * the routine target, completed with last session's numbers and the progression suggestion.
 */
export function fillFor(target: SetValues | null | undefined, prev: SetValues | undefined, suggestion: ProgressionHint | null): SetValues | null {
  if (!target) return prev ?? null;
  const isWorking = target.type !== 'warmup';
  const bump = isWorking && suggestion;
  let reps = target.reps;
  if (target.repsMax && target.reps !== null) {
    reps = bump || prev?.reps == null ? target.reps : Math.min(target.repsMax, Math.max(target.reps, prev.reps));
  } else if (reps === null) reps = prev?.reps ?? null;
  return {
    type: target.type,
    // no automatic heavier load: the previous weight stays as the hint, the lifter types the new one
    weightKg: target.weightKg ?? prev?.weightKg ?? null,
    reps,
    repsMax: target.repsMax ?? null,
    durationS: target.durationS ?? prev?.durationS ?? null,
    distanceM: target.distanceM ?? prev?.distanceM ?? null,
  };
}
