import fs from 'node:fs';
import path from 'node:path';
import Fastify, { type FastifyError } from 'fastify';
import cookie from '@fastify/cookie';
import fastifyStatic from '@fastify/static';
import { sql } from 'drizzle-orm';
import type { DB } from './db/index.js';
import { exercises } from './db/schema.js';
import { exerciseLibrary } from './db/exercise-library.js';
import { userIdFromRequest } from './lib/auth.js';
import { HttpError } from './lib/http.js';
import { authRoutes } from './routes/auth.js';
import { meRoutes } from './routes/me.js';
import { exerciseRoutes } from './routes/exercises.js';
import { routineRoutes } from './routes/routines.js';
import { workoutRoutes } from './routes/workouts.js';
import { statsRoutes } from './routes/stats.js';
import { onboardingRoutes } from './routes/onboarding.js';

declare module 'fastify' {
  interface FastifyInstance {
    db: DB;
  }
  interface FastifyRequest {
    userId: string;
  }
}

export interface AppOptions {
  db: DB;
  secureCookie?: boolean;
  /** Built web app to serve (SPA). Omit in development — Vite serves it. */
  staticDir?: string;
  logger?: boolean;
}

/** Inserts or refreshes the built-in exercise library (idempotent, keyed by slug). */
export async function seedExercises(db: DB) {
  await db
    .insert(exercises)
    .values(exerciseLibrary.map((e) => ({ ...e, userId: null })))
    .onConflictDoUpdate({
      target: exercises.slug,
      set: {
        name: sql`excluded.name`,
        muscleGroup: sql`excluded.muscle_group`,
        secondaryMuscles: sql`excluded.secondary_muscles`,
        equipment: sql`excluded.equipment`,
        type: sql`excluded.type`,
        content: sql`excluded.content`,
      },
    });
}

export async function buildApp(opts: AppOptions) {
  const app = Fastify({ logger: opts.logger ?? false, bodyLimit: 2 * 1024 * 1024 });
  app.decorate('db', opts.db);
  app.decorateRequest('userId', '');
  await app.register(cookie);

  app.setErrorHandler((err: FastifyError | HttpError, _req, reply) => {
    const status = err.statusCode ?? 500;
    if (status >= 500) app.log.error(err);
    reply.status(status).send({ error: status >= 500 ? 'Błąd serwera' : err.message });
  });

  app.get('/api/health', async () => ({ ok: true }));
  await app.register(authRoutes, { prefix: '/api/auth', secureCookie: opts.secureCookie ?? false });

  // everything below requires a logged-in user
  await app.register(
    async (api) => {
      api.addHook('preHandler', async (req) => {
        const userId = await userIdFromRequest(opts.db, req);
        if (!userId) throw new HttpError(401, 'Nie zalogowano');
        req.userId = userId;
      });
      await api.register(meRoutes);
      await api.register(exerciseRoutes);
      await api.register(routineRoutes);
      await api.register(workoutRoutes);
      await api.register(statsRoutes);
      await api.register(onboardingRoutes);
    },
    { prefix: '/api' },
  );

  if (opts.staticDir && fs.existsSync(path.join(opts.staticDir, 'index.html'))) {
    await app.register(fastifyStatic, { root: path.resolve(opts.staticDir) });
    app.setNotFoundHandler((req, reply) => {
      // client-side routes (/history, /workouts/…) get the SPA; missing files (/assets/x.js) and API paths get a real 404
      const pathname = req.url.split('?')[0];
      if (req.method === 'GET' && !pathname.startsWith('/api/') && !/\.[a-z0-9]+$/i.test(pathname)) return reply.sendFile('index.html');
      reply.status(404).send({ error: 'Nie znaleziono' });
    });
  } else {
    app.setNotFoundHandler((_req, reply) => reply.status(404).send({ error: 'Nie znaleziono' }));
  }

  return app;
}
