import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { users } from '../db/schema.js';
import { createSession, destroySession, hashPassword, userIdFromRequest, verifyPassword } from '../lib/auth.js';
import { HttpError, parse } from '../lib/http.js';

const credentials = z.object({
  email: z.email().transform((e) => e.trim().toLowerCase()),
  password: z.string().min(8, 'hasło musi mieć min. 8 znaków').max(200),
});

export const publicUser = (u: typeof users.$inferSelect) => ({
  id: u.id,
  email: u.email,
  displayName: u.displayName,
  defaultRestSeconds: u.defaultRestSeconds,
  profile: u.profile,
  createdAt: u.createdAt,
});

export async function authRoutes(app: FastifyInstance, opts: { secureCookie: boolean }) {
  const { db } = app;

  app.post('/register', async (req, reply) => {
    const body = parse(credentials.extend({ displayName: z.string().trim().min(1).max(60) }), req.body);
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, body.email)).limit(1);
    if (existing) throw new HttpError(409, 'Konto z tym adresem e-mail już istnieje');
    const [user] = await db
      .insert(users)
      .values({ email: body.email, passwordHash: await hashPassword(body.password), displayName: body.displayName })
      .returning();
    await createSession(db, user.id, reply, opts.secureCookie);
    return publicUser(user);
  });

  app.post('/login', async (req, reply) => {
    const body = parse(credentials, req.body);
    const [user] = await db.select().from(users).where(eq(users.email, body.email)).limit(1);
    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      throw new HttpError(401, 'Nieprawidłowy e-mail lub hasło');
    }
    await createSession(db, user.id, reply, opts.secureCookie);
    return publicUser(user);
  });

  app.post('/logout', async (req, reply) => {
    await destroySession(db, req, reply);
    return { ok: true };
  });

  app.get('/me', async (req) => {
    const userId = await userIdFromRequest(db, req);
    if (!userId) throw new HttpError(401, 'Nie zalogowano');
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) throw new HttpError(401, 'Nie zalogowano');
    return publicUser(user);
  });
}
