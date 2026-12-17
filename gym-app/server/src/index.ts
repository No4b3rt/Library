import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDb } from './db/index.js';
import { buildApp, seedExercises } from './app.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? '0.0.0.0';

const { db, close } = await createDb({ databaseUrl: process.env.DATABASE_URL, pgliteDir: process.env.PGLITE_DIR });
await seedExercises(db);

const app = await buildApp({
  db,
  logger: true,
  secureCookie: process.env.COOKIE_SECURE === 'true',
  staticDir: process.env.STATIC_DIR ?? path.resolve(here, '../../web/dist'),
});

const shutdown = async () => {
  await app.close();
  await close();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

await app.listen({ port, host });
