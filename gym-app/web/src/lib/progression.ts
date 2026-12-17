import type { SetValues } from './api';

/** Smallest sensible load jump per equipment (kg). */
export function weightStep(equipment?: string): number {
  if (equipment === 'dumbbell') return 2;
  if (equipment === 'kettlebell') return 4;
  return 2.5;
}

const working = (sets: SetValues[]) => sets.filter((s) => s.type !== 'warmup');

/**
 * Double progression: when every working set last time reached the top of the rep range,
 * suggest adding the smallest load step. Returns null when there is nothing to suggest.
 */
export function suggestProgression(targets: (SetValues | null | undefined)[], previous: SetValues[], equipment?: string): { weightKg: number; from: number } | null {
  const range = targets.find((t) => t && t.type !== 'warmup' && t.repsMax);
  if (!range?.repsMax) return null;
  const prev = working(previous).filter((s) => s.reps !== null);
  if (prev.length === 0) return null;
  const top = Math.max(...prev.map((s) => s.weightKg ?? 0));
  if (top <= 0) return null;
  const atTop = prev.filter((s) => (s.weightKg ?? 0) >= top);
  if (!atTop.every((s) => (s.reps ?? 0) >= range.repsMax!)) return null;
  const step = weightStep(equipment);
  return { weightKg: Math.round((top + step) * 100) / 100, from: top };
}

/**
 * Values used when a set is ticked with empty inputs (and shown greyed-out as hints):
 * the routine target, completed with last session's numbers and the progression suggestion.
 */
export function fillFor(target: SetValues | null | undefined, prev: SetValues | undefined, suggestion: { weightKg: number } | null): SetValues | null {
  if (!target) return prev ?? null;
  const isWorking = target.type !== 'warmup';
  const bump = isWorking && suggestion;
  let reps = target.reps;
  if (target.repsMax && target.reps !== null) {
    reps = bump || prev?.reps == null ? target.reps : Math.min(target.repsMax, Math.max(target.reps, prev.reps));
  } else if (reps === null) reps = prev?.reps ?? null;
  return {
    type: target.type,
    weightKg: target.weightKg ?? (bump ? suggestion.weightKg : prev?.weightKg ?? null),
    reps,
    repsMax: target.repsMax ?? null,
    durationS: target.durationS ?? prev?.durationS ?? null,
    distanceM: target.distanceM ?? prev?.distanceM ?? null,
  };
}
