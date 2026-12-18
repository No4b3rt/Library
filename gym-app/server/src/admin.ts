import crypto from 'node:crypto';
import fs from 'node:fs';
import { Readable } from 'node:stream';
import Fastify, { type FastifyError } from 'fastify';
import { and, count, desc, eq, gt, inArray, isNull, sql } from 'drizzle-orm';
import { z } from 'zod';
import type { DB } from './db/index.js';
import type { PGlite } from '@electric-sql/pglite';
import type { Config } from './config.js';
import { exercises, routineExercises, routines, sessions, users, workouts } from './db/schema.js';
import type { Integracje } from './lib/integracje/index.js';
import { routineBody, saveRoutine } from './routes/routines.js';
import { saveWorkout, workoutBody } from './routes/workouts.js';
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
  /** integracje działającej aplikacji (te same tokeny i brama) — do ponownego wysłania treningów */
  integracje?: Integracje;
}

const emailBody = z.object({ email: z.string().trim().toLowerCase().min(3).max(254) });

/** trening do importu: jak POST /api/workouts, ale ćwiczenia po slugu (pełna kontrola przez workoutBody po zamianie) */
const treningZSlugami = z.object({
  name: z.string(),
  notes: z.string().optional(),
  startedAt: z.string(),
  endedAt: z.string(),
  exercises: z.array(z.object({ slug: z.string().min(1).max(80) }).passthrough()).min(1).max(60),
});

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

  /** id ćwiczeń z biblioteki po slugach; 400 z listą nieznanych */
  const cwiczeniaPoSlugu = async (lista: string[]) => {
    const slugi = [...new Set(lista)];
    const wiersze = slugi.length
      ? await db.select({ id: exercises.id, slug: exercises.slug }).from(exercises).where(and(isNull(exercises.userId), inArray(exercises.slug, slugi)))
      : [];
    const mapa = new Map(wiersze.map((w) => [w.slug!, w.id]));
    const brak = slugi.filter((s) => !mapa.has(s));
    if (brak.length) throw new HttpError(400, `Nie ma w bibliotece: ${brak.join(', ')}`);
    return mapa;
  };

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
   * supersetGroup?, sets: [{ type?, weightKg?, reps?, repsMax?, durationS?, distanceM? }] }] }, zastap? }.
   * zastap = nazwa istniejącej rutyny tego konta, którą nadpisać (ta sama rutyna, nowa treść); bez niego powstaje nowa.
   */
  app.post('/rutyna', async (req) => {
    const wejscie = parse(
      emailBody.extend({
        zastap: z.string().trim().min(1).max(80).optional(),
        rutyna: routineBody.extend({
          exercises: z.array(routineBody.shape.exercises.element.omit({ exerciseId: true }).extend({ slug: z.string().min(1).max(80) })).max(60),
        }),
      }),
      req.body,
    );
    const u = await userByEmail(wejscie.email);
    const idPoSlugu = await cwiczeniaPoSlugu(wejscie.rutyna.exercises.map((e) => e.slug));
    const { exercises: cw, ...reszta } = wejscie.rutyna;
    let stara: string | undefined;
    if (wejscie.zastap) {
      const r = await db.select({ id: routines.id }).from(routines).where(and(eq(routines.userId, u.id), eq(routines.name, wejscie.zastap)));
      if (r.length !== 1) throw new HttpError(r.length ? 409 : 404, r.length ? `Kilka rutyn o nazwie „${wejscie.zastap}”` : `Nie ma rutyny „${wejscie.zastap}”`);
      stara = r[0].id;
    }
    const id = await saveRoutine(db, u.id, { ...reszta, exercises: cw.map(({ slug, ...e }) => ({ ...e, exerciseId: idPoSlugu.get(slug)! })) }, stara);
    return { ok: true, id, login: u.email, cwiczenia: cw.length };
  });

  /**
   * Ostatnie treningi konta (domyślnie 1) jeszcze raz do Dropboxa (plik dla tapiriik → Strava): { email, ile? }.
   * Np. trening zapisany zanim konto połączono z Dropboxem.
   */
  app.post('/dropbox', async (req) => {
    const wejscie = parse(emailBody.extend({ ile: z.number().int().min(1).max(20).default(1) }), req.body);
    if (!opts.integracje) throw new HttpError(503, 'Integracje niedostępne');
    const u = await userByEmail(wejscie.email);
    const lista = await db.select({ id: workouts.id, name: workouts.name }).from(workouts).where(eq(workouts.userId, u.id)).orderBy(desc(workouts.startedAt)).limit(wejscie.ile);
    if (!lista.length) throw new HttpError(404, 'Konto nie ma treningów');
    const wyniki = [];
    for (const w of lista) {
      try {
        wyniki.push({ trening: w.name, ...(await opts.integracje.wyslijDoDropboxa(u.id, w.id)) });
      } catch (e) {
        wyniki.push({ trening: w.name, status: 'error', blad: (e as Error).message });
      }
    }
    return { ok: wyniki.every((x) => x.status === 'ok'), wyniki };
  });

  /**
   * Superseria w istniejącej rutynie konta: { email, rutyna: nazwa, slugi?: [slug, slug, …] }.
   * Ćwiczenia o podanych slugach (sąsiednie w rutynie, co najmniej 2) dostają wspólną nową grupę; reszta rutyny
   * bez zmian. slugi: [] rozłącza wszystkie superserie, a bez slugi tylko pokazuje rutynę (kolejność, slug, grupa).
   */
  app.post('/superseria', async (req) => {
    const wejscie = parse(
      emailBody.extend({ rutyna: z.string().trim().min(1).max(80), slugi: z.array(z.string().min(1).max(80)).max(60).optional() }),
      req.body,
    );
    const u = await userByEmail(wejscie.email);
    const r = await db.select({ id: routines.id }).from(routines).where(and(eq(routines.userId, u.id), eq(routines.name, wejscie.rutyna)));
    if (r.length !== 1) throw new HttpError(r.length ? 409 : 404, r.length ? `Kilka rutyn o nazwie „${wejscie.rutyna}”` : `Nie ma rutyny „${wejscie.rutyna}”`);
    const pokaz = () =>
      db
        .select({ id: routineExercises.id, position: routineExercises.position, slug: exercises.slug, supersetGroup: routineExercises.supersetGroup })
        .from(routineExercises)
        .innerJoin(exercises, eq(routineExercises.exerciseId, exercises.id))
        .where(eq(routineExercises.routineId, r[0].id))
        .orderBy(routineExercises.position);
    let lista = await pokaz();
    if (wejscie.slugi) {
      if (wejscie.slugi.length === 0) {
        await db.update(routineExercises).set({ supersetGroup: null }).where(eq(routineExercises.routineId, r[0].id));
      } else {
        if (wejscie.slugi.length < 2) throw new HttpError(400, 'Superseria to co najmniej 2 ćwiczenia');
        const idx = wejscie.slugi.map((s) => lista.findIndex((e) => e.slug === s));
        const brak = wejscie.slugi.filter((_, i) => idx[i] < 0);
        if (brak.length) throw new HttpError(400, `Nie ma w tej rutynie: ${brak.join(', ')}`);
        const pos = [...idx].sort((a, b) => a - b);
        if (new Set(pos).size !== pos.length || pos.some((p, i) => i > 0 && p !== pos[i - 1] + 1)) {
          throw new HttpError(400, 'Ćwiczenia superserii muszą stać w rutynie jedno po drugim');
        }
        const grupa = Math.max(0, ...lista.map((e) => e.supersetGroup ?? 0)) + 1;
        await db.update(routineExercises).set({ supersetGroup: grupa }).where(inArray(routineExercises.id, pos.map((p) => lista[p].id)));
      }
      lista = await pokaz();
    }
    return { ok: true, rutyna: wejscie.rutyna, cwiczenia: lista.map((e) => ({ slug: e.slug, superseria: e.supersetGroup })) };
  });

  /**
   * Zakończony trening z przeszłości (np. przeniesiony z innej aplikacji) — daje kolumnę „Poprzednio”, historię i rekordy.
   * { email, trening: { name, notes?, startedAt, endedAt, exercises: [{ slug, notes?, supersetGroup?,
   * sets: [{ type?, weightKg?, reps?, durationS?, distanceM?, rpe?, completed? }] }] } }
   */
  app.post('/trening', async (req) => {
    const wejscie = parse(emailBody.extend({ trening: treningZSlugami }), req.body);
    const u = await userByEmail(wejscie.email);
    const idPoSlugu = await cwiczeniaPoSlugu(wejscie.trening.exercises.map((e) => e.slug));
    const { exercises: cw, ...reszta } = wejscie.trening;
    const dane = parse(workoutBody, { ...reszta, routineId: null, exercises: cw.map(({ slug, ...e }) => ({ ...e, exerciseId: idPoSlugu.get(slug)! })) });
    const id = await saveWorkout(db, u.id, dane);
    return { ok: true, id, login: u.email, cwiczenia: cw.length };
  });

  /**
   * Poprawka czasu zapisanego treningu (np. przeniesionego z przybliżoną datą): { email, id, startedAt, endedAt }.
   * Samo { email } pokazuje 20 ostatnich treningów z id i czasem.
   */
  app.post('/czas', async (req) => {
    const wejscie = parse(
      emailBody.extend({ id: z.uuid().optional(), startedAt: z.iso.datetime({ offset: true }).optional(), endedAt: z.iso.datetime({ offset: true }).optional() }),
      req.body,
    );
    const u = await userByEmail(wejscie.email);
    const pola = { id: workouts.id, nazwa: workouts.name, start: workouts.startedAt, koniec: workouts.endedAt };
    if (!wejscie.id) return { treningi: await db.select(pola).from(workouts).where(eq(workouts.userId, u.id)).orderBy(desc(workouts.startedAt)).limit(20) };
    if (!wejscie.startedAt || !wejscie.endedAt) throw new HttpError(400, 'Podaj początek i koniec treningu');
    const startedAt = new Date(wejscie.startedAt);
    const endedAt = new Date(wejscie.endedAt);
    const trwa = endedAt.getTime() - startedAt.getTime();
    if (trwa <= 0 || trwa > 24 * 3600_000 || endedAt.getTime() > Date.now()) throw new HttpError(400, 'Zły czas: koniec po początku, najwyżej 24 h, nie w przyszłości');
    const gdzie = and(eq(workouts.id, wejscie.id), eq(workouts.userId, u.id));
    const [bylo] = await db.select(pola).from(workouts).where(gdzie);
    if (!bylo) throw new HttpError(404, 'Nie ma takiego treningu na tym koncie');
    const [jest] = await db.update(workouts).set({ startedAt, endedAt }).where(gdzie).returning(pola);
    return { ok: true, bylo, jest };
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
