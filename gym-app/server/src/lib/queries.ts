import { and, asc, eq, inArray, isNull, or } from 'drizzle-orm';
import type { DB } from '../db/index.js';
import { exercises, users, workoutExercises, workouts, workoutSets } from '../db/schema.js';
import { HttpError } from './http.js';
import { bodyLoad, type SetLike } from './records.js';

export const visibleExercises = (userId: string) => or(isNull(exercises.userId), eq(exercises.userId, userId));

/** Throws 400 when any id is not a built-in exercise or one of the user's own. */
export async function assertExercisesVisible(db: DB, userId: string, ids: string[]) {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return;
  const rows = await db
    .select({ id: exercises.id })
    .from(exercises)
    .where(and(inArray(exercises.id, unique), visibleExercises(userId)));
  if (rows.length !== unique.length) throw new HttpError(400, 'Nieznane ćwiczenie');
}

export interface HistorySet extends SetLike {
  startedAt: Date;
  workoutName: string;
  position: number;
  exercisePosition: number;
  rpe: number | null;
}

/** All of a user's sets (optionally for given exercises), oldest workout first. */
export async function loadUserSets(db: DB, userId: string, exerciseIds?: string[]): Promise<HistorySet[]> {
  if (exerciseIds && exerciseIds.length === 0) return [];
  const where = exerciseIds
    ? and(eq(workouts.userId, userId), inArray(workoutExercises.exerciseId, exerciseIds))
    : eq(workouts.userId, userId);
  const rows = await db
    .select({
      id: workoutSets.id,
      workoutId: workouts.id,
      workoutName: workouts.name,
      startedAt: workouts.startedAt,
      exerciseId: workoutExercises.exerciseId,
      exercisePosition: workoutExercises.position,
      exerciseType: exercises.type,
      slug: exercises.slug,
      bodyweightKg: workouts.bodyweightKg,
      position: workoutSets.position,
      type: workoutSets.type,
      weightKg: workoutSets.weightKg,
      reps: workoutSets.reps,
      durationS: workoutSets.durationS,
      distanceM: workoutSets.distanceM,
      rpe: workoutSets.rpe,
      completed: workoutSets.completed,
    })
    .from(workoutSets)
    .innerJoin(workoutExercises, eq(workoutSets.workoutExerciseId, workoutExercises.id))
    .innerJoin(workouts, eq(workoutExercises.workoutId, workouts.id))
    .innerJoin(exercises, eq(workoutExercises.exerciseId, exercises.id))
    .where(where)
    .orderBy(asc(workouts.startedAt), asc(workouts.id), asc(workoutExercises.position), asc(workoutSets.position));
  return rows.map(({ slug, bodyweightKg, ...s }) => ({ ...s, bodyKg: bodyLoad(s.exerciseType, slug, bodyweightKg) }));
}

/**
 * Saves the current body weight. Workouts from before it was known get it too, so that old and new
 * pull-ups are measured the same way; workouts that already have a weight keep it.
 */
export async function saveBodyweight(db: Pick<DB, 'update'>, userId: string, bodyweightKg: number): Promise<void> {
  await db.update(users).set({ bodyweightKg, bodyweightAt: new Date() }).where(eq(users.id, userId));
  await db.update(workouts).set({ bodyweightKg }).where(and(eq(workouts.userId, userId), isNull(workouts.bodyweightKg)));
}
