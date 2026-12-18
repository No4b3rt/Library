import type { FastifyInstance } from 'fastify';
import { BIG_BODY } from '../lib/limity.js';
import { z } from 'zod';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { exercises, routineExercises, routines } from '../db/schema.js';
import { HttpError, parse, uuidParam } from '../lib/http.js';
import { assertExercisesVisible } from '../lib/queries.js';
import type { DB } from '../db/index.js';

const num = z.number().finite().min(0).max(100000).nullable().default(null);
const setTypes = ['normal', 'warmup', 'drop', 'failure'] as const;

export const routineBody = z.object({
  name: z.string().trim().min(1).max(80),
  notes: z.string().max(2000).default(''),
  exercises: z
    .array(
      z.object({
        exerciseId: z.uuid(),
        restSeconds: z.number().int().min(0).max(900).nullable().default(null),
        notes: z.string().max(1000).default(''),
        supersetGroup: z.number().int().min(0).max(100).nullable().default(null),
        sets: z
          .array(z.object({ type: z.enum(setTypes).default('normal'), weightKg: num, reps: num, repsMax: num, durationS: num, distanceM: num }))
          .max(50),
      }),
    )
    .max(60),
});

async function loadRoutines(db: DB, userId: string, routineId?: string) {
  const rs = await db
    .select()
    .from(routines)
    .where(routineId ? and(eq(routines.userId, userId), eq(routines.id, routineId)) : eq(routines.userId, userId))
    .orderBy(asc(routines.position), asc(routines.createdAt));
  if (rs.length === 0) return [];
  const items = await db
    .select({
      routineId: routineExercises.routineId,
      exerciseId: routineExercises.exerciseId,
      position: routineExercises.position,
      restSeconds: routineExercises.restSeconds,
      notes: routineExercises.notes,
      supersetGroup: routineExercises.supersetGroup,
      sets: routineExercises.sets,
      name: exercises.name,
      slug: exercises.slug,
      muscleGroup: exercises.muscleGroup,
      secondaryMuscles: exercises.secondaryMuscles,
      equipment: exercises.equipment,
      type: exercises.type,
    })
    .from(routineExercises)
    .innerJoin(exercises, eq(routineExercises.exerciseId, exercises.id))
    .where(inArray(routineExercises.routineId, rs.map((r) => r.id)))
    .orderBy(asc(routineExercises.position));
  return rs.map((r) => ({
    id: r.id,
    name: r.name,
    notes: r.notes,
    program: r.program,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    exercises: items
      .filter((i) => i.routineId === r.id)
      .map(({ routineId: _r, position: _p, ...rest }) => rest),
  }));
}

export { loadRoutines };

/** Creates (or, with id, replaces) a routine of userId. Also used by the admin socket (admin.ts /rutyna). */
export async function saveRoutine(db: DB, userId: string, body: z.infer<typeof routineBody>, id?: string): Promise<string> {
  await assertExercisesVisible(db, userId, body.exercises.map((e) => e.exerciseId));
  return db.transaction(async (tx) => {
    let routineId = id;
    if (routineId) {
      const updated = await tx
        .update(routines)
        .set({ name: body.name, notes: body.notes, updatedAt: new Date() })
        .where(and(eq(routines.id, routineId), eq(routines.userId, userId)))
        .returning({ id: routines.id });
      if (updated.length === 0) throw new HttpError(404, 'Nie znaleziono rutyny');
      await tx.delete(routineExercises).where(eq(routineExercises.routineId, routineId));
    } else {
      const [created] = await tx.insert(routines).values({ userId, name: body.name, notes: body.notes }).returning({ id: routines.id });
      routineId = created.id;
    }
    if (body.exercises.length > 0) {
      await tx.insert(routineExercises).values(body.exercises.map((e, position) => ({ ...e, routineId: routineId!, position })));
    }
    return routineId;
  });
}


export async function routineRoutes(app: FastifyInstance) {
  const { db } = app;

  app.get('/routines', async (req) => loadRoutines(db, req.userId));

  app.get('/routines/:id', async (req) => {
    const { id } = parse(uuidParam, req.params);
    const [routine] = await loadRoutines(db, req.userId, id);
    if (!routine) throw new HttpError(404, 'Nie znaleziono rutyny');
    return routine;
  });

  const save = (userId: string, body: z.infer<typeof routineBody>, id?: string) => saveRoutine(db, userId, body, id);

  app.post('/routines', BIG_BODY, async (req) => {
    const id = await save(req.userId, parse(routineBody, req.body));
    return (await loadRoutines(db, req.userId, id))[0];
  });

  app.put('/routines/:id', BIG_BODY, async (req) => {
    const { id } = parse(uuidParam, req.params);
    await save(req.userId, parse(routineBody, req.body), id);
    return (await loadRoutines(db, req.userId, id))[0];
  });

  app.delete('/routines/:id', async (req) => {
    const { id } = parse(uuidParam, req.params);
    const rows = await db.delete(routines).where(and(eq(routines.id, id), eq(routines.userId, req.userId))).returning({ id: routines.id });
    if (rows.length === 0) throw new HttpError(404, 'Nie znaleziono rutyny');
    return { ok: true };
  });
}
