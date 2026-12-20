import type { FastifyInstance } from 'fastify';
import { BIG_BODY } from '../lib/limity.js';
import { z } from 'zod';
import { and, asc, desc, eq, inArray, lt } from 'drizzle-orm';
import { exercises, users, workoutExercises, workouts, workoutSets } from '../db/schema.js';
import { HttpError, parse, uuidParam } from '../lib/http.js';
import { assertExercisesVisible, loadUserSets, saveBodyweight } from '../lib/queries.js';
import { bodyLoad, computeRecords, setVolume, type RecordKind } from '../lib/records.js';
import type { DB } from '../db/index.js';

const num = z.number().finite().min(0).max(100000).nullable().default(null);
const setTypes = ['normal', 'warmup', 'drop', 'failure'] as const;
export const bodyweight = z.number().min(25, 'waga ciała: od 25 do 350 kg').max(350, 'waga ciała: od 25 do 350 kg').nullable();

export const workoutBody = z
  .object({
    name: z.string().trim().min(1).max(80),
    notes: z.string().max(4000).default(''),
    routineId: z.uuid().nullable().default(null),
    startedAt: z.coerce.date(),
    endedAt: z.coerce.date(),
    /** body weight given during this workout; without it the one from the profile is used */
    bodyweightKg: bodyweight.optional(),
    exercises: z
      .array(
        z.object({
          exerciseId: z.uuid(),
          notes: z.string().max(1000).default(''),
          supersetGroup: z.number().int().min(0).max(100).nullable().default(null),
          sets: z
            .array(
              z.object({
                type: z.enum(setTypes).default('normal'),
                weightKg: num,
                reps: num.transform((v) => (v === null ? null : Math.round(v))),
                durationS: num.transform((v) => (v === null ? null : Math.round(v))),
                distanceM: num,
                rpe: z.number().min(1).max(10).nullable().default(null),
                completed: z.boolean().default(true),
              }),
            )
            .max(100),
        }),
      )
      .min(1, 'trening musi zawierać co najmniej jedno ćwiczenie')
      .max(60),
  })
  .refine((w) => w.endedAt >= w.startedAt, { message: 'koniec przed startem', path: ['endedAt'] });

type WorkoutRow = typeof workouts.$inferSelect;

/** Creates (or, with id, replaces) a workout of userId. Also used by the admin socket (admin.ts /trening). */
export async function saveWorkout(db: DB, userId: string, body: z.infer<typeof workoutBody>, id?: string): Promise<string> {
  await assertExercisesVisible(db, userId, body.exercises.map((e) => e.exerciseId));
  return db.transaction(async (tx) => {
    const values = { name: body.name, notes: body.notes, routineId: body.routineId, startedAt: body.startedAt, endedAt: body.endedAt };
    const given = body.bodyweightKg ?? null;
    const [user] = await tx.select({ bodyweightKg: users.bodyweightKg }).from(users).where(eq(users.id, userId)).limit(1);
    let workoutId = id;
    if (workoutId) {
      const updated = await tx
        .update(workouts)
        .set(given === null ? values : { ...values, bodyweightKg: given })
        .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)))
        .returning({ id: workouts.id });
      if (updated.length === 0) throw new HttpError(404, 'Nie znaleziono treningu');
      await tx.delete(workoutExercises).where(eq(workoutExercises.workoutId, workoutId));
    } else {
      const [created] = await tx.insert(workouts).values({ ...values, userId, bodyweightKg: given ?? user?.bodyweightKg ?? null }).returning({ id: workouts.id });
      workoutId = created.id;
    }
    // typed in without a connection: the profile learns it together with the workout (correcting an old workout does not change it)
    if (given !== null && (id ? !user?.bodyweightKg : given !== user?.bodyweightKg)) await saveBodyweight(tx, userId, given);
    const inserted = await tx
      .insert(workoutExercises)
      .values(body.exercises.map((e, position) => ({ workoutId: workoutId!, exerciseId: e.exerciseId, notes: e.notes, supersetGroup: e.supersetGroup, position })))
      .returning({ id: workoutExercises.id, position: workoutExercises.position });
    const setRows = inserted.flatMap((we) => body.exercises[we.position].sets.map((s, position) => ({ ...s, position, workoutExerciseId: we.id })));
    if (setRows.length > 0) await tx.insert(workoutSets).values(setRows);
    return workoutId;
  });
}


export async function buildWorkouts(db: DB, userId: string, rows: WorkoutRow[]) {
  if (rows.length === 0) return [];
  const ids = rows.map((w) => w.id);
  const wes = await db
    .select({
      id: workoutExercises.id,
      workoutId: workoutExercises.workoutId,
      exerciseId: workoutExercises.exerciseId,
      notes: workoutExercises.notes,
      supersetGroup: workoutExercises.supersetGroup,
      name: exercises.name,
      slug: exercises.slug,
      muscleGroup: exercises.muscleGroup,
      secondaryMuscles: exercises.secondaryMuscles,
      equipment: exercises.equipment,
      type: exercises.type,
    })
    .from(workoutExercises)
    .innerJoin(exercises, eq(workoutExercises.exerciseId, exercises.id))
    .where(inArray(workoutExercises.workoutId, ids))
    .orderBy(asc(workoutExercises.position));
  const sets = wes.length
    ? await db.select().from(workoutSets).where(inArray(workoutSets.workoutExerciseId, wes.map((w) => w.id))).orderBy(asc(workoutSets.position))
    : [];

  const history = await loadUserSets(db, userId, [...new Set(wes.map((w) => w.exerciseId))]);
  const records = computeRecords(history);

  return rows.map((w) => {
    let volumeKg = 0;
    let setCount = 0;
    let prCount = 0;
    const exs = wes
      .filter((we) => we.workoutId === w.id)
      .map((we) => {
        const bodyKg = bodyLoad(we.type, we.slug, w.bodyweightKg);
        const exSets = sets
          .filter((s) => s.workoutExerciseId === we.id)
          .map((s) => {
            const rec: RecordKind[] = records.get(s.id) ?? [];
            if (s.completed) {
              setCount++;
              if (s.type !== 'warmup') volumeKg += setVolume({ exerciseType: we.type, bodyKg, ...s });
            }
            prCount += rec.length;
            return { id: s.id, type: s.type, weightKg: s.weightKg, reps: s.reps, durationS: s.durationS, distanceM: s.distanceM, rpe: s.rpe, completed: s.completed, records: rec };
          });
        return {
          exerciseId: we.exerciseId,
          name: we.name,
          slug: we.slug,
          muscleGroup: we.muscleGroup,
          secondaryMuscles: we.secondaryMuscles,
          equipment: we.equipment,
          type: we.type,
          notes: we.notes,
          supersetGroup: we.supersetGroup,
          sets: exSets,
        };
      });
    return {
      id: w.id,
      name: w.name,
      notes: w.notes,
      routineId: w.routineId,
      startedAt: w.startedAt,
      endedAt: w.endedAt,
      durationS: Math.round((w.endedAt.getTime() - w.startedAt.getTime()) / 1000),
      volumeKg: Math.round(volumeKg * 10) / 10,
      bodyweightKg: w.bodyweightKg,
      setCount,
      prCount,
      exercises: exs,
    };
  });
}

/** Jeden trening użytkownika w postaci API (null, gdy nie ma albo jest cudzy). */
export async function loadWorkout(db: DB, userId: string, id: string) {
  const rows = await db.select().from(workouts).where(and(eq(workouts.id, id), eq(workouts.userId, userId))).limit(1);
  return rows.length ? (await buildWorkouts(db, userId, rows))[0] : null;
}
export type ApiWorkout = NonNullable<Awaited<ReturnType<typeof loadWorkout>>>;

export async function workoutRoutes(app: FastifyInstance) {
  const { db } = app;

  app.get('/workouts', async (req) => {
    const q = parse(z.object({ before: z.coerce.date().optional(), limit: z.coerce.number().int().min(1).max(100).default(20) }), req.query);
    const rows = await db
      .select()
      .from(workouts)
      .where(q.before ? and(eq(workouts.userId, req.userId), lt(workouts.startedAt, q.before)) : eq(workouts.userId, req.userId))
      .orderBy(desc(workouts.startedAt))
      .limit(q.limit + 1);
    const hasMore = rows.length > q.limit;
    const items = await buildWorkouts(db, req.userId, rows.slice(0, q.limit));
    return { items, nextBefore: hasMore ? items.at(-1)!.startedAt : null };
  });

  app.get('/workouts/:id', async (req) => {
    const { id } = parse(uuidParam, req.params);
    const rows = await db.select().from(workouts).where(and(eq(workouts.id, id), eq(workouts.userId, req.userId))).limit(1);
    if (rows.length === 0) throw new HttpError(404, 'Nie znaleziono treningu');
    return (await buildWorkouts(db, req.userId, rows))[0];
  });

  const save = (userId: string, body: z.infer<typeof workoutBody>, id?: string) => saveWorkout(db, userId, body, id);

  const loadOne = async (userId: string, id: string) => {
    const rows = await db.select().from(workouts).where(eq(workouts.id, id)).limit(1);
    return (await buildWorkouts(db, userId, rows))[0];
  };

  app.post('/workouts', BIG_BODY, async (req) => {
    const id = await save(req.userId, parse(workoutBody, req.body));
    // nowy, zakończony trening → Strava (gdy połączona z automatycznym wysyłaniem); w tle, bez czekania
    app.integracje.poZapisie(req.userId, id);
    return loadOne(req.userId, id);
  });

  app.put('/workouts/:id', BIG_BODY, async (req) => {
    const { id } = parse(uuidParam, req.params);
    await save(req.userId, parse(workoutBody, req.body), id);
    return loadOne(req.userId, id);
  });

  app.delete('/workouts/:id', async (req) => {
    const { id } = parse(uuidParam, req.params);
    const rows = await db.delete(workouts).where(and(eq(workouts.id, id), eq(workouts.userId, req.userId))).returning({ id: workouts.id });
    if (rows.length === 0) throw new HttpError(404, 'Nie znaleziono treningu');
    return { ok: true };
  });
}
