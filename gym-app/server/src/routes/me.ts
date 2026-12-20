import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { users } from '../db/schema.js';
import { HttpError, parse } from '../lib/http.js';
import { AKCJE, accountFailure, lockedFor, zapiszDziennik } from '../lib/auth.js';
import { clientIp } from '../lib/limity.js';
import { saveBodyweight } from '../lib/queries.js';
import { AUTH_BODY, publicUser } from './auth.js';
import { bodyweight } from './workouts.js';

export async function meRoutes(app: FastifyInstance) {
  const { db, auth, limits, config } = app;
  app.patch('/me', async (req) => {
    const body = parse(
      z.object({
        displayName: z.string().trim().min(1).max(60).optional(),
        defaultRestSeconds: z.number().int().min(0).max(900).optional(),
        bodyweightKg: bodyweight.optional(),
      }),
      req.body,
    );
    const { bodyweightKg, ...rest } = body;
    const user = await db.transaction(async (tx) => {
      if (bodyweightKg) await saveBodyweight(tx, req.userId, bodyweightKg);
      else if (bodyweightKg === null) await tx.update(users).set({ bodyweightKg: null, bodyweightAt: null }).where(eq(users.id, req.userId));
      if (Object.keys(rest).length) await tx.update(users).set(rest).where(eq(users.id, req.userId));
      return (await tx.select().from(users).where(eq(users.id, req.userId)).limit(1))[0];
    });
    if (!user) throw new HttpError(401, 'Nie zalogowano');
    return publicUser(user);
  });

  /** Usuwa konto i wszystkie dane (kaskada w bazie). Wymaga hasła. */
  app.delete('/me', AUTH_BODY, async (req, reply) => {
    const ip = clientIp(req, config.proxyHops);
    const blokada = limits.login.ipBlocked(ip);
    if (blokada) throw new HttpError(429, `Za dużo nieudanych prób. Spróbuj za ${Math.ceil(blokada / 60)} min.`, blokada);
    const body = parse(z.object({ password: z.string().min(1, 'podaj hasło').max(200) }), req.body);
    const [user] = await db.select().from(users).where(eq(users.id, req.userId)).limit(1);
    if (!user) throw new HttpError(401, 'Nie zalogowano');
    const s = lockedFor(user);
    if (s) {
      throw new HttpError(429, `Za dużo nieudanych prób. Spróbuj za ${Math.ceil(s / 60)} min.`, s);
    }
    await auth.withEmailLock(user.email, async () => {
      const res = await auth.verifyPassword(body.password, user.passwordHash);
      if (!res.ok) {
        await accountFailure(db, user.id);
        if (limits.login.failure(ip)) await zapiszDziennik(db, null, AKCJE.pauza);
        throw new HttpError(400, 'Nieprawidłowe hasło');
      }
      await db.delete(users).where(eq(users.id, user.id));
    });
    await zapiszDziennik(db, null, AKCJE.usuniecieKonta);
    auth.clearCookie(reply);
    return { ok: true };
  });
}
