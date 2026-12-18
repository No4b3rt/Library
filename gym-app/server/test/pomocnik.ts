import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { loadConfig, type Config } from '../src/config.js';
import { createDb, type DbHandle } from '../src/db/index.js';
import { buildApp, seedExercises } from '../src/app.js';
import type { Transport } from '../src/lib/integracje/siec.js';

export type Method = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS';

/** jeden pieprz na proces — wszystkie aplikacje testowe na wspólnej bazie liczą te same hashe */
export const TEST_PEPPER = crypto.randomBytes(32).toString('hex');

/** Konfiguracja testowa: domyślnie dev (http://localhost:5173), z pieprzem, rejestracja otwarta, bez statyki. */
export function testConfig(env: Record<string, string | undefined> = {}): Config {
  return loadConfig({
    PASSWORD_PEPPER: TEST_PEPPER,
    STATIC_DIR: '/nie-ma-takiego-katalogu',
    REJESTRACJA: 'otwarta',
    ...env,
  });
}

let shared: Promise<DbHandle> | null = null;
/** Jedna baza w pamięci na plik testów (migracje + biblioteka ćwiczeń). */
export function sharedDb(): Promise<DbHandle> {
  shared ??= (async () => {
    const h = await createDb({ databaseUrl: process.env.TEST_DATABASE_URL, pgliteDir: 'memory://' });
    await seedExercises(h.db);
    return h;
  })();
  return shared;
}

/** Klucz urządzenia jak w przeglądarce: ECDSA P-256, podpis IEEE-P1363 z `${ts}|${METODA}|${ścieżka}`. */
export function newDevice() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const j = publicKey.export({ format: 'jwk' });
  return {
    jwk: { kty: 'EC', crv: 'P-256', x: j.x!, y: j.y! },
    sign(method: string, url: string, ts = Date.now()) {
      const sig = crypto.sign('sha256', Buffer.from(`${ts}|${method}|${url}`), { key: privateKey, dsaEncoding: 'ieee-p1363' });
      return `${ts}.${sig.toString('base64url')}`;
    },
  };
}
export type Device = ReturnType<typeof newDevice>;

export interface CallOptions {
  headers?: Record<string, string>;
  /** adres, z którego „przyszło” połączenie (domyślnie 127.0.0.1 jak w inject) */
  remoteAddress?: string;
  /** false = bez nagłówka X-Podpis; funkcja = własny podpis */
  sign?: false | ((method: string, url: string) => string);
  /** false = bez nagłówka Origin */
  origin?: false | string;
}

/** Klient testowy: trzyma ciasteczko i klucz urządzenia, podpisuje każde żądanie, wysyła Origin aplikacji. */
export class Client {
  cookie = '';
  device: Device = newDevice();

  constructor(
    public app: FastifyInstance,
    public opts: { origin: string; remoteAddress?: string; userAgent?: string } = { origin: 'http://localhost:5173' },
  ) {}

  async call(method: Method, url: string, payload?: unknown, o: CallOptions = {}) {
    const headers: Record<string, string> = { ...(this.opts.userAgent ? { 'user-agent': this.opts.userAgent } : {}) };
    if (o.origin !== false && method !== 'GET' && method !== 'HEAD') headers.origin = o.origin ?? this.opts.origin;
    if (this.cookie) headers.cookie = this.cookie;
    if (o.sign !== false) headers['x-podpis'] = o.sign ? o.sign(method, url) : this.device.sign(method, url);
    Object.assign(headers, o.headers);
    const res = await this.app.inject({
      method,
      url,
      headers,
      remoteAddress: o.remoteAddress ?? this.opts.remoteAddress,
      ...(payload !== undefined ? { payload: payload as object } : {}),
    });
    const sc = res.cookies.find((c) => c.name === '__Host-tanq' || c.name === 'tanq_session');
    if (sc) this.cookie = sc.value ? `${sc.name}=${sc.value}` : '';
    let body: any = null;
    try {
      body = res.body ? res.json() : null;
    } catch {
      body = res.body;
    }
    return { status: res.statusCode, body, res };
  }

  /** nowe „urządzenie” (nowy klucz) przy każdym logowaniu, jak w przeglądarce */
  login(email: string, password: string, o: CallOptions = {}) {
    this.device = newDevice();
    return this.call('POST', '/api/auth/login', { email, password, deviceKey: this.device.jwk }, o);
  }

  register(body: { email: string; password: string; displayName: string; invite?: string }, o: CallOptions = {}) {
    this.device = newDevice();
    return this.call('POST', '/api/auth/register', { ...body, deviceKey: this.device.jwk }, o);
  }
}

export async function newApp(env: Record<string, string | undefined> = {}, extra: { siec?: Transport | null } = {}) {
  const h = await sharedDb();
  const config = testConfig(env);
  const app = await buildApp({ db: h.db, config, ...extra });
  return { app, config, db: h.db, handle: h };
}
