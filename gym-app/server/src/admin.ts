import crypto from 'node:crypto';
import fs from 'node:fs';
import { Readable } from 'node:stream';
import Fastify, { type FastifyError } from 'fastify';
import { and, count, eq, gt, inArray, isNull, sql } from 'drizzle-orm';
import { z } from 'zod';
import type { DB } from './db/index.js';
import type { PGlite } from '@electric-sql/pglite';
import type { Config } from './config.js';
import { exercises, sessions, users } from './db/schema.js';
import { routineBody, saveRoutine } from './routes/routines.js';
import { AKCJE, Auth, zapiszDziennik } from './lib/auth.js';
import { HttpError, parse } from './lib/http.js';

/**
 * Kanał administracyjny (docs/bezpieczenstwo.md §4): osobny serwer HTTP słuchający wyłącznie na gnieździe unix
 * (ADMIN_SOCKET, chmod 0600). Bez logowania — dostęp ma tylko ten, kto może otworzyć plik gniazda (root / tanq).
 */
export interface AdminOptions {
  db: DB;
  config: Config;
  pglite: PGlite | null;
}

const emailBody = z.object({ email: z.string().trim().toLowerCase().min(3).max(254) });

/** Login konta zakładanego przez administratora: krótka nazwa (a–z, 0–9, . _ -) albo adres e-mail. */
const LOGIN = /^[a-z0-9][a-z0-9._-]{2,31}$/;
const loginSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .refine((v) => LOGIN.test(v) || z.email().safeParse(v).success, 'login: 3–32 znaki (a–z, 0–9, . _ -) albo adres e-mail');

/** Hasło generowane przez serwer: 4 grupy po 4 znaki bez mylących liter (ok. 93 bity), np. Kx7p-2mQa-… */
const ZNAKI = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function noweHaslo(): string {
  const grupy: string[] = [];
  for (let g = 0; g < 4; g++) {
    let s = '';
    for (let i = 0; i < 4; i++) s += ZNAKI[crypto.randomInt(ZNAKI.length)];
    grupy.push(s);
  }
  return grupy.join('-');
}

export async function buildAdminApp(opts: AdminOptions) {
  const { db, config, pglite } = opts;
  const auth = new Auth(db, config);
  const app = Fastify({ logger: false, bodyLimit: 16 * 1024 });

  app.setErrorHandler((err: FastifyError | HttpError, _req, reply) => {
    const status = err.statusCode && err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 500;
    if (status >= 500 && !(err instanceof HttpError)) console.error('[admin]', err);
    reply.status(status).send({ error: status >= 500 ? 'Błąd serwera' : err.message });
  });

  const userByEmail = async (email: string) => {
    const [u] = await db.select({ id: users.id, email: users.email }).from(users).where(eq(users.email, email)).limit(1);
    if (!u) throw new HttpError(404, 'Nie ma konta z tym loginem');
    return u;
  };

  app.post('/zaproszenie', async (req) => {
    const body = parse(z.object({ notatka: z.string().max(200).optional() }), req.body ?? {});
    const { link, wygasa } = await auth.createInvite(body.notatka ?? '');
    return { link, wygasa };
  });

  /** Zakłada konto z wygenerowanym hasłem (pokazywanym tylko raz). Działa niezależnie od trybu REJESTRACJA. */
  app.post('/konto', async (req) => {
    const body = parse(z.object({ login: loginSchema, imie: z.string().trim().min(1).max(60).optional() }), req.body);
    const haslo = noweHaslo();
    const passwordHash = await auth.hashPassword(haslo);
    const [u] = await db
      .insert(users)
      .values({ email: body.login, passwordHash, displayName: body.imie ?? body.login.split('@')[0] })
      .onConflictDoNothing()
      .returning({ id: users.id });
    if (!u) throw new HttpError(409, 'Konto z tym loginem już istnieje');
    await zapiszDziennik(db, u.id, AKCJE.kontoAdmin);
    return { login: body.login, haslo };
  });

  /** Nowe wygenerowane hasło: zdejmuje blokadę konta i wylogowuje wszystkie urządzenia. */
  app.post('/nowe-haslo', async (req) => {
    const u = await userByEmail(parse(emailBody, req.body).email);
    const haslo = noweHaslo();
    const passwordHash = await auth.hashPassword(haslo);
    await db.update(users).set({ passwordHash, failedLogins: 0, lockUntil: null, lockCount: 0 }).where(eq(users.id, u.id));
    const usuniete = await auth.deleteUserSessions(u.id);
    await zapiszDziennik(db, u.id, AKCJE.noweHasloAdmin, String(usuniete));
    return { login: u.email, haslo };
  });

  /** Zmiana wyświetlanego imienia konta. */
  app.post('/imie', async (req) => {
    const body = parse(emailBody.extend({ imie: z.string().trim().min(1).max(60) }), req.body);
    const u = await userByEmail(body.email);
    await db.update(users).set({ displayName: body.imie }).where(eq(users.id, u.id));
    return { ok: true, login: u.email, imie: body.imie };
  });

  /**
   * Nowa rutyna dla konta (np. przeniesiona z innej aplikacji). Ćwiczenia z biblioteki podaje się przez slug,
   * reszta jak w POST /api/routines: { email, rutyna: { name, notes?, exercises: [{ slug, restSeconds?, notes?,
   * supersetGroup?, sets: [{ type?, weightKg?, reps?, repsMax?, durationS?, distanceM? }] }] } }.
   */
  app.post('/rutyna', async (req) => {
    const wejscie = parse(
      emailBody.extend({
        rutyna: routineBody.extend({
          exercises: z.array(routineBody.shape.exercises.element.omit({ exerciseId: true }).extend({ slug: z.string().min(1).max(80) })).max(60),
        }),
      }),
      req.body,
    );
    const u = await userByEmail(wejscie.email);
    const slugi = [...new Set(wejscie.rutyna.exercises.map((e) => e.slug))];
    const wiersze = slugi.length
      ? await db.select({ id: exercises.id, slug: exercises.slug }).from(exercises).where(and(isNull(exercises.userId), inArray(exercises.slug, slugi)))
      : [];
    const idPoSlugu = new Map(wiersze.map((w) => [w.slug!, w.id]));
    const brak = slugi.filter((s) => !idPoSlugu.has(s));
    if (brak.length) throw new HttpError(400, `Nie ma w bibliotece: ${brak.join(', ')}`);
    const { exercises: cw, ...reszta } = wejscie.rutyna;
    const id = await saveRoutine(db, u.id, { ...reszta, exercises: cw.map(({ slug, ...e }) => ({ ...e, exerciseId: idPoSlugu.get(slug)! })) });
    return { ok: true, id, login: u.email, cwiczenia: cw.length };
  });

  app.post('/reset-hasla', async (req) => {
    const u = await userByEmail(parse(emailBody, req.body).email);
    const { link, wygasa } = await auth.createPasswordReset(u.id);
    return { link, wygasa };
  });

  app.post('/wyloguj', async (req) => {
    const u = await userByEmail(parse(emailBody, req.body).email);
    const usuniete = await auth.deleteUserSessions(u.id);
    await zapiszDziennik(db, u.id, AKCJE.wylogowanieAdmin, String(usuniete));
    return { ok: true, usuniete };
  });

  app.post('/usun-konto', async (req) => {
    const u = await userByEmail(parse(emailBody, req.body).email);
    await db.delete(users).where(eq(users.id, u.id));
    await zapiszDziennik(db, null, AKCJE.usuniecieKonta, 'przez administratora');
    return { ok: true };
  });

  app.get('/stan', async () => {
    const [{ konta }] = await db.select({ konta: count() }).from(users);
    const [{ sesje }] = await db.select({ sesje: count() }).from(sessions).where(gt(sessions.expiresAt, new Date()));
    let rozmiarBazy: number | null = null;
    try {
      const r = await db.execute(sql`select pg_database_size(current_database())::bigint as n`);
      rozmiarBazy = Number((r as unknown as { rows: { n: string | number }[] }).rows[0]?.n ?? null);
    } catch {
      if (!config.databaseUrl) rozmiarBazy = katalogRozmiar(config.pgliteDir);
    }
    return { konta: Number(konta), sesje: Number(sesje), rozmiarBazy, wersja: config.wersja, rejestracja: config.rejestracja };
  });

  app.post('/kopia', async (_req, reply) => {
    if (!pglite) throw new HttpError(501, 'Kopia przez gniazdo działa tylko z wbudowaną bazą PGlite (ustawiono DATABASE_URL)');
    const blob = await pglite.dumpDataDir('gzip');
    reply.header('Content-Type', 'application/gzip');
    reply.header('Content-Disposition', 'attachment; filename="tanq-kopia.tar.gz"');
    return reply.send(Readable.fromWeb(blob.stream() as Parameters<typeof Readable.fromWeb>[0]));
  });

  app.setNotFoundHandler((_req, reply) => reply.status(404).send({ error: 'Nie ma takiej trasy' }));
  return app;
}

function katalogRozmiar(dir: string): number | null {
  try {
    let n = 0;
    for (const e of fs.readdirSync(dir, { withFileTypes: true, recursive: true })) {
      if (e.isFile()) n += fs.statSync(`${e.parentPath}/${e.name}`).size;
    }
    return n;
  } catch {
    return null;
  }
}

/** Uruchamia serwer administracyjny na gnieździe unix: stary plik gniazda usuwany, prawa 0600, nigdy TCP. */
export async function listenAdmin(app: Awaited<ReturnType<typeof buildAdminApp>>, socketPath: string) {
  if (!socketPath.startsWith('/') && !socketPath.startsWith('\\\\.\\pipe\\')) throw new Error('ADMIN_SOCKET musi być ścieżką gniazda unix');
  if (!socketPath.startsWith('\\\\.\\pipe\\')) {
    try {
      const st = fs.lstatSync(socketPath);
      if (!st.isSocket()) throw new Error(`${socketPath} istnieje i nie jest gniazdem — nie usuwam`);
      fs.unlinkSync(socketPath); // gniazdo po poprzednim uruchomieniu
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
    }
  }
  const old = process.umask(0o177); // gniazdo od razu bez praw dla grupy i innych
  try {
    await app.listen({ path: socketPath });
  } finally {
    process.umask(old);
  }
  if (!socketPath.startsWith('\\\\.\\pipe\\')) fs.chmodSync(socketPath, 0o600);
}
