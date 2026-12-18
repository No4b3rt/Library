import type { FastifyInstance } from 'fastify';
import { ConfigError, loadConfig, type Config } from './config.js';
import { createDb, type DbHandle } from './db/index.js';
import { buildApp, seedExercises } from './app.js';
import { buildAdminApp, listenAdmin } from './admin.js';

process.on('unhandledRejection', (e) => console.error('[unhandled]', e));
process.on('uncaughtException', (e) => console.error('[uncaught]', e));

let cfg: Config;
try {
  cfg = loadConfig();
} catch (e) {
  console.error(e instanceof ConfigError ? e.message : e);
  process.exit(1);
}
if (!cfg.pepper) console.warn('[uwaga] PASSWORD_PEPPER nie ustawiony — hasła bez sekretu serwera (tylko do pracy lokalnej)');
if (process.env.COOKIE_SECURE) console.warn('[uwaga] COOKIE_SECURE nie jest już używane — Secure wynika z BASE_URL (https://)');
if (cfg.render && !cfg.proxyHops) {
  console.warn(
    '[uwaga] Render: TRUST_PROXY_HOPS nie ustawione — wszyscy klienci mają adres proxy platformy, więc limity prób na adres są wspólne ' +
      '(ustaw TRUST_PROXY_HOPS w ustawieniach usługi, gdy wiesz, ilu pośredników dopisuje X-Forwarded-For)',
  );
}

let app: FastifyInstance | null = null;
let admin: FastifyInstance | null = null;
let stopping = false;

// baza otwierana od razu, a SIGTERM obsługiwany już teraz: zamknięcie w trakcie migracji czeka na ich koniec i zwalnia blokadę
const dbReady: Promise<DbHandle> = createDb({ databaseUrl: cfg.databaseUrl, pgliteDir: cfg.pgliteDir });

async function shutdown(signal: string) {
  if (stopping) return;
  stopping = true;
  console.log(`[tanq] ${signal} — zamykam`);
  try {
    await admin?.close();
    await app?.close();
  } catch (e) {
    console.error('[tanq] błąd przy zamykaniu serwera', e);
  }
  try {
    const h = await dbReady.catch(() => null);
    await h?.close();
  } catch (e) {
    console.error('[tanq] błąd przy zamykaniu bazy', e);
  }
  process.exit(0);
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

async function main() {
  const handle = await dbReady;
  if (stopping) return; // shutdown() już zamyka bazę i kończy proces
  await seedExercises(handle.db);

  app = await buildApp({
    db: handle.db,
    config: cfg,
    logger: {
      level: process.env.LOG_LEVEL || 'info',
      redact: {
        paths: [
          'req.headers.cookie',
          'req.headers["x-podpis"]',
          'req.headers["cf-connecting-ip"]',
          'req.headers.authorization',
          'res.headers["set-cookie"]',
          'headers.cookie',
          'headers["x-podpis"]',
          'headers["cf-connecting-ip"]',
        ],
        censor: '[ukryte]',
      },
    },
  });
  if (stopping) return;

  if (cfg.adminSocket) {
    admin = await buildAdminApp({ db: handle.db, config: cfg, pglite: handle.pglite, integracje: app.integracje });
    await listenAdmin(admin, cfg.adminSocket);
    console.log(`[tanq] gniazdo administracyjne: ${cfg.adminSocket}`);
  }

  await app.listen({ port: cfg.port, host: cfg.host });
  const a = app;
  setTimeout(() => void a.auth.cleanup().catch((e) => console.error('[sprzątanie]', e)), 60_000).unref();
  console.log(`[tanq] ${cfg.wersja}: ${cfg.baseUrl} (nasłuch ${cfg.host}:${cfg.port}, rejestracja: ${cfg.rejestracja})`);
}

main().catch(async (e) => {
  console.error('[tanq] start nieudany:', e);
  try {
    await admin?.close();
    await app?.close();
    const h = await dbReady.catch(() => null);
    await h?.close();
  } catch {
    /* i tak kończymy */
  }
  process.exit(1);
});
