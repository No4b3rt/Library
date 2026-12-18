import http from 'node:http';

/** Jedyne adresy, z którymi TANQ rozmawia w internecie (sprawdza to też brama). */
export const DOZWOLONE_HOSTY = ['www.strava.com', 'api.prod.whoop.com', 'api.dropboxapi.com', 'content.dropboxapi.com'] as const;

export interface ZapytanieHttp {
  url: string;
  method: 'GET' | 'POST' | 'DELETE';
  headers?: Record<string, string>;
  body?: string;
}
export interface OdpowiedzHttp {
  status: number;
  body: string;
}
export type Transport = (z: ZapytanieHttp) => Promise<OdpowiedzHttp>;

export const MAKS_ODPOWIEDZ = 1024 * 1024;
export const LIMIT_CZASU_MS = 15_000;

export class BladSieci extends Error {}

/** Sprawdza adres: tylko https, tylko dozwolony host, bez użytkownika/hasła i portu. */
export function sprawdzAdres(url: string): URL {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    throw new BladSieci('zły adres');
  }
  if (u.protocol !== 'https:' || u.username || u.password || u.port || !(DOZWOLONE_HOSTY as readonly string[]).includes(u.hostname)) {
    throw new BladSieci(`adres spoza listy: ${u.hostname}`);
  }
  return u;
}

/** Wprost przez fetch (dev, brama). Bez przekierowań, z limitem czasu i rozmiaru odpowiedzi. */
export const transportBezposredni: Transport = async (z) => {
  sprawdzAdres(z.url);
  const res = await fetch(z.url, {
    method: z.method,
    headers: z.headers,
    body: z.body,
    redirect: 'manual',
    signal: AbortSignal.timeout(LIMIT_CZASU_MS),
  });
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAKS_ODPOWIEDZ) throw new BladSieci('za duża odpowiedź');
  return { status: res.status, body: buf.toString('utf8') };
};

/** Przez gniazdo unix bramy (produkcja): TANQ sam nie ma dostępu do sieci. */
export function transportBrama(socketPath: string): Transport {
  return (z) => {
    sprawdzAdres(z.url);
    const dane = Buffer.from(JSON.stringify(z));
    return new Promise<OdpowiedzHttp>((resolve, reject) => {
      const req = http.request(
        { socketPath, path: '/zadanie', method: 'POST', headers: { 'content-type': 'application/json', 'content-length': dane.length }, timeout: LIMIT_CZASU_MS + 5000 },
        (res) => {
          const czesci: Buffer[] = [];
          let dl = 0;
          res.on('data', (c: Buffer) => {
            dl += c.length;
            if (dl > MAKS_ODPOWIEDZ * 2) req.destroy(new BladSieci('za duża odpowiedź bramy'));
            else czesci.push(c);
          });
          res.on('end', () => {
            try {
              const o = JSON.parse(Buffer.concat(czesci).toString('utf8')) as Partial<OdpowiedzHttp> & { blad?: string };
              if (res.statusCode !== 200 || typeof o.status !== 'number') return reject(new BladSieci(o.blad || `brama: ${res.statusCode}`));
              resolve({ status: o.status, body: String(o.body ?? '') });
            } catch {
              reject(new BladSieci('brama: zła odpowiedź'));
            }
          });
        },
      );
      req.on('timeout', () => req.destroy(new BladSieci('brama: za długo')));
      req.on('error', (e) => reject(e instanceof BladSieci ? e : new BladSieci('brama niedostępna')));
      req.end(dane);
    });
  };
}

/** Transport wg konfiguracji: brama, w dev wprost, w produkcji bez bramy — brak sieci. */
export function wybierzTransport(cfg: { production: boolean; bramaSocket?: string }): Transport | null {
  if (cfg.bramaSocket) return transportBrama(cfg.bramaSocket);
  return cfg.production ? null : transportBezposredni;
}
