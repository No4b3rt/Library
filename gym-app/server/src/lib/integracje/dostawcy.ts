import type { OAuthApp } from '../../config.js';
import type { Provider } from '../../db/schema.js';
import { BladSieci, type Transport } from './siec.js';

export interface Tokeny {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  scope: string;
  externalId?: string;
}

/** Odpowiedź usługi, której nie da się użyć: status HTTP i krótki opis (bez treści tokenów). */
export class BladUslugi extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export interface Dostawca {
  nazwa: Provider;
  /** nazwa do komunikatów */
  etykieta: string;
  authorizeUrl(app: OAuthApp, redirectUri: string, state: string): string;
  /** czy zakres zwrócony w callbacku (query.scope) wystarcza; null = sprawdzane po wymianie */
  zakresOk(scope: string): boolean;
  wymiana(t: Transport, app: OAuthApp, code: string, redirectUri: string): Promise<Tokeny>;
  odswiez(t: Transport, app: OAuthApp, refreshToken: string): Promise<Tokeny>;
  odwolaj(t: Transport, app: OAuthApp, accessToken: string, refreshToken: string): Promise<void>;
}

const form = (o: Record<string, string>) => new URLSearchParams(o).toString();
const FORM = { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' };

export function json(status: number, body: string, etykieta: string): Record<string, unknown> {
  if (status < 200 || status >= 300) throw new BladUslugi(status, `${etykieta}: odpowiedź ${status}`);
  try {
    const o = JSON.parse(body) as unknown;
    if (o && typeof o === 'object') return o as Record<string, unknown>;
  } catch {
    /* niżej */
  }
  throw new BladSieci(`${etykieta}: zła odpowiedź`);
}

function tokeny(o: Record<string, unknown>, etykieta: string, poprzedniRefresh?: string): Tokeny {
  const access = o.access_token;
  const refresh = o.refresh_token ?? poprzedniRefresh;
  if (typeof access !== 'string' || !access || typeof refresh !== 'string' || !refresh) throw new BladSieci(`${etykieta}: brak tokenów`);
  let expiresAt: Date;
  if (typeof o.expires_at === 'number') expiresAt = new Date(o.expires_at * 1000);
  else if (typeof o.expires_in === 'number') expiresAt = new Date(Date.now() + o.expires_in * 1000);
  else expiresAt = new Date(Date.now() + 3600_000);
  return { accessToken: access, refreshToken: refresh, expiresAt, scope: typeof o.scope === 'string' ? o.scope : '' };
}

/* ------------------------------------------------------------------ Strava */
// https://developers.strava.com/docs/authentication/ — token dostępu żyje 6 h, refresh token rotuje przy odświeżeniu.
const STRAVA_ZAKRES = 'activity:write';

export const strava: Dostawca = {
  nazwa: 'strava',
  etykieta: 'Strava',
  authorizeUrl: (app, redirectUri, state) =>
    'https://www.strava.com/oauth/authorize?' +
    form({ client_id: app.clientId, redirect_uri: redirectUri, response_type: 'code', approval_prompt: 'auto', scope: STRAVA_ZAKRES, state }),
  zakresOk: (scope) => scope.split(/[ ,]+/).includes(STRAVA_ZAKRES),
  async wymiana(t, app, code) {
    const r = await t({
      url: 'https://www.strava.com/oauth/token',
      method: 'POST',
      headers: FORM,
      body: form({ client_id: app.clientId, client_secret: app.clientSecret, code, grant_type: 'authorization_code' }),
    });
    const o = json(r.status, r.body, 'Strava');
    const tk = tokeny(o, 'Strava');
    const athlete = o.athlete as { id?: unknown } | undefined;
    if (athlete && (typeof athlete.id === 'number' || typeof athlete.id === 'string')) tk.externalId = String(athlete.id);
    return tk;
  },
  async odswiez(t, app, refreshToken) {
    const r = await t({
      url: 'https://www.strava.com/oauth/token',
      method: 'POST',
      headers: FORM,
      body: form({ client_id: app.clientId, client_secret: app.clientSecret, grant_type: 'refresh_token', refresh_token: refreshToken }),
    });
    return tokeny(json(r.status, r.body, 'Strava'), 'Strava', refreshToken);
  },
  async odwolaj(t, app, _access, refreshToken) {
    // odwołanie refresh tokenu odwołuje też tokeny dostępu (POST /oauth/revoke, Basic auth aplikacji)
    await t({
      url: 'https://www.strava.com/oauth/revoke',
      method: 'POST',
      headers: { ...FORM, authorization: 'Basic ' + Buffer.from(`${app.clientId}:${app.clientSecret}`).toString('base64') },
      body: form({ token: refreshToken, token_type_hint: 'refresh_token' }),
    });
  },
};

/* ------------------------------------------------------------------ WHOOP */
// https://developer.whoop.com/docs/developing/oauth — „offline” daje refresh token (rotuje), token dostępu ~1 h.
export const WHOOP_API = 'https://api.prod.whoop.com/developer';
const WHOOP_ZAKRES = 'offline read:recovery read:cycles read:sleep read:workout read:profile';

export const whoop: Dostawca = {
  nazwa: 'whoop',
  etykieta: 'WHOOP',
  authorizeUrl: (app, redirectUri, state) =>
    'https://api.prod.whoop.com/oauth/oauth2/auth?' +
    form({ client_id: app.clientId, redirect_uri: redirectUri, response_type: 'code', scope: WHOOP_ZAKRES, state }),
  zakresOk: () => true,
  async wymiana(t, app, code, redirectUri) {
    const r = await t({
      url: 'https://api.prod.whoop.com/oauth/oauth2/token',
      method: 'POST',
      headers: FORM,
      body: form({ grant_type: 'authorization_code', code, client_id: app.clientId, client_secret: app.clientSecret, redirect_uri: redirectUri }),
    });
    const tk = tokeny(json(r.status, r.body, 'WHOOP'), 'WHOOP');
    if (tk.scope && !tk.scope.split(' ').includes('offline')) throw new BladUslugi(400, 'WHOOP: brak zgody „offline”');
    const p = await t({ url: `${WHOOP_API}/v2/user/profile/basic`, method: 'GET', headers: { authorization: `Bearer ${tk.accessToken}`, accept: 'application/json' } });
    if (p.status === 200) {
      const id = json(p.status, p.body, 'WHOOP').user_id;
      if (typeof id === 'number' || typeof id === 'string') tk.externalId = String(id);
    }
    return tk;
  },
  async odswiez(t, app, refreshToken) {
    const r = await t({
      url: 'https://api.prod.whoop.com/oauth/oauth2/token',
      method: 'POST',
      headers: FORM,
      body: form({ grant_type: 'refresh_token', refresh_token: refreshToken, client_id: app.clientId, client_secret: app.clientSecret, scope: 'offline' }),
    });
    return tokeny(json(r.status, r.body, 'WHOOP'), 'WHOOP', refreshToken);
  },
  async odwolaj(t, _app, accessToken) {
    await t({ url: `${WHOOP_API}/v2/user/access`, method: 'DELETE', headers: { authorization: `Bearer ${accessToken}` } });
  },
};

/* ---------------------------------------------------------------- Dropbox */
// https://developers.dropbox.com/oauth-guide — aplikacja z dostępem tylko do własnego folderu (/Apps/<nazwa>),
// token dostępu ~4 h, refresh token („offline”) stały, bez rotacji. Zakresy nadaje konsola aplikacji (files.content.write).
export const DROPBOX_API = 'https://api.dropboxapi.com';
export const DROPBOX_PLIKI = 'https://content.dropboxapi.com';

export const dropbox: Dostawca = {
  nazwa: 'dropbox',
  etykieta: 'Dropbox',
  authorizeUrl: (app, redirectUri, state) =>
    'https://www.dropbox.com/oauth2/authorize?' +
    form({ client_id: app.clientId, redirect_uri: redirectUri, response_type: 'code', token_access_type: 'offline', state }),
  zakresOk: () => true,
  async wymiana(t, app, code, redirectUri) {
    const r = await t({
      url: `${DROPBOX_API}/oauth2/token`,
      method: 'POST',
      headers: FORM,
      body: form({ grant_type: 'authorization_code', code, client_id: app.clientId, client_secret: app.clientSecret, redirect_uri: redirectUri }),
    });
    const o = json(r.status, r.body, 'Dropbox');
    const tk = tokeny(o, 'Dropbox');
    if (typeof o.account_id === 'string') tk.externalId = o.account_id;
    return tk;
  },
  async odswiez(t, app, refreshToken) {
    const r = await t({
      url: `${DROPBOX_API}/oauth2/token`,
      method: 'POST',
      headers: FORM,
      body: form({ grant_type: 'refresh_token', refresh_token: refreshToken, client_id: app.clientId, client_secret: app.clientSecret }),
    });
    return tokeny(json(r.status, r.body, 'Dropbox'), 'Dropbox', refreshToken);
  },
  async odwolaj(t, _app, accessToken) {
    await t({ url: `${DROPBOX_API}/2/auth/token/revoke`, method: 'POST', headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' }, body: 'null' });
  },
};

export const DOSTAWCY: Record<Provider, Dostawca> = { strava, whoop, dropbox };
