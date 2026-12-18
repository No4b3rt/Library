/**
 * Sprawdzenie kopii bazy: `node dist/kopia-sprawdz.js < kopia.tar.gz`
 * Czyta zrzut PGlite (dumpDataDir('gzip')) ze stdin, ładuje go do bazy w pamięci i wypisuje liczby wierszy jako JSON.
 * Kod wyjścia 1, gdy zrzut jest pusty, uszkodzony albo nie ma w nim tabel aplikacji.
 */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

export interface WynikKopii {
  users: number;
  workouts: number;
  routines: number;
}

export async function sprawdzKopie(dump: Buffer): Promise<WynikKopii> {
  if (dump.length < 100) throw new Error('Pusty albo za krótki zrzut');
  if (dump[0] !== 0x1f || dump[1] !== 0x8b) throw new Error('To nie jest plik gzip');
  const pg = new PGlite({ loadDataDir: new Blob([new Uint8Array(dump)]) });
  try {
    await pg.waitReady;
    const ile = async (tabela: 'users' | 'workouts' | 'routines') =>
      Number((await pg.query<{ n: number }>(`select count(*)::int as n from ${tabela}`)).rows[0].n);
    return { users: await ile('users'), workouts: await ile('workouts'), routines: await ile('routines') };
  } finally {
    await pg.close().catch(() => {});
  }
}

async function czytajStdin(): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c as Buffer);
  return Buffer.concat(chunks);
}

/** uruchomiony bezpośrednio? import.meta.url ma już rozwinięte dowiązania (/opt/tanq/app → releases/<sha7>), argv[1] nie */
function uruchomionyBezposrednio(): boolean {
  if (!process.argv[1]) return false;
  try {
    return import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href;
  } catch {
    return import.meta.url === pathToFileURL(process.argv[1]).href;
  }
}

if (uruchomionyBezposrednio()) {
  try {
    const wynik = await sprawdzKopie(await czytajStdin());
    console.log(JSON.stringify(wynik));
    process.exit(0);
  } catch (e) {
    console.error('[kopia-sprawdz] kopia nieprawidłowa:', (e as Error).message);
    process.exit(1);
  }
}
