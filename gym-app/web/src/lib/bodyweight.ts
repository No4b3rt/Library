import type { ExerciseType, User } from './api';

/** Exercises where only a part of the body goes up: the trunk, arms and head are about 2/3 of the body weight. */
const BODY_SHARE: Record<string, number> = { 'back-extension': 0.67 };

/** How much of the body weight one rep lifts. Same as bodyLoad in server/src/lib/records.ts (checked by server/test/masa-ciala.test.ts). */
export function bodyLoad(type: ExerciseType, slug: string | null | undefined, bodyweightKg: number | null | undefined): number | null {
  if (type !== 'weighted_bodyweight' || !bodyweightKg) return null;
  return Math.round(bodyweightKg * (BODY_SHARE[slug ?? ''] ?? 1) * 10) / 10;
}

export const validBodyweight = (kg: number | null): kg is number => kg !== null && kg >= 25 && kg <= 350;

const ASK_AGAIN_MS = 14 * 24 * 3600_000;

/** Body weight unknown or given more than two weeks ago. */
export const bodyweightOutdated = (u: Pick<User, 'bodyweightKg' | 'bodyweightAt'>, now = Date.now()): boolean =>
  !u.bodyweightKg || !u.bodyweightAt || now - new Date(u.bodyweightAt).getTime() > ASK_AGAIN_MS;
