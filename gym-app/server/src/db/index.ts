import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { PGlite } from '@electric-sql/pglite';
import * as schema from './schema.js';

export type DB = NodePgDatabase<typeof schema>;

export interface DbHandle {
  db: DB;
  close: () => Promise<void>;
  /** klient PGlite (do zrzutu kopii) albo null przy zewnętrznym Postgresie (DATABASE_URL) */
  pglite: PGlite | null;
}

const migrationsFolder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../drizzle');

/** Czy proces o tym PID jeszcze żyje (EPERM = żyje, ale należy do kogoś innego). */
function pidAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'EPERM';
  }
}

/** Identyfikator bieżącego uruchomienia systemu (Linux) — PID z poprzedniego uruchomienia nic nie znaczy. */
function bootId(): string {
  try {
    return fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim();
  } catch {
    return '';
  }
}

/**
 * PGlite nie znosi dwóch procesów piszących do jednego katalogu — blokada `<dir>.lock` z PID-em (i boot_id na Linuksie).
 * Blokada po martwym procesie albo z poprzedniego uruchomienia systemu (twardy restart serwera: ten sam PID ma już
 * zupełnie inny proces) jest przejmowana. Zwraca funkcję zwalniającą.
 */
export function lockDataDir(dir: string): () => void {
  const lockPath = path.resolve(dir).replace(/[\\/]+$/, '') + '.lock';
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      fs.writeFileSync(lockPath, `${process.pid}\n${bootId()}\n`, { flag: 'wx', mode: 0o600 });
      return () => {
        try {
          if (fs.readFileSync(lockPath, 'utf8').split('\n')[0].trim() === String(process.pid)) fs.unlinkSync(lockPath);
        } catch {
          /* już nie ma */
        }
      };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
      let pid = NaN;
      let boot = '';
      try {
        const [p, b] = fs.readFileSync(lockPath, 'utf8').split('\n');
        pid = Number(p.trim());
        boot = (b ?? '').trim();
      } catch {
        /* zniknęła w międzyczasie — próbujemy jeszcze raz */
        continue;
      }
      const terazBoot = bootId();
      const zTegoUruchomienia = !boot || !terazBoot || boot === terazBoot;
      if (zTegoUruchomienia && pidAlive(pid)) throw new Error(`Baza ${dir} jest już otwarta przez proces ${pid} (blokada ${lockPath})`);
      console.warn(`[baza] przejmuję blokadę po zakończonym procesie ${Number.isNaN(pid) ? '?' : pid}`);
      try {
        fs.unlinkSync(lockPath);
      } catch {
        /* ktoś inny ją usunął */
      }
    }
  }
  throw new Error(`Nie udało się założyć blokady ${lockPath}`);
}

/**
 * DATABASE_URL set → real PostgreSQL (production / shared server).
 * Otherwise → embedded PGlite (Postgres in WASM) stored in PGLITE_DIR, or in memory for 'memory://'.
 */
export async function createDb(opts: { databaseUrl?: string; pgliteDir?: string } = {}): Promise<DbHandle> {
  if (opts.databaseUrl) {
    const { drizzle } = await import('drizzle-orm/node-postgres');
    const { migrate } = await import('drizzle-orm/node-postgres/migrator');
    const pg = await import('pg');
    const pool = new pg.default.Pool({ connectionString: opts.databaseUrl });
    try {
      const db = drizzle(pool, { schema });
      await migrate(db, { migrationsFolder });
      return { db, close: () => pool.end(), pglite: null };
    } catch (e) {
      await pool.end().catch(() => {});
      throw e;
    }
  }

  const { PGlite } = await import('@electric-sql/pglite');
  const { drizzle } = await import('drizzle-orm/pglite');
  const { migrate } = await import('drizzle-orm/pglite/migrator');
  const dir = opts.pgliteDir ?? './data/pglite';
  let release = () => {};
  if (!dir.startsWith('memory://')) {
    fs.mkdirSync(path.dirname(path.resolve(dir)), { recursive: true });
    release = lockDataDir(dir);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  }
  let client: PGlite | null = null;
  try {
    // Mniej pamięci na współdzielonym serwerze (2 GB): domyślne shared_buffers=128MB dawało ~450 MB RSS,
    // z 16MB ~290 MB. Parametry startowe PGlite + nasze nadpisania (wersja PGlite przypięta w package.json).
    client = new PGlite(dir, {
      initialMemory: 128 * 1024 * 1024,
      startParams: [
        ...PGlite.defaultStartParams,
        '-c', 'shared_buffers=16MB',
        '-c', 'work_mem=2MB',
        '-c', 'maintenance_work_mem=16MB',
        '-c', 'temp_buffers=2MB',
      ],
    });
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder });
    const c = client;
    let closed = false;
    return {
      db: db as unknown as DB,
      pglite: c,
      close: async () => {
        if (closed) return;
        closed = true;
        try {
          await c.close();
        } finally {
          release();
        }
      },
    };
  } catch (e) {
    await client?.close().catch(() => {});
    release();
    throw e;
  }
}
