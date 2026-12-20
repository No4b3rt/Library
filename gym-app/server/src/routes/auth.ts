import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { and, count, desc, eq, gt, isNull, like, ne } from 'drizzle-orm';
import { dziennik, invites, passwordResets, sessions, users } from '../db/schema.js';
import { AKCJE, accountFailure, hashToken, lockedFor, opisUrzadzenia, parseDeviceKey, passwordProblem, zapiszDziennik } from '../lib/auth.js';
import { clientIp } from '../lib/limity.js';
import { HttpError, parse } from '../lib/http.js';

export const publicUser = (u: typeof users.$inferSelect) => ({
  id: u.id,
  email: u.email,
  displayName: u.displayName,
  defaultRestSeconds: u.defaultRestSeconds,
  bodyweightKg: u.bodyweightKg,
  bodyweightAt: u.bodyweightAt,
  profile: u.profile,
  createdAt: u.createdAt,
});

export const ZLE_LOGOWANIE = 'Nieprawidłowy login lub hasło';
export const ZLA_REJESTRACJA = 'Nie można utworzyć konta z tymi danymi';
const ZLE_ZAPROSZENIE = 'Zaproszenie jest nieważne albo wygasło';
const ZLY_RESET = 'Link do zmiany hasła jest nieważny albo wygasł';
const ZLY_KLUCZ = 'Nieprawidłowy klucz urządzenia — odśwież stronę i spróbuj ponownie';

/** limity dla małych żądań /api/auth/* */
export const AUTH_BODY = { bodyLimit: 4 * 1024 };

const minuty = (s: number) => Math.max(1, Math.ceil(s / 60));

const loginBody = z.object({
  email: z.string().trim().toLowerCase().min(1, 'podaj login lub e-mail').max(254),
  password: z.string().min(1, 'podaj hasło').max(200, 'hasło może mieć najwyżej 200 znaków'),
  deviceKey: z.unknown().optional(),
});

const registerBody = z.object({
  email: z.email('nieprawidłowy adres e-mail').max(254).transform((e) => e.trim().toLowerCase()),
  password: z.string().max(200, 'hasło może mieć najwyżej 200 znaków'),
  displayName: z.string().trim().min(1, 'podaj imię').max(60),
  deviceKey: z.unknown().optional(),
  invite: z.string().max(100).optional(),
});

const resetBody = z.object({
  token: z.string().min(1).max(100),
  password: z.string().max(200, 'hasło może mieć najwyżej 200 znaków'),
  deviceKey: z.unknown().optional(),
});

const changeBody = z.object({
  current: z.string().min(1, 'podaj obecne hasło').max(200),
  new: z.string().max(200, 'hasło może mieć najwyżej 200 znaków'),
});

export async function authRoutes(app: FastifyInstance) {
  const { db, auth, limits, config } = app;

  const deviceKeyOf = (v: unknown) => {
    const k = parseDeviceKey(v);
    if (!k) throw new HttpError(400, ZLY_KLUCZ);
    return k;
  };
  const ipGuard = (ip: string) => {
    const s = limits.login.ipBlocked(ip);
    if (s) throw new HttpError(429, `Za dużo nieudanych prób. Spróbuj za ${minuty(s)} min.`, s);
  };
  const ipFail = async (ip: string) => {
    if (limits.login.failure(ip)) await zapiszDziennik(db, null, AKCJE.pauza);
  };
  const ua = (req: FastifyRequest) => (typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : undefined);
  const nowaSesja = async (req: FastifyRequest, userId: string, key: ReturnType<typeof deviceKeyOf>) => {
    // wpis w dzienniku ma dokładnie czas utworzenia sesji — /me nie pokazuje użytkownikowi jego własnego logowania
    const teraz = new Date();
    const token = await auth.createSession(userId, key, ua(req), teraz);
    await zapiszDziennik(db, userId, AKCJE.noweUrzadzenie, opisUrzadzenia(ua(req)), teraz);
    return token;
  };

  app.get('/rejestracja', async () => ({ tryb: config.rejestracja }));

  app.post('/register', AUTH_BODY, async (req, reply) => {
    const ip = clientIp(req, config.proxyHops);
    ipGuard(ip);
    const body = parse(registerBody, req.body);
    const key = deviceKeyOf(body.deviceKey);

    let inviteHash: string | null = null;
    if (config.rejestracja === 'zaproszenia') {
      if (!body.invite) throw new HttpError(400, 'Konto można założyć tylko z linku z zaproszeniem');
      inviteHash = hashToken(body.invite);
      const [inv] = await db
        .select({ hash: invites.hash })
        .from(invites)
        .where(and(eq(invites.hash, inviteHash), isNull(invites.usedAt), gt(invites.expiresAt, new Date())))
        .limit(1);
      if (!inv) {
        await ipFail(ip);
        throw new HttpError(400, ZLE_ZAPROSZENIE);
      }
    }

    const problem = passwordProblem(body.password, body.email);
    if (problem) throw new HttpError(400, problem);
    const passwordHash = await auth.hashPassword(body.password);

    const user = await db
      .transaction(async (tx) => {
        if (inviteHash) {
          const used = await tx
            .update(invites)
            .set({ usedAt: new Date() })
            .where(and(eq(invites.hash, inviteHash), isNull(invites.usedAt), gt(invites.expiresAt, new Date())))
            .returning({ hash: invites.hash });
          if (!used.length) throw new HttpError(400, ZLE_ZAPROSZENIE);
        }
        const [created] = await tx
          .insert(users)
          .values({ email: body.email, passwordHash, displayName: body.displayName })
          .onConflictDoNothing()
          .returning();
        // zajęty e-mail: ogólny komunikat (nie zdradza, że konto istnieje); zaproszenie wraca do puli (rollback)
        if (!created) throw new HttpError(400, ZLA_REJESTRACJA);
        return created;
      })
      .catch(async (e: unknown) => {
        // zajęty e-mail liczy się jak nieudana próba (5 / 15 min na adres) — inaczej rejestracja służyłaby do sprawdzania,
        // które adresy mają konto (także z jednym ważnym zaproszeniem, które przy błędzie wraca do puli)
        if (e instanceof HttpError && e.message === ZLA_REJESTRACJA) await ipFail(ip);
        throw e;
      });
    if (inviteHash) await zapiszDziennik(db, user.id, AKCJE.zaproszenieUzyte);
    auth.setCookie(reply, await nowaSesja(req, user.id, key));
    return publicUser(user);
  });

  app.post('/login', AUTH_BODY, async (req, reply) => {
    const ip = clientIp(req, config.proxyHops);
    const g = limits.login.globalPause();
    if (g) throw new HttpError(429, `Logowanie chwilowo wstrzymane. Spróbuj za ${minuty(g)} min.`, g);
    ipGuard(ip);
    const body = parse(loginBody, req.body);
    const key = deviceKeyOf(body.deviceKey);

    const fail = async (): Promise<never> => {
      await ipFail(ip);
      throw new HttpError(401, ZLE_LOGOWANIE);
    };

    const user = await auth.withEmailLock(body.email, async () => {
      const [u] = await db.select().from(users).where(eq(users.email, body.email)).limit(1);
      // nieznany e-mail i zablokowane konto: ta sama praca i ta sama odpowiedź co przy złym haśle
      if (!u || lockedFor(u)) {
        await auth.verifyDummy(body.password);
        return fail();
      }
      const res = await auth.verifyPassword(body.password, u.passwordHash);
      if (!res.ok) {
        await accountFailure(db, u.id);
        return fail();
      }
      // stan konta po liczeniu hasha — mogło zostać zablokowane w międzyczasie (np. złe hasło przy zmianie na innym urządzeniu)
      const [now] = await db.select().from(users).where(eq(users.id, u.id)).limit(1);
      if (!now || lockedFor(now)) return fail();
      const set: Partial<typeof users.$inferInsert> = { failedLogins: 0, lockCount: 0, lockUntil: null };
      if (res.rehash) {
        try {
          set.passwordHash = await auth.hashPassword(body.password);
        } catch {
          /* serwer zajęty — przepiszemy przy następnym logowaniu */
        }
      }
      await db.update(users).set(set).where(eq(users.id, u.id));
      return now;
    });

    auth.setCookie(reply, await nowaSesja(req, user.id, key));
    return publicUser(user);
  });

  app.post('/logout', AUTH_BODY, async (req, reply) => {
    await auth.deleteSessionByToken(auth.cookieToken(req));
    auth.clearCookie(reply);
    return { ok: true };
  });

  app.post('/reset', AUTH_BODY, async (req, reply) => {
    const ip = clientIp(req, config.proxyHops);
    ipGuard(ip);
    const body = parse(resetBody, req.body);
    const key = deviceKeyOf(body.deviceKey);
    const hash = hashToken(body.token);
    const [row] = await db
      .select({ userId: passwordResets.userId, email: users.email })
      .from(passwordResets)
      .innerJoin(users, eq(users.id, passwordResets.userId))
      .where(and(eq(passwordResets.hash, hash), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())))
      .limit(1);
    if (!row) {
      await ipFail(ip);
      throw new HttpError(400, ZLY_RESET);
    }
    const problem = passwordProblem(body.password, row.email);
    if (problem) throw new HttpError(400, problem);
    const passwordHash = await auth.hashPassword(body.password);

    const user = await db.transaction(async (tx) => {
      const used = await tx
        .update(passwordResets)
        .set({ usedAt: new Date() })
        .where(and(eq(passwordResets.hash, hash), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())))
        .returning({ hash: passwordResets.hash });
      if (!used.length) throw new HttpError(400, ZLY_RESET);
      const [u] = await tx
        .update(users)
        .set({ passwordHash, failedLogins: 0, lockCount: 0, lockUntil: null })
        .where(eq(users.id, row.userId))
        .returning();
      await tx.delete(sessions).where(eq(sessions.userId, row.userId));
      await tx.delete(passwordResets).where(and(eq(passwordResets.userId, row.userId), isNull(passwordResets.usedAt)));
      return u;
    });
    await zapiszDziennik(db, user.id, AKCJE.reset);
    auth.setCookie(reply, await nowaSesja(req, user.id, key));
    return publicUser(user);
  });

  /* ---------------- poniżej: tylko z ważną, podpisaną sesją ---------------- */

  // sesja i podpis sprawdzane w onRequest — przed odczytaniem ciała żądania
  const signed = { onRequest: app.requireUser, ...AUTH_BODY };

  /**
   * Powiadomienia bezpieczeństwa „od ostatniego razu”: nieudane próby logowania i logowania z innych urządzeń od chwili,
   * gdy użytkownik ostatnio potwierdził powiadomienie (POST /bezpieczenstwo/przeczytane), najwyżej z 30 dni.
   * Własne logowanie bieżącej sesji nie jest pokazywane. Liczone z dziennika — udane logowanie ani blokada ich nie zerują.
   */
  app.get('/me', signed, async (req) => {
    const [user] = await db.select().from(users).where(eq(users.id, req.userId)).limit(1);
    if (!user) throw new HttpError(401, 'Nie zalogowano');
    const [sesja] = await db.select({ utworzona: sessions.createdAt }).from(sessions).where(eq(sessions.id, req.sessionId)).limit(1);
    const [potw] = await db
      .select({ kiedy: dziennik.kiedy })
      .from(dziennik)
      .where(and(eq(dziennik.userId, req.userId), eq(dziennik.akcja, AKCJE.powiadomieniePrzeczytane)))
      .orderBy(desc(dziennik.kiedy))
      .limit(1);
    const od = new Date(Math.max(Date.now() - 30 * 86_400_000, potw?.kiedy.getTime() ?? 0));
    const [proby] = await db
      .select({ n: count() })
      .from(dziennik)
      .where(and(eq(dziennik.userId, req.userId), eq(dziennik.akcja, AKCJE.nieudaneLogowanie), gt(dziennik.kiedy, od)));
    const nowe = await db
      .select({ kiedy: dziennik.kiedy, urzadzenie: dziennik.szczegoly })
      .from(dziennik)
      .where(
        and(
          eq(dziennik.userId, req.userId),
          eq(dziennik.akcja, AKCJE.noweUrzadzenie),
          gt(dziennik.kiedy, od),
          sesja ? ne(dziennik.kiedy, sesja.utworzona) : undefined,
        ),
      )
      .orderBy(desc(dziennik.kiedy))
      .limit(10);
    return { ...publicUser(user), bezpieczenstwo: { nieudaneProby: Number(proby?.n ?? 0), noweUrzadzenia: nowe } };
  });

  /** użytkownik przeczytał powiadomienie bezpieczeństwa — kolejne /me pokazuje tylko to, co zdarzy się potem */
  app.post('/bezpieczenstwo/przeczytane', signed, async (req) => {
    await zapiszDziennik(db, req.userId, AKCJE.powiadomieniePrzeczytane);
    return { ok: true };
  });

  app.post('/haslo', signed, async (req) => {
    const ip = clientIp(req, config.proxyHops);
    ipGuard(ip);
    const body = parse(changeBody, req.body);
    const [user] = await db.select().from(users).where(eq(users.id, req.userId)).limit(1);
    if (!user) throw new HttpError(401, 'Nie zalogowano');
    const lock = lockedFor(user);
    if (lock) throw new HttpError(429, `Za dużo nieudanych prób. Spróbuj za ${minuty(lock)} min.`, lock);
    const problem = passwordProblem(body.new, user.email);
    if (problem) throw new HttpError(400, problem);
    return auth.withEmailLock(user.email, async () => {
      const res = await auth.verifyPassword(body.current, user.passwordHash);
      if (!res.ok) {
        await accountFailure(db, user.id);
        await ipFail(ip);
        throw new HttpError(400, 'Obecne hasło jest nieprawidłowe');
      }
      const passwordHash = await auth.hashPassword(body.new);
      await db.update(users).set({ passwordHash, failedLogins: 0 }).where(eq(users.id, user.id));
      const usuniete = await auth.deleteUserSessions(user.id, req.sessionId);
      await db.delete(passwordResets).where(eq(passwordResets.userId, user.id));
      await zapiszDziennik(db, user.id, AKCJE.zmianaHasla, usuniete ? `wylogowano ${usuniete} urządzeń` : '');
      return { ok: true, usuniete };
    });
  });

  app.post('/wyloguj-inne', signed, async (req) => {
    const usuniete = await auth.deleteUserSessions(req.userId, req.sessionId);
    await zapiszDziennik(db, req.userId, AKCJE.wylogowanieInnych, String(usuniete));
    return { usuniete };
  });

  app.get('/sesje', signed, async (req) => {
    const rows = await db
      .select()
      .from(sessions)
      .where(and(eq(sessions.userId, req.userId), gt(sessions.expiresAt, new Date())))
      .orderBy(desc(sessions.lastSeen));
    return rows.map((s) => ({
      id: s.id.slice(0, 16),
      urzadzenie: opisUrzadzenia(s.userAgent),
      utworzona: s.createdAt,
      ostatnio: s.lastSeen,
      biezaca: s.id === req.sessionId,
    }));
  });

  app.delete('/sesje/:id', signed, async (req, reply) => {
    const { id } = parse(z.object({ id: z.string().regex(/^[0-9a-f]{16}$/, 'zły identyfikator') }), req.params);
    const rows = await db
      .delete(sessions)
      .where(and(eq(sessions.userId, req.userId), like(sessions.id, `${id}%`)))
      .returning({ id: sessions.id });
    if (!rows.length) throw new HttpError(404, 'Nie znaleziono sesji');
    if (rows.some((r) => r.id === req.sessionId)) auth.clearCookie(reply);
    await zapiszDziennik(db, req.userId, AKCJE.wylogowanieUrzadzenia);
    return { ok: true };
  });
}
