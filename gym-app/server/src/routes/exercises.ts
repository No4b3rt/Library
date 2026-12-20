import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { exercises, workoutExercises, workouts, workoutSets } from '../db/schema.js';
import { HttpError, parse, uuidParam } from '../lib/http.js';
import { visibleExercises, loadUserSets } from '../lib/queries.js';
import { computeRecords, estimate1RM, recordValues, setVolume, totalLoad, type RecordKind } from '../lib/records.js';

const exerciseTypes = ['weight_reps', 'reps_only', 'weighted_bodyweight', 'duration', 'distance_duration'] as const;

const exerciseBody = z.object({
  name: z.string().trim().min(1).max(80),
  muscleGroup: z.string().min(1).max(40),
  secondaryMuscles: z.array(z.string().max(40)).max(10).default([]),
  equipment: z.string().min(1).max(40),
  type: z.enum(exerciseTypes).default('weight_reps'),
  description: z.string().max(4000).default(''),
});

const toDto = (e: typeof exercises.$inferSelect) => ({
  id: e.id,
  slug: e.slug,
  name: e.name,
  muscleGroup: e.muscleGroup,
  secondaryMuscles: e.secondaryMuscles,
  equipment: e.equipment,
  type: e.type,
  custom: e.userId !== null,
});

/** Detail view also carries the how-to text. */
const toDetailDto = (e: typeof exercises.$inferSelect) => ({ ...toDto(e), content: e.content, description: e.description });

export async function exerciseRoutes(app: FastifyInstance) {
  const { db } = app;

  app.get('/exercises', async (req) => {
    const rows = await db
      .select({
        id: exercises.id, slug: exercises.slug, userId: exercises.userId, name: exercises.name, muscleGroup: exercises.muscleGroup,
        secondaryMuscles: exercises.secondaryMuscles, equipment: exercises.equipment, type: exercises.type,
      })
      .from(exercises)
      .where(visibleExercises(req.userId))
      .orderBy(asc(exercises.name));
    // how often the user performed each exercise → lets the client sort "recent / frequent" first
    const counts = await db
      .select({ exerciseId: workoutExercises.exerciseId, lastAt: workouts.startedAt })
      .from(workoutExercises)
      .innerJoin(workouts, eq(workoutExercises.workoutId, workouts.id))
      .where(eq(workouts.userId, req.userId));
    const usage = new Map<string, { count: number; lastAt: Date }>();
    for (const c of counts) {
      const u = usage.get(c.exerciseId);
      if (!u) usage.set(c.exerciseId, { count: 1, lastAt: c.lastAt });
      else {
        u.count++;
        if (c.lastAt > u.lastAt) u.lastAt = c.lastAt;
      }
    }
    return rows.map((e) => ({ ...toDto(e as typeof exercises.$inferSelect), timesPerformed: usage.get(e.id)?.count ?? 0, lastPerformedAt: usage.get(e.id)?.lastAt ?? null }));
  });

  app.post('/exercises', async (req) => {
    const body = parse(exerciseBody, req.body);
    const [row] = await db.insert(exercises).values({ ...body, userId: req.userId }).returning();
    return toDetailDto(row);
  });

  app.put('/exercises/:id', async (req) => {
    const { id } = parse(uuidParam, req.params);
    const body = parse(exerciseBody, req.body);
    const [row] = await db
      .update(exercises)
      .set(body)
      .where(and(eq(exercises.id, id), eq(exercises.userId, req.userId)))
      .returning();
    if (!row) throw new HttpError(404, 'Nie znaleziono ćwiczenia (wbudowanych nie można edytować)');
    return toDetailDto(row);
  });

  app.delete('/exercises/:id', async (req) => {
    const { id } = parse(uuidParam, req.params);
    const rows = await db
      .delete(exercises)
      .where(and(eq(exercises.id, id), eq(exercises.userId, req.userId)))
      .returning({ id: exercises.id });
    if (rows.length === 0) throw new HttpError(404, 'Nie znaleziono ćwiczenia');
    return { ok: true };
  });

  /** Sets from the most recent workout containing each exercise — the "previous" column. */
  app.get('/exercises/previous', async (req) => {
    const { ids } = parse(z.object({ ids: z.string().default('') }), req.query);
    const exerciseIds = ids.split(',').filter((s) => z.uuid().safeParse(s).success);
    if (exerciseIds.length === 0) return {};
    const latest = await db
      .selectDistinctOn([workoutExercises.exerciseId], { id: workoutExercises.id, exerciseId: workoutExercises.exerciseId })
      .from(workoutExercises)
      .innerJoin(workouts, eq(workoutExercises.workoutId, workouts.id))
      .where(and(eq(workouts.userId, req.userId), inArray(workoutExercises.exerciseId, exerciseIds)))
      .orderBy(workoutExercises.exerciseId, desc(workouts.startedAt), asc(workoutExercises.position));
    if (latest.length === 0) return {};
    const sets = await db
      .select()
      .from(workoutSets)
      .where(inArray(workoutSets.workoutExerciseId, latest.map((l) => l.id)))
      .orderBy(asc(workoutSets.position));
    const out: Record<string, { type: string; weightKg: number | null; reps: number | null; durationS: number | null; distanceM: number | null }[]> = {};
    for (const l of latest) {
      out[l.exerciseId] = sets
        .filter((s) => s.workoutExerciseId === l.id)
        .map((s) => ({ type: s.type, weightKg: s.weightKg, reps: s.reps, durationS: s.durationS, distanceM: s.distanceM }));
    }
    return out;
  });

  /** Best result per record kind, so that the running workout can announce a record right after a set. */
  app.get('/exercises/records', async (req) => {
    const { ids } = parse(z.object({ ids: z.string().default('') }), req.query);
    const exerciseIds = ids.split(',').filter((s) => z.uuid().safeParse(s).success);
    const out: Record<string, Partial<Record<RecordKind, number>>> = {};
    for (const s of await loadUserSets(db, req.userId, exerciseIds)) {
      if (!s.completed || s.type === 'warmup') continue;
      const best = (out[s.exerciseId] ??= {});
      for (const [kind, value] of Object.entries(recordValues(s)) as [RecordKind, number][]) {
        if (value > (best[kind] ?? 0)) best[kind] = value;
      }
    }
    return out;
  });

  /** Full history of one exercise: per-session sets, chart series and all-time records. */
  app.get('/exercises/:id', async (req) => {
    const { id } = parse(uuidParam, req.params);
    const [exercise] = await db.select().from(exercises).where(and(eq(exercises.id, id), visibleExercises(req.userId))).limit(1);
    if (!exercise) throw new HttpError(404, 'Nie znaleziono ćwiczenia');

    const sets = await loadUserSets(db, req.userId, [id]);
    const prs = computeRecords(sets);

    type Best = { value: number; workoutId: string; date: Date; weightKg: number | null; reps: number | null; durationS: number | null; distanceM: number | null };
    const records: Partial<Record<RecordKind | 'session_volume', Best>> = {};
    const sessions: {
      workoutId: string;
      workoutName: string;
      startedAt: Date;
      sets: { id: string; type: string; weightKg: number | null; reps: number | null; durationS: number | null; distanceM: number | null; rpe: number | null; records: RecordKind[] }[];
      maxWeight: number;
      e1rm: number;
      volume: number;
      totalReps: number;
      bestDuration: number;
      totalDistance: number;
    }[] = [];

    for (const s of sets) {
      if (!s.completed) continue;
      let session = sessions.at(-1);
      if (!session || session.workoutId !== s.workoutId) {
        session = { workoutId: s.workoutId, workoutName: s.workoutName, startedAt: s.startedAt, sets: [], maxWeight: 0, e1rm: 0, volume: 0, totalReps: 0, bestDuration: 0, totalDistance: 0 };
        sessions.push(session);
      }
      session.sets.push({ id: s.id, type: s.type, weightKg: s.weightKg, reps: s.reps, durationS: s.durationS, distanceM: s.distanceM, rpe: s.rpe, records: prs.get(s.id) ?? [] });
      if (s.type === 'warmup') continue;
      session.maxWeight = Math.max(session.maxWeight, s.weightKg ?? 0);
      session.e1rm = Math.max(session.e1rm, estimate1RM(totalLoad(s), s.reps ?? 0));
      session.volume += setVolume(s);
      session.totalReps += s.reps ?? 0;
      session.bestDuration = Math.max(session.bestDuration, s.durationS ?? 0);
      session.totalDistance += s.distanceM ?? 0;
      for (const [kind, value] of Object.entries(recordValues(s)) as [RecordKind, number][]) {
        if (value > 0 && (!records[kind] || value > records[kind]!.value)) {
          records[kind] = { value, workoutId: s.workoutId, date: s.startedAt, weightKg: s.weightKg, reps: s.reps, durationS: s.durationS, distanceM: s.distanceM };
        }
      }
    }
    for (const session of sessions) {
      if (session.volume > 0 && (!records.session_volume || session.volume > records.session_volume.value)) {
        records.session_volume = { value: session.volume, workoutId: session.workoutId, date: session.startedAt, weightKg: null, reps: null, durationS: null, distanceM: null };
      }
    }

    return { exercise: toDetailDto(exercise), records, sessions: sessions.reverse() };
  });
}
