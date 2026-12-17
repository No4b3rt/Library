import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { asc, eq } from 'drizzle-orm';
import { exercises, workouts } from '../db/schema.js';
import { parse } from '../lib/http.js';
import { loadUserSets } from '../lib/queries.js';
import { setVolume } from '../lib/records.js';

const DAY = 24 * 3600 * 1000;

/** Local calendar date (YYYY-MM-DD) for a UTC instant, given the client's getTimezoneOffset(). */
const localDate = (d: Date, tzOffsetMin: number) => new Date(d.getTime() - tzOffsetMin * 60000).toISOString().slice(0, 10);

/** Monday of the week containing a YYYY-MM-DD date. */
export function weekStart(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7; // Monday = 0
  return new Date(d.getTime() - dow * DAY).toISOString().slice(0, 10);
}

export async function statsRoutes(app: FastifyInstance) {
  const { db } = app;

  app.get('/stats', async (req) => {
    const q = parse(
      z.object({ weeks: z.coerce.number().int().min(1).max(104).default(12), tzOffset: z.coerce.number().int().min(-900).max(900).default(0) }),
      req.query,
    );
    const ws = await db.select().from(workouts).where(eq(workouts.userId, req.userId)).orderBy(asc(workouts.startedAt));
    const sets = await loadUserSets(db, req.userId);
    const muscleOf = new Map(
      (await db.select({ id: exercises.id, muscle: exercises.muscleGroup }).from(exercises)).map((e) => [e.id, e.muscle]),
    );

    const perWorkout = new Map<string, { volumeKg: number; sets: number }>();
    const muscles = new Map<string, number>();
    const muscleSince = Date.now() - 30 * DAY;
    for (const s of sets) {
      if (!s.completed) continue;
      const agg = perWorkout.get(s.workoutId) ?? { volumeKg: 0, sets: 0 };
      agg.sets++;
      if (s.type !== 'warmup') agg.volumeKg += setVolume(s);
      perWorkout.set(s.workoutId, agg);
      if (s.type !== 'warmup' && s.startedAt.getTime() >= muscleSince) {
        const m = muscleOf.get(s.exerciseId) ?? 'other';
        muscles.set(m, (muscles.get(m) ?? 0) + 1);
      }
    }

    const today = localDate(new Date(), q.tzOffset);
    const thisWeek = weekStart(today);
    const weekly = new Map<string, { weekStart: string; workouts: number; durationS: number; volumeKg: number; sets: number }>();
    for (let i = q.weeks - 1; i >= 0; i--) {
      const start = new Date(new Date(`${thisWeek}T00:00:00Z`).getTime() - i * 7 * DAY).toISOString().slice(0, 10);
      weekly.set(start, { weekStart: start, workouts: 0, durationS: 0, volumeKg: 0, sets: 0 });
    }

    const totals = { workouts: ws.length, durationS: 0, volumeKg: 0, sets: 0 };
    const days = new Set<string>();
    const weeksWithWorkout = new Set<string>();
    for (const w of ws) {
      const durationS = Math.round((w.endedAt.getTime() - w.startedAt.getTime()) / 1000);
      const agg = perWorkout.get(w.id) ?? { volumeKg: 0, sets: 0 };
      totals.durationS += durationS;
      totals.volumeKg += agg.volumeKg;
      totals.sets += agg.sets;
      const date = localDate(w.startedAt, q.tzOffset);
      days.add(date);
      const wk = weekStart(date);
      weeksWithWorkout.add(wk);
      const bucket = weekly.get(wk);
      if (bucket) {
        bucket.workouts++;
        bucket.durationS += durationS;
        bucket.volumeKg += agg.volumeKg;
        bucket.sets += agg.sets;
      }
    }

    // consecutive weeks with ≥1 workout, ending this week (an empty current week doesn't break the streak yet)
    let streakWeeks = 0;
    let cursor = new Date(`${thisWeek}T00:00:00Z`).getTime();
    if (!weeksWithWorkout.has(thisWeek)) cursor -= 7 * DAY;
    while (weeksWithWorkout.has(new Date(cursor).toISOString().slice(0, 10))) {
      streakWeeks++;
      cursor -= 7 * DAY;
    }

    return {
      totals: { ...totals, volumeKg: Math.round(totals.volumeKg) },
      weekly: [...weekly.values()].map((w) => ({ ...w, volumeKg: Math.round(w.volumeKg) })),
      muscles: [...muscles.entries()].map(([muscle, sets]) => ({ muscle, sets })).sort((a, b) => b.sets - a.sets),
      days: [...days].sort(),
      streakWeeks,
    };
  });
}
