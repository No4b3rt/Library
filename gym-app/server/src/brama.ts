/**
 * tanq-brama — jedyna droga TANQ do internetu (osobna usługa, osobny użytkownik). Sama aplikacja TANQ nie ma sieci
 * (IPAddressDeny=any + tanq-zapora); do Stravy, WHOOP i Dropboxa pyta bramę przez gniazdo unix. Brama przepuszcza wyłącznie
 * HTTPS do hostów z listy DOZWOLONE_HOSTY, bez przekierowań, z limitem czasu i rozmiaru, nie zna bazy ani pieprzu.
 *   BRAMA_SOCKET=/run/tanq-brama/brama.sock node dist/brama.js
 */
import fs from 'node:fs';
import http from 'node:http';
import { BladSieci, transportBezposredni, type ZapytanieHttp } from './lib/integracje/siec.js';

const SOCKET = process.env.BRAMA_SOCKET || '/run/tanq-brama/brama.sock';
const MAKS_ZAPYTANIE = 256 * 1024;
const METODY = new Set(['GET', 'POST', 'DELETE']);
/** równoległych zapytań naraz (ochrona przed zalaniem) */
const MAKS_RAZEM = 8;
let trwa = 0;

function odpowiedz(res: http.ServerResponse, kod: number, o: unknown) {
  const b = JSON.stringify(o);
  res.writeHead(kod, { 'content-type': 'application/json', 'content-length': Buffer.byteLength(b) });
  res.end(b);
}

function poprawne(o: unknown): ZapytanieHttp | null {
  if (!o || typeof o !== 'object') return null;
  const z = o as Record<string, unknown>;
  if (typeof z.url !== 'string' || typeof z.method !== 'string' || !METODY.has(z.method)) return null;
  if (z.body !== undefined && typeof z.body !== 'string') return null;
  const headers: Record<string, string> = {};
  if (z.headers !== undefined) {
    if (!z.headers || typeof z.headers !== 'object') return null;
    for (const [k, v] of Object.entries(z.headers as Record<string, unknown>)) {
      const kl = k.toLowerCase();
      if (typeof v !== 'string' || !/^[a-z-]{1,40}$/.test(kl) || !['authorization', 'accept', 'content-type', 'dropbox-api-arg'].includes(kl) || /[\r\n]/.test(v)) return null;
      headers[kl] = v;
    }
  }
  return { url: z.url, method: z.method as ZapytanieHttp['method'], headers, body: z.body as string | undefined };
}

const serwer = http.createServer((req, res) => {
  if (req.method !== 'POST' || req.url !== '/zadanie') return odpowiedz(res, 404, { blad: 'nie ma' });
  if (trwa >= MAKS_RAZEM) return odpowiedz(res, 503, { blad: 'brama zajęta' });
  const czesci: Buffer[] = [];
  let dl = 0;
  req.on('data', (c: Buffer) => {
    dl += c.length;
    if (dl > MAKS_ZAPYTANIE) req.destroy();
    else czesci.push(c);
  });
  req.on('end', async () => {
    let z: ZapytanieHttp | null = null;
    try {
      z = poprawne(JSON.parse(Buffer.concat(czesci).toString('utf8')));
    } catch {
      /* niżej */
    }
    if (!z) return odpowiedz(res, 400, { blad: 'złe zapytanie' });
    trwa++;
    try {
      const r = await transportBezposredni(z);
      odpowiedz(res, 200, r);
    } catch (e) {
      const host = (() => {
        try {
          return new URL(z!.url).hostname;
        } catch {
          return '?';
        }
      })();
      console.error(`[brama] ${z.method} ${host}: ${(e as Error).message}`);
      odpowiedz(res, 502, { blad: e instanceof BladSieci ? e.message : 'brak połączenia' });
    } finally {
      trwa--;
    }
  });
});
serwer.requestTimeout = 30_000;
serwer.headersTimeout = 10_000;

if (fs.existsSync(SOCKET)) fs.unlinkSync(SOCKET);
serwer.listen(SOCKET, () => {
  // grupa tanq-brama (do niej należy usługa tanq) może się łączyć, nikt inny
  fs.chmodSync(SOCKET, 0o660);
  console.log(`[brama] nasłuch: ${SOCKET}`);
});
for (const s of ['SIGTERM', 'SIGINT'] as const) process.on(s, () => serwer.close(() => process.exit(0)));
