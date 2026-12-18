import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Konfiguracja serwera — z jednego miejsca, z twardymi kontrolami przy NODE_ENV=production (docs/bezpieczenstwo.md §1). */
export interface Config {
  production: boolean;
  host: string;
  port: number;
  /** origin aplikacji, np. https://tanq.magshift.men */
  baseUrl: string;
  origin: string;
  https: boolean;
  pgliteDir: string;
  staticDir: string;
  databaseUrl?: string;
  /** sekret HMAC do hashy haseł (32 B) albo null (tylko dev) */
  pepper: Buffer | null;
  rejestracja: 'zaproszenia' | 'otwarta';
  adminSocket?: string;
  wersja: string;
  /**
   * Ile zaufanych pośredników (proxy) przed aplikacją dopisuje adres do X-Forwarded-For (TRUST_PROXY_HOPS, domyślnie 0 =
   * nagłówek ignorowany). Tylko dla hostingu za proxy platformy (np. Render); na Mikrusie zostaje 0 — tam adres daje
   * CF-Connecting-IP od cloudflared na loopback.
   */
  proxyHops: number;
  /** działa na Render (render.com ustawia RENDER=true) */
  render: boolean;
  /** dane aplikacji OAuth Stravy i WHOOP (null = integracja wyłączona) */
  strava: OAuthApp | null;
  whoop: OAuthApp | null;
  /** Dropbox (folder aplikacji): pliki treningów dla tapiriik → Strava, gdy Strava nie daje dostępu do API */
  dropbox: OAuthApp | null;
  /**
   * Gniazdo unix bramy (tanq-brama): jedyna droga TANQ do internetu na serwerze — sama usługa nie ma sieci.
   * Bez niego w dev zapytania idą wprost (fetch), a w produkcji integracje są niedostępne.
   */
  bramaSocket?: string;
}

export interface OAuthApp {
  clientId: string;
  clientSecret: string;
}

export class ConfigError extends Error {}

const here = path.dirname(fileURLToPath(import.meta.url));

/** Czyta konfigurację ze zmiennych środowiskowych (domyślnie process.env). Rzuca ConfigError, gdy produkcja jest źle ustawiona. */
export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const production = env.NODE_ENV === 'production';
  const bledy: string[] = [];

  // Render (render.com) ustawia RENDER=true i RENDER_EXTERNAL_URL; tam ruch przychodzi od proxy platformy, więc
  // domyślnie słuchamy na 0.0.0.0, a origin aplikacji to publiczny adres usługi. Gdzie indziej domyślnie tylko lokalnie.
  const render = env.RENDER === 'true';
  const host = env.HOST || (render ? '0.0.0.0' : '127.0.0.1');
  const port = Number(env.PORT || 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) bledy.push(`PORT: zła wartość "${env.PORT}"`);

  const baseUrl = (env.BASE_URL || (render && env.RENDER_EXTERNAL_URL) || 'http://localhost:5173').replace(/\/+$/, '');
  let origin = '';
  try {
    origin = new URL(baseUrl).origin;
  } catch {
    bledy.push(`BASE_URL: to nie jest adres URL ("${baseUrl}")`);
  }
  const https = baseUrl.startsWith('https://');

  const pepperHex = env.PASSWORD_PEPPER || '';
  const pepperOk = /^[0-9a-f]{64}$/.test(pepperHex);
  if (pepperHex && !pepperOk) bledy.push('PASSWORD_PEPPER: musi mieć dokładnie 64 znaki hex (małe litery)');

  const rej = env.REJESTRACJA || (production ? 'zaproszenia' : 'otwarta');
  if (rej !== 'zaproszenia' && rej !== 'otwarta') bledy.push(`REJESTRACJA: dozwolone "zaproszenia" albo "otwarta", jest "${rej}"`);

  const hopsText = (env.TRUST_PROXY_HOPS ?? '').trim();
  const proxyHops = hopsText === '' ? 0 : Number(hopsText);
  if (!Number.isInteger(proxyHops) || proxyHops < 0 || proxyHops > 5) bledy.push(`TRUST_PROXY_HOPS: liczba 0–5, jest "${hopsText}"`);

  const adminSocket = env.ADMIN_SOCKET || undefined;
  // gniazdo administracyjne tylko jako plik gniazda unix (albo nazwany potok Windows w dev) — nigdy port TCP
  if (adminSocket && !(adminSocket.startsWith('/') || adminSocket.startsWith('\\\\.\\pipe\\'))) {
    bledy.push('ADMIN_SOCKET: musi być bezwzględną ścieżką gniazda unix (np. /run/tanq/admin.sock), nigdy adresem TCP');
  }

  const oauth = (nazwa: string, id?: string, sekret?: string): OAuthApp | null => {
    const clientId = (id ?? '').trim();
    const clientSecret = (sekret ?? '').trim();
    if (!clientId && !clientSecret) return null;
    if (!clientId || !clientSecret) {
      bledy.push(`${nazwa}: potrzebne oba ustawienia _CLIENT_ID i _CLIENT_SECRET`);
      return null;
    }
    if (clientId.length > 200 || clientSecret.length > 400 || /\s/.test(clientId + clientSecret)) bledy.push(`${nazwa}: zła wartość`);
    return { clientId, clientSecret };
  };
  const strava = oauth('STRAVA', env.STRAVA_CLIENT_ID, env.STRAVA_CLIENT_SECRET);
  const whoop = oauth('WHOOP', env.WHOOP_CLIENT_ID, env.WHOOP_CLIENT_SECRET);
  const dropbox = oauth('DROPBOX', env.DROPBOX_CLIENT_ID, env.DROPBOX_CLIENT_SECRET);
  const bramaSocket = env.BRAMA_SOCKET || undefined;
  if (bramaSocket && !(bramaSocket.startsWith('/') || bramaSocket.startsWith('\\\\.\\pipe\\'))) {
    bledy.push('BRAMA_SOCKET: musi być bezwzględną ścieżką gniazda unix (np. /run/tanq-brama/brama.sock)');
  }

  if (production) {
    if (!https) bledy.push('BASE_URL: w produkcji musi zaczynać się od https://');
    if (!pepperOk) bledy.push('PASSWORD_PEPPER: w produkcji wymagany (64 znaki hex)');
    if (host !== '127.0.0.1' && host !== '::1') bledy.push(`HOST: w produkcji tylko 127.0.0.1 albo ::1 (jest "${host}")`);
  }
  if (bledy.length) throw new ConfigError('Zła konfiguracja serwera:\n  - ' + bledy.join('\n  - '));

  return {
    production,
    host,
    port,
    baseUrl,
    origin,
    https,
    pgliteDir: env.PGLITE_DIR || './data/pglite',
    staticDir: env.STATIC_DIR || path.resolve(here, '../../web/dist'),
    databaseUrl: env.DATABASE_URL || undefined,
    pepper: pepperOk ? Buffer.from(pepperHex, 'hex') : null,
    rejestracja: rej as Config['rejestracja'],
    adminSocket,
    wersja: env.WERSJA_KODU || 'lokalna',
    proxyHops,
    render,
    strava,
    whoop,
    dropbox,
    bramaSocket,
  };
}
