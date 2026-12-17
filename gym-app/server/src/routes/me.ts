import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { users } from '../db/schema.js';
import { parse } from '../lib/http.js';
import { publicUser } from './auth.js';

export async function meRoutes(app: FastifyInstance) {
  const { db } = app;
  app.patch('/me', async (req) => {
    const body = parse(
      z.object({
        displayName: z.string().trim().min(1).max(60).optional(),
        defaultRestSeconds: z.number().int().min(0).max(900).optional(),
      }),
      req.body,
    );
    const [user] = await db.update(users).set(body).where(eq(users.id, req.userId)).returning();
    return publicUser(user);
  });
}
