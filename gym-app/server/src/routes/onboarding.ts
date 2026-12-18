import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { and, eq, inArray, isNotNull, isNull } from 'drizzle-orm';
import { exercises, routineExercises, routines, users } from '../db/schema.js';
import { parse, HttpError } from '../lib/http.js';
import { generateProgram } from '../lib/program.js';
import { loadRoutines } from './routines.js';
import { publicUser } from './auth.js';

const answers = z.object({
  goal: z.enum(['strength', 'muscle', 'fat_loss', 'general']),
  experience: z.enum(['beginner', 'intermediate', 'advanced']),
  daysPerWeek: z.number().int().min(2).max(6),
  sessionMinutes: z.number().int().min(20).max(120),
  equipment: z.enum(['gym', 'dumbbells', 'bodyweight']),
  pullupBar: z.boolean().default(false),
  limitations: z.array(z.enum(['knees', 'lower_back', 'shoulders'])).max(3).default([]),
  priorities: z.array(z.enum(['chest', 'back', 'shoulders', 'arms', 'legs', 'glutes', 'abs'])).max(7).default([]),
});
/** language of the generated plan texts — a request option, never stored in the profile */
const withLang = answers.extend({ jezyk: z.enum(['pl', 'en']).default('pl') });

export async function onboardingRoutes(app: FastifyInstance) {
  const { db } = app;

  /** Plan preview — nothing is saved. */
  app.post('/onboarding/preview', async (req) => {
    const { jezyk, ...a } = parse(withLang, req.body);
    return generateProgram(a, jezyk);
  });

  /** Saves the answers and creates the plan's routines (replacing an earlier generated plan if asked). */
  app.post('/onboarding/apply', async (req) => {
    const body = parse(withLang.extend({ replacePrevious: z.boolean().default(true) }), req.body);
    const { replacePrevious, jezyk, ...a } = body;
    const program = generateProgram(a, jezyk);
    const slugs = [...new Set(program.routines.flatMap((r) => r.exercises.map((e) => e.slug)))];
    const rows = slugs.length
      ? await db.select({ id: exercises.id, slug: exercises.slug }).from(exercises).where(and(isNull(exercises.userId), inArray(exercises.slug, slugs)))
      : [];
    const idBySlug = new Map(rows.map((r) => [r.slug!, r.id]));
    if (idBySlug.size !== slugs.length) throw new HttpError(500, 'Brak ćwiczeń w bazie');

    await db.transaction(async (tx) => {
      if (replacePrevious) await tx.delete(routines).where(and(eq(routines.userId, req.userId), isNotNull(routines.program)));
      for (const [i, r] of program.routines.entries()) {
        const [created] = await tx
          .insert(routines)
          .values({ userId: req.userId, name: r.name, notes: r.notes, program: program.name, position: i })
          .returning({ id: routines.id });
        if (r.exercises.length) {
          await tx.insert(routineExercises).values(
            r.exercises.map((e, position) => ({ routineId: created.id, exerciseId: idBySlug.get(e.slug)!, position, restSeconds: e.restSeconds, sets: e.sets })),
          );
        }
      }
      await tx.update(users).set({ profile: { ...a, completedAt: new Date().toISOString() } }).where(eq(users.id, req.userId));
    });
    const [user] = await db.select().from(users).where(eq(users.id, req.userId));
    return { user: publicUser(user), routines: await loadRoutines(db, req.userId) };
  });

  /** "I'll build my own routines" — remember the choice so the questionnaire is not shown again. */
  app.post('/onboarding/skip', async (req) => {
    const [user] = await db.select().from(users).where(eq(users.id, req.userId));
    const profile = user.profile ?? {
      goal: 'general', experience: 'beginner', daysPerWeek: 3, sessionMinutes: 60, equipment: 'gym', pullupBar: false, limitations: [], priorities: [],
      completedAt: '',
    };
    const [updated] = await db
      .update(users)
      .set({ profile: { ...profile, completedAt: new Date().toISOString(), skipped: true } })
      .where(eq(users.id, req.userId))
      .returning();
    return publicUser(updated);
  });
}
