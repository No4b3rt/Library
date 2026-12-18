import fs from 'node:fs';
import path from 'node:path';
import Fastify, { LogController, type FastifyError, type FastifyReply, type FastifyRequest, type FastifyServerOptions } from 'fastify';
import cookie from '@fastify/cookie';
import fastifyStatic from '@fastify/static';
import { sql } from 'drizzle-orm';
import type { DB } from './db/index.js';
import type { Config } from './config.js';
import { exercises } from './db/schema.js';
import { exerciseLibrary } from './db/exercise-library.js';
import { Auth, signatureValid } from './lib/auth.js';
import { Limits, clientIp, ipKey } from './lib/limity.js';
import { HttpError } from './lib/http.js';
import { authRoutes } from './routes/auth.js';
import { meRoutes } from './routes/me.js';
import { exerciseRoutes } from './routes/exercises.js';
import { routineRoutes } from './routes/routines.js';
import { workoutRoutes } from './routes/workouts.js';
import { statsRoutes } from './routes/stats.js';
import { onboardingRoutes } from './routes/onboarding.js';
import { integrationRoutes } from './routes/integrations.js';
import { Integracje } from './lib/integracje/index.js';
import type { Transport } from './lib/integracje/siec.js';

declare module 'fastify' {
  interface FastifyInstance {
    db: DB;
    config: Config;
    auth: Auth;
    limits: Limits;
    integracje: Integracje;
    /** hook onRequest (przed odczytaniem ciała): ważna sesja + poprawny podpis X-Podpis, inaczej 401; limit zapisów */
    requireUser: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
  interface FastifyRequest {
    userId: string;
    /** SHA-256 tokenu bieżącej sesji */
    sessionId: string;
  }
}

export interface AppOptions {
  db: DB;
  config: Config;
  logger?: FastifyServerOptions['logger'];
  /** do testów: zamiast prawdziwej sieci (Strava/WHOOP); null = brak sieci */
  siec?: Transport | null;
}

/** Rozmiary żądań: globalnie 64 KB, zapis treningu/rutyny 1 MB (BIG_BODY), /api/auth/* 4 KB (AUTH_BODY). */
export const BODY_LIMIT = 64 * 1024;

export const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; " +
  "connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";

const LOCALHOST_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

/**
 * Ścieżki, po których decydujemy o kontrolach (CSRF, limity, no-store): trasa dopasowana przez router (już po
 * zdekodowaniu %xx — „/%61pi/auth/login” trafia w „/api/auth/login”) oraz zdekodowana ścieżka z adresu (gdy żadna
 * trasa nie pasuje). Sam req.url nie wystarcza: to surowy tekst od klienta.
 */
function sciezki(req: FastifyRequest): string[] {
  const raw = req.url.split('?')[0];
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    /* zły zapis %xx — zostaje surowy */
  }
  return [req.routeOptions?.url ?? '', decoded, raw];
}
const czyApi = (req: FastifyRequest) => sciezki(req).some((p) => p.startsWith('/api/'));
const czyAuth = (req: FastifyRequest) => sciezki(req).some((p) => p.startsWith('/api/auth/'));
const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** Komunikaty 4xx dla błędów Fastify (bez szczegółów technicznych). */
const OGOLNE_4XX: Record<number, string> = {
  400: 'Nieprawidłowe żądanie',
  401: 'Nie zalogowano',
  403: 'Brak dostępu',
  404: 'Nie znaleziono',
  405: 'Niedozwolona metoda',
  406: 'Nieobsługiwany format',
  408: 'Za długo trwało wysyłanie żądania',
  411: 'Brak długości żądania',
  413: 'Za duże żądanie',
  414: 'Za długi adres',
  415: 'Nieobsługiwany typ danych',
  429: 'Za dużo żądań — spróbuj za chwilę',
  431: 'Za duże nagłówki żądania',
};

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
  const cfg = opts.config;
  const app = Fastify({
    logger: opts.logger ?? false,
    // bez logowania każdego żądania (adresy, nagłówki); błędy 5xx logujemy sami
    logController: new LogController({ disableRequestLogging: true }),
    bodyLimit: BODY_LIMIT,
    trustProxy: false,
    return503OnClosing: true,
  });
  const auth = new Auth(opts.db, cfg);
  const limits = new Limits();
  app.decorate('db', opts.db);
  app.decorate('config', cfg);
  app.decorate('auth', auth);
  app.decorate('limits', limits);
  const integracje = new Integracje(opts.db, cfg, opts.siec);
  app.decorate('integracje', integracje);
  app.decorateRequest('userId', '');
  app.decorateRequest('sessionId', '');
  await app.register(cookie);

  // sprzątanie co godzinę: wygasłe sesje, linki, stary dziennik (365 dni)
  const cleanupTimer = setInterval(() => {
    auth.cleanup().catch((e) => app.log.error({ err: e }, 'sprzątanie nie powiodło się'));
    integracje.cleanup().catch((e) => app.log.error({ err: e }, 'sprzątanie integracji nie powiodło się'));
  }, 3600_000);
  cleanupTimer.unref();
  app.addHook('onClose', async () => {
    clearInterval(cleanupTimer);
    limits.stop();
  });

  /* ---- CSRF i limit /api/auth/* (onRequest, zanim cokolwiek zostanie odczytane) ---- */
  app.addHook('onRequest', async (req) => {
    if (!czyApi(req)) return;
    const site = req.headers['sec-fetch-site'];
    const badSite = typeof site === 'string' && site !== 'same-origin' && site !== 'none';
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (badSite) throw new HttpError(403, 'Żądanie spoza aplikacji TANQ');
    } else {
      const origin = req.headers.origin;
      const originOk = origin === cfg.origin || (!cfg.https && typeof origin === 'string' && LOCALHOST_ORIGIN.test(origin));
      if (origin !== undefined && !originOk) throw new HttpError(403, 'Żądanie spoza aplikacji TANQ');
      if (badSite) throw new HttpError(403, 'Żądanie spoza aplikacji TANQ');
      if (origin === undefined && cfg.production && WRITE_METHODS.has(req.method)) throw new HttpError(403, 'Żądanie spoza aplikacji TANQ');
    }
    if (czyAuth(req)) {
      const s = limits.authPerIp.hit(ipKey(clientIp(req, cfg.proxyHops)));
      if (s) throw new HttpError(429, 'Za dużo żądań — spróbuj za chwilę', s);
    }
  });

  /* ---- nagłówki bezpieczeństwa na każdej odpowiedzi ---- */
  app.addHook('onSend', async (req, reply, payload) => {
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('X-Frame-Options', 'DENY');
    reply.header('Referrer-Policy', 'same-origin');
    reply.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    reply.header('Content-Security-Policy', CSP);
    reply.header('Cross-Origin-Resource-Policy', 'same-origin');
    reply.header('Cross-Origin-Opener-Policy', 'same-origin');
    reply.header('X-Robots-Tag', 'noindex, nofollow, noarchive');
    if (cfg.https) reply.header('Strict-Transport-Security', 'max-age=31536000');
    if (czyApi(req)) {
      reply.header('Cache-Control', 'no-store');
      reply.header('X-Czas', String(Date.now()));
    } else if (!reply.getHeader('cache-control')) {
      reply.header('Cache-Control', 'no-store');
    }
    return payload;
  });

  app.setErrorHandler((err: FastifyError | HttpError, req, reply) => {
    let status = err.statusCode ?? 500;
    if (!Number.isInteger(status) || status < 400 || status > 599) status = 500;
    if (status >= 500) {
      req.log.error({ err }, 'błąd serwera');
      return reply.status(status === 503 ? 503 : 500).send({ error: 'Błąd serwera' });
    }
    if (err instanceof HttpError && err.retryAfter) reply.header('Retry-After', String(err.retryAfter));
    const exposed = err instanceof HttpError || (err as FastifyError).validation;
    return reply.status(status).send({ error: exposed ? err.message : (OGOLNE_4XX[status] ?? 'Nieprawidłowe żądanie') });
  });

  /* ---- sesja z podpisem urządzenia (onRequest: bez sesji ciało żądania nie jest nawet czytane) ---- */
  app.decorate('requireUser', async (req: FastifyRequest, reply: FastifyReply) => {
    const token = auth.cookieToken(req);
    const s = await auth.readSession(token);
    if (!s || !s.deviceKey || !signatureValid(s.deviceKey, req)) throw new HttpError(401, 'Nie zalogowano');
    req.userId = s.userId;
    req.sessionId = s.id;
    if (await auth.touchSession(s)) auth.setCookie(reply, token!); // przedłuż ciasteczko razem z sesją
    if (WRITE_METHODS.has(req.method)) {
      const w = limits.writes.hit(s.userId);
      if (w) throw new HttpError(429, 'Za dużo zapisów w krótkim czasie — spróbuj za jakiś czas', w);
    }
  });

  app.get('/api/health', async (_req, reply) => {
    try {
      await opts.db.execute(sql`select 1`);
      return { ok: true, wersja: cfg.wersja };
    } catch {
      return reply.status(503).send({ ok: false, wersja: cfg.wersja });
    }
  });

  await app.register(authRoutes, { prefix: '/api/auth' });

  // everything below requires a logged-in user with a signed request — checked before the body is read
  await app.register(
    async (api) => {
      api.addHook('onRequest', app.requireUser);
      await api.register(meRoutes);
      await api.register(exerciseRoutes);
      await api.register(routineRoutes);
      await api.register(workoutRoutes);
      await api.register(statsRoutes);
      await api.register(onboardingRoutes);
      await api.register(integrationRoutes);
    },
    { prefix: '/api' },
  );

  /*
   * Powrót z ekranu zgody Stravy/WHOOP/Dropboxa (przekierowanie z ich strony: bez podpisu urządzenia i bez ciasteczka sesji,
   * dlatego poza /api). Użytkownika wskazuje wyłącznie jednorazowy, krótko ważny `state`. Wynik → /profile.
   */
  app.get('/oauth/:provider/callback', async (req, reply) => {
    const s = limits.authPerIp.hit(ipKey(clientIp(req, cfg.proxyHops)));
    if (s) throw new HttpError(429, 'Za dużo żądań — spróbuj za chwilę', s);
    const provider = (req.params as { provider?: string }).provider;
    if (provider !== 'strava' && provider !== 'whoop' && provider !== 'dropbox') return reply.status(404).send({ error: 'Nie znaleziono' });
    const q = (req.query ?? {}) as Record<string, unknown>;
    const tekst = (k: string) => (typeof q[k] === 'string' ? (q[k] as string) : undefined);
    const wynik = await integracje.callback(provider, { code: tekst('code'), state: tekst('state'), scope: tekst('scope'), error: tekst('error') });
    reply.header('Referrer-Policy', 'no-referrer');
    return reply.redirect(`/profile?integracja=${provider}&wynik=${wynik}`, 303);
  });

  if (cfg.staticDir && fs.existsSync(path.join(cfg.staticDir, 'index.html'))) {
    await app.register(fastifyStatic, {
      root: path.resolve(cfg.staticDir),
      cacheControl: false,
      dotfiles: 'deny',
      setHeaders: (reply, filePath) => {
        const rel = path.relative(path.resolve(cfg.staticDir), filePath).split(path.sep).join('/');
        // assets/ have hashed names; exercise pictures and 3D loops change rarely (a day, then revalidate)
        const cache = rel.startsWith('assets/') ? 'public, max-age=31536000, immutable'
          : rel.startsWith('anim/') || rel.startsWith('exercises/') ? 'public, max-age=86400' : 'no-store';
        reply.header('Cache-Control', cache);
      },
    });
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
