import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { and, eq } from 'drizzle-orm';
import { ConfigError, loadConfig } from '../src/config.js';
import { lockDataDir } from '../src/db/index.js';
import { dziennik, sessions, users } from '../src/db/schema.js';
import { buildAdminApp } from '../src/admin.js';
import { hashToken, passwordProblem } from '../src/lib/auth.js';
import { clientIp, ipKey } from '../src/lib/limity.js';
import { sprawdzKopie } from '../src/kopia-sprawdz.js';
import { CSP } from '../src/app.js';
import { Client, TEST_PEPPER, newApp, newDevice, sharedDb } from './pomocnik.js';

const apps: { close: () => Promise<unknown> }[] = [];
async function app(env: Record<string, string | undefined> = {}) {
  const ctx = await newApp(env);
  apps.push(ctx.app);
  return ctx;
}
after(async () => {
  for (const a of apps) await a.close();
  await (await sharedDb()).close();
});

const HTTPS = { BASE_URL: 'https://tanq.example' };
const PROD = { NODE_ENV: 'production', BASE_URL: 'https://tanq.example', PASSWORD_PEPPER: TEST_PEPPER };
let n = 0;
const email = (p = 'u') => `${p}${++n}-${crypto.randomBytes(3).toString('hex')}@example.com`;
const HASLO = 'mocne-haslo-42';

function assertSecurityHeaders(h: Record<string, unknown>, https: boolean) {
  assert.equal(h['x-content-type-options'], 'nosniff');
  assert.equal(h['x-frame-options'], 'DENY');
  assert.equal(h['referrer-policy'], 'same-origin');
  assert.equal(h['permissions-policy'], 'camera=(), microphone=(), geolocation=()');
  assert.equal(h['content-security-policy'], CSP);
  assert.match(String(h['content-security-policy']), /object-src 'none'/);
  assert.equal(h['cross-origin-resource-policy'], 'same-origin');
  assert.equal(h['cross-origin-opener-policy'], 'same-origin');
  assert.equal(h['x-robots-tag'], 'noindex, nofollow, noarchive');
  if (https) assert.equal(h['strict-transport-security'], 'max-age=31536000');
  else assert.equal(h['strict-transport-security'], undefined);
}

/* ------------------------------------------------------------ konfiguracja */

test('config: production start checks fail closed', () => {
  assert.throws(() => loadConfig({ NODE_ENV: 'production' }), ConfigError);
  assert.throws(() => loadConfig({ ...PROD, BASE_URL: 'http://tanq.example' }), /https/);
  assert.throws(() => loadConfig({ ...PROD, PASSWORD_PEPPER: 'abc' }), /PASSWORD_PEPPER/);
  assert.throws(() => loadConfig({ ...PROD, HOST: '0.0.0.0' }), /HOST/);
  assert.throws(() => loadConfig({ ADMIN_SOCKET: '127.0.0.1:9000' }), /ADMIN_SOCKET/);
  const ok = loadConfig({ ...PROD, HOST: '::1' });
  assert.equal(ok.rejestracja, 'zaproszenia', 'produkcja domyślnie tylko z zaproszeniem');
  assert.equal(ok.pepper?.length, 32);
  const dev = loadConfig({});
  assert.equal(dev.host, '127.0.0.1');
  assert.equal(dev.rejestracja, 'otwarta');
  assert.equal(dev.https, false);
});

test('password policy: length, common passwords, e-mail local part', () => {
  assert.match(passwordProblem('krotkie1', 'a@b.pl')!, /10 znaków/);
  assert.match(passwordProblem('Qwertyuiop', 'a@b.pl')!, /popularne/);
  assert.match(passwordProblem('1234567890', 'a@b.pl')!, /popularne/);
  assert.match(passwordProblem('ania.kowalska', 'Ania.Kowalska@x.pl')!, /e-mail/);
  assert.match(passwordProblem('x'.repeat(201), 'a@b.pl')!, /200/);
  assert.equal(passwordProblem(HASLO, 'a@b.pl'), null);
  assert.equal(ipKey('2001:db8:1:2:aaaa::1'), ipKey('2001:db8:1:2:bbbb::7'), 'IPv6 liczony po /64');
  assert.notEqual(ipKey('2001:db8:1:2::1'), ipKey('2001:db8:1:3::1'));
});

/* ---------------------------------------------------------------- nagłówki */

test('security headers on /, /api/health and a static asset; cache rules', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tanq-static-'));
  fs.mkdirSync(path.join(dir, 'assets'));
  fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><title>TANQ</title>');
  fs.writeFileSync(path.join(dir, 'assets', 'app-1234.js'), 'console.log(1)');
  fs.writeFileSync(path.join(dir, 'sw.js'), 'self.x=1');
  for (const https of [false, true]) {
    const { app: a } = await app({ STATIC_DIR: dir, ...(https ? HTTPS : {}) });
    const root = await a.inject({ url: '/' });
    assert.equal(root.statusCode, 200);
    assertSecurityHeaders(root.headers, https);
    assert.equal(root.headers['cache-control'], 'no-store');

    const spa = await a.inject({ url: '/history' });
    assert.equal(spa.statusCode, 200);
    assert.equal(spa.headers['cache-control'], 'no-store');

    const asset = await a.inject({ url: '/assets/app-1234.js' });
    assert.equal(asset.statusCode, 200);
    assertSecurityHeaders(asset.headers, https);
    assert.equal(asset.headers['cache-control'], 'public, max-age=31536000, immutable');

    const sw = await a.inject({ url: '/sw.js' });
    assert.equal(sw.headers['cache-control'], 'no-store');

    const health = await a.inject({ url: '/api/health' });
    assert.equal(health.statusCode, 200);
    assert.deepEqual(health.json(), { ok: true, wersja: 'lokalna' });
    assertSecurityHeaders(health.headers, https);
    assert.equal(health.headers['cache-control'], 'no-store');
    assert.ok(Math.abs(Number(health.headers['x-czas']) - Date.now()) < 5000, 'X-Czas = zegar serwera');

    const missing = await a.inject({ url: '/api/nie-ma' });
    assert.equal(missing.statusCode, 404);
    assert.equal(missing.headers['cache-control'], 'no-store');
  }
  fs.rmSync(dir, { recursive: true, force: true });
});

/* -------------------------------------------------------------------- CSRF */

test('CSRF: cross-site Origin / Sec-Fetch-Site → 403', async () => {
  const { app: a } = await app();
  const body = { email: 'x@example.com', password: 'cokolwiek', deviceKey: newDevice().jwk };
  const post = (headers: Record<string, string>) => a.inject({ method: 'POST', url: '/api/auth/login', payload: body, headers });

  assert.equal((await post({ origin: 'https://evil.example' })).statusCode, 403);
  assert.equal((await post({ origin: 'null' })).statusCode, 403);
  assert.equal((await post({ origin: 'http://localhost:5173', 'sec-fetch-site': 'cross-site' })).statusCode, 403);
  assert.equal((await post({ 'sec-fetch-site': 'same-site' })).statusCode, 403);
  assert.equal((await post({ origin: 'http://localhost:3000' })).statusCode, 401, 'localhost dozwolony w dev');
  assert.equal((await post({ origin: 'http://localhost:5173', 'sec-fetch-site': 'same-origin' })).statusCode, 401);

  const get = await a.inject({ url: '/api/auth/rejestracja', headers: { 'sec-fetch-site': 'cross-site' } });
  assert.equal(get.statusCode, 403);
  assert.equal(get.json().error, 'Żądanie spoza aplikacji TANQ');
  assert.equal((await a.inject({ url: '/api/auth/rejestracja', headers: { 'sec-fetch-site': 'none' } })).statusCode, 200);

  // https: localhost już nie przechodzi
  const { app: h } = await app(HTTPS);
  const viaLocal = await h.inject({ method: 'POST', url: '/api/auth/login', payload: body, headers: { origin: 'http://localhost:5173' } });
  assert.equal(viaLocal.statusCode, 403);

  // produkcja: zapis bez Origin → 403, z właściwym → dalej
  const { app: p } = await app(PROD);
  assert.equal((await p.inject({ method: 'POST', url: '/api/auth/login', payload: body })).statusCode, 403);
  assert.equal((await p.inject({ method: 'POST', url: '/api/auth/login', payload: body, headers: { origin: 'https://tanq.example' } })).statusCode, 401);
  assert.equal((await p.inject({ url: '/api/auth/rejestracja' })).statusCode, 200, 'GET bez Origin w porządku');
});

/* ----------------------------------------------------------- zaproszenia */

test('invites: register refused without invite in "zaproszenia" mode, accepted once with a valid one', async () => {
  const { app: a, db, handle, config } = await app({ REJESTRACJA: 'zaproszenia' });
  const admin = await buildAdminApp({ db, config, pglite: handle.pglite });
  apps.push(admin);
  const c = new Client(a);
  assert.deepEqual((await c.call('GET', '/api/auth/rejestracja', undefined, { sign: false })).body, { tryb: 'zaproszenia' });

  const e = email('inv');
  const bez = await c.register({ email: e, password: HASLO, displayName: 'Ewa' });
  assert.equal(bez.status, 400);
  const zly = await c.register({ email: e, password: HASLO, displayName: 'Ewa', invite: 'zmyslony-token' });
  assert.equal(zly.status, 400);
  assert.equal(zly.body.error, 'Zaproszenie jest nieważne albo wygasło');

  const inv = await admin.inject({ method: 'POST', url: '/zaproszenie', payload: { notatka: 'dla Ewy' } });
  assert.equal(inv.statusCode, 200);
  const link: string = inv.json().link;
  assert.match(link, /^http:\/\/localhost:5173\/#zaproszenie=[A-Za-z0-9_-]{43}$/);
  const token = link.split('#zaproszenie=')[1];

  // słabe hasło nie zużywa zaproszenia
  assert.equal((await c.register({ email: e, password: 'qwertyuiop', displayName: 'Ewa', invite: token })).status, 400);
  const ok = await c.register({ email: e, password: HASLO, displayName: 'Ewa', invite: token });
  assert.equal(ok.status, 200, JSON.stringify(ok.body));
  assert.equal((await c.call('GET', '/api/auth/me')).body.email, e);

  const again = await new Client(a).register({ email: email('inv'), password: HASLO, displayName: 'Ola', invite: token });
  assert.equal(again.status, 400, 'zaproszenie jednorazowe');
  const log = await db.select().from(dziennik).where(eq(dziennik.akcja, 'zaproszenie użyte'));
  assert.ok(log.length >= 1);
});

/* ------------------------------------------------------- limity logowania */

test('IP limit: 6th wrong login from one address → 429 with Retry-After', async () => {
  const { app: a } = await app();
  const c = new Client(a);
  for (let i = 0; i < 5; i++) {
    const r = await c.login(email('nieznany'), 'zle-haslo-123');
    assert.equal(r.status, 401);
  }
  const sixth = await c.login(email('nieznany'), 'zle-haslo-123');
  assert.equal(sixth.status, 429);
  assert.ok(Number(sixth.res.headers['retry-after']) > 0);
  assert.match(sixth.body.error, /Za dużo nieudanych prób/);
  // inny adres (przez cloudflared na loopback) dalej może próbować
  const other = await c.login(email('nieznany'), 'zle-haslo-123', { headers: { 'cf-connecting-ip': '203.0.113.50' } });
  assert.equal(other.status, 401);
});

test('percent-encoded /api path does not skip CSRF, limits or no-store', async () => {
  const { app: a } = await app(PROD);
  const body = { email: 'x@example.com', password: 'cokolwiek', deviceKey: newDevice().jwk };
  const get = await a.inject({ url: '/%61pi/auth/rejestracja', headers: { 'sec-fetch-site': 'cross-site' } });
  assert.equal(get.statusCode, 403);
  const post = await a.inject({ method: 'POST', url: '/%61pi/auth/login', payload: body, headers: { 'sec-fetch-site': 'cross-site' } });
  assert.equal(post.statusCode, 403);
  const noOrigin = await a.inject({ method: 'POST', url: '/%61pi/auth/login', payload: body });
  assert.equal(noOrigin.statusCode, 403, 'produkcja: zapis bez Origin');
  const ok = await a.inject({ url: '/%61pi/auth/rejestracja' });
  assert.equal(ok.statusCode, 200);
  assert.equal(ok.headers['cache-control'], 'no-store');
  assert.ok(Number(ok.headers['x-czas']) > 0);
  // limit 60 / min na adres liczy też zakodowane ścieżki
  let last = 0;
  for (let i = 0; i < 61; i++) last = (await a.inject({ url: i % 2 ? '/%61pi/auth/rejestracja' : '/api/auth/rejestracja', remoteAddress: '198.51.100.201' })).statusCode;
  assert.equal(last, 429);
});

test('duplicate e-mail on register counts as a failed attempt (no unlimited account probing)', async () => {
  const { app: a } = await app();
  const e = email('dup');
  assert.equal((await new Client(a).register({ email: e, password: HASLO, displayName: 'Dup' })).status, 200);
  const c = new Client(a, { origin: 'http://localhost:5173', remoteAddress: '198.51.100.31' });
  for (let i = 0; i < 5; i++) {
    const r = await c.register({ email: e, password: HASLO, displayName: 'Dup' });
    assert.equal(r.status, 400);
    assert.equal(r.body.error, 'Nie można utworzyć konta z tymi danymi');
  }
  assert.equal((await c.register({ email: e, password: HASLO, displayName: 'Dup' })).status, 429);
});

test('TRUST_PROXY_HOPS: X-Forwarded-For only when configured, counted from the right', () => {
  const req = (xff: string, remoteAddress = '10.0.0.5') => ({ headers: { 'x-forwarded-for': xff }, socket: { remoteAddress } });
  assert.equal(clientIp(req('203.0.113.9')), '10.0.0.5', 'domyślnie nagłówek ignorowany');
  assert.equal(clientIp(req('1.2.3.4, 203.0.113.9'), 1), '203.0.113.9', 'podrobiony wpis klienta z lewej nie liczy się');
  assert.equal(clientIp(req('1.2.3.4, 203.0.113.9, 10.1.1.1'), 2), '203.0.113.9');
  assert.equal(clientIp(req('203.0.113.9'), 2), '10.0.0.5', 'za mało wpisów → adres połączenia');
  assert.equal(clientIp(req('nie-adres'), 1), '10.0.0.5');
  assert.throws(() => loadConfig({ TRUST_PROXY_HOPS: 'x' }), /TRUST_PROXY_HOPS/);
  const r = loadConfig({ RENDER: 'true', RENDER_EXTERNAL_URL: 'https://tanq.onrender.com', TRUST_PROXY_HOPS: '1' });
  assert.equal(r.host, '0.0.0.0', 'Render: nasłuch dla proxy platformy');
  assert.equal(r.origin, 'https://tanq.onrender.com');
  assert.equal(r.https, true);
  assert.equal(r.proxyHops, 1);
  assert.equal(loadConfig({}).host, '127.0.0.1', 'poza Renderem domyślnie tylko lokalnie');
});

test('CF-Connecting-IP is trusted only from loopback', async () => {
  const { app: a } = await app();
  const c = new Client(a, { origin: 'http://localhost:5173', remoteAddress: '198.51.100.7' });
  // połączenie nie z loopback: nagłówek ignorowany, wszystkie próby liczą się do 198.51.100.7
  for (let i = 0; i < 5; i++) {
    const r = await c.login(email('cf'), 'zle-haslo-123', { headers: { 'cf-connecting-ip': `203.0.113.${i + 1}` } });
    assert.equal(r.status, 401);
  }
  assert.equal((await c.login(email('cf'), 'zle-haslo-123', { headers: { 'cf-connecting-ip': '203.0.113.99' } })).status, 429);
  // z loopback (cloudflared) nagłówek wskazuje klienta
  const viaTunnel = new Client(a, { origin: 'http://localhost:5173', remoteAddress: '127.0.0.1' });
  for (let i = 0; i < 6; i++) {
    const r = await viaTunnel.login(email('cf'), 'zle-haslo-123', { headers: { 'cf-connecting-ip': `192.0.2.${i + 1}` } });
    assert.equal(r.status, 401, `próba ${i + 1} z innego adresu`);
  }
});

test('account lockout after 5 wrong passwords; same answer as an unknown e-mail', async () => {
  const { app: a, db } = await app();
  const c = new Client(a);
  const e = email('lock');
  assert.equal((await c.register({ email: e, password: HASLO, displayName: 'Lock' })).status, 200);
  const ip = (i: number) => ({ headers: { 'cf-connecting-ip': `203.0.113.${100 + i}` } });

  const unknown = await new Client(a).login(email('brak'), 'zle-haslo-123', ip(50));
  for (let i = 0; i < 5; i++) {
    const r = await new Client(a).login(e, 'zle-haslo-123', ip(i));
    assert.equal(r.status, 401);
    assert.equal(r.body.error, unknown.body.error);
  }
  const [u] = await db.select().from(users).where(eq(users.email, e));
  assert.ok(u.lockUntil && u.lockUntil.getTime() > Date.now() + 14 * 60_000, 'blokada 15 min');
  assert.equal(u.lockCount, 1);

  // nawet dobre hasło: ta sama odpowiedź co dla nieznanego konta
  const locked = await new Client(a).login(e, HASLO, ip(20));
  assert.equal(locked.status, 401);
  assert.deepEqual(locked.body, unknown.body);
  assert.equal(locked.body.error, 'Nieprawidłowy login lub hasło');
  const log = await db.select().from(dziennik).where(and(eq(dziennik.userId, u.id), eq(dziennik.akcja, 'blokada konta')));
  assert.equal(log.length, 1);

  // po blokadzie: udane logowanie zeruje liczniki
  await db.update(users).set({ lockUntil: new Date(Date.now() - 1000) }).where(eq(users.id, u.id));
  assert.equal((await new Client(a).login(e, HASLO, ip(21))).status, 200);
  const [after] = await db.select().from(users).where(eq(users.id, u.id));
  assert.equal(after.failedLogins, 0);
  assert.equal(after.lockCount, 0);
});

test('at most 4 password checks at once → 429 "Serwer jest chwilowo zajęty"', async () => {
  const { app: a } = await app();
  const results = await Promise.all(
    Array.from({ length: 6 }, (_, i) => new Client(a).login(email('busy'), 'zle-haslo-123', { headers: { 'cf-connecting-ip': `198.18.0.${i + 1}` } })),
  );
  const busy = results.filter((r) => r.status === 429);
  assert.ok(busy.length >= 1, `statusy: ${results.map((r) => r.status)}`);
  assert.match(busy[0].body.error, /Serwer jest chwilowo zajęty/);
  assert.ok(results.filter((r) => r.status === 401).length >= 4);
});

/* -------------------------------------------------------- podpis urządzenia */

test('X-Podpis: missing, stale, forged or for another path → 401; junk JWK rejected', async () => {
  const { app: a } = await app();
  const c = new Client(a);
  assert.equal((await c.register({ email: email('sig'), password: HASLO, displayName: 'Sig' })).status, 200);
  assert.equal((await c.call('GET', '/api/workouts')).status, 200);

  assert.equal((await c.call('GET', '/api/workouts', undefined, { sign: false })).status, 401, 'brak podpisu');
  const stale = (m: string, u: string) => c.device.sign(m, u, Date.now() - 31 * 60_000);
  assert.equal((await c.call('GET', '/api/workouts', undefined, { sign: stale })).status, 401, 'stary podpis');
  const future = (m: string, u: string) => c.device.sign(m, u, Date.now() + 31 * 60_000);
  assert.equal((await c.call('GET', '/api/workouts', undefined, { sign: future })).status, 401, 'podpis z przyszłości');
  const other = newDevice();
  assert.equal((await c.call('GET', '/api/workouts', undefined, { sign: (m, u) => other.sign(m, u) })).status, 401, 'cudzy klucz');
  assert.equal((await c.call('GET', '/api/workouts', undefined, { sign: () => c.device.sign('GET', '/api/routines') })).status, 401, 'inna ścieżka');
  assert.equal((await c.call('GET', '/api/workouts', undefined, { sign: () => c.device.sign('POST', '/api/workouts') })).status, 401, 'inna metoda');
  assert.equal((await c.call('GET', '/api/workouts', undefined, { sign: () => `${Date.now()}.${'A'.repeat(300)}` })).status, 401, 'za długi');
  const r = await c.call('GET', '/api/workouts', undefined, { sign: () => `${Date.now()}.zzz` });
  assert.equal(r.status, 401);
  assert.equal(r.body.error, 'Nie zalogowano');
  // query string jest częścią podpisu
  assert.equal((await c.call('GET', '/api/workouts?limit=1')).status, 200);
  assert.equal((await c.call('GET', '/api/workouts?limit=1', undefined, { sign: () => c.device.sign('GET', '/api/workouts?limit=2') })).status, 401);

  // klucz urządzenia: śmieci odrzucone przy logowaniu i rejestracji
  for (const junk of [
    undefined,
    'tekst',
    { kty: 'EC', crv: 'P-256', x: 'abc', y: 'def' },
    { kty: 'RSA', n: 'x', e: 'AQAB' },
    { ...newDevice().jwk, crv: 'P-384' },
    { ...newDevice().jwk, x: 'A'.repeat(65) },
    { kty: 'EC', crv: 'P-256', x: newDevice().jwk.x, y: newDevice().jwk.x },
  ]) {
    const res = await a.inject({ method: 'POST', url: '/api/auth/login', payload: { email: 'a@b.pl', password: 'x', deviceKey: junk } });
    assert.equal(res.statusCode, 400, JSON.stringify(junk));
    assert.match(res.json().error, /klucz urządzenia/);
  }
});

test('session token longer than 100 chars is rejected', async () => {
  const { app: a, db } = await app();
  const c = new Client(a);
  assert.equal((await c.register({ email: email('tok'), password: HASLO, displayName: 'Tok' })).status, 200);
  const [s] = await db.select().from(sessions).where(eq(sessions.id, hashToken(c.cookie.split('=')[1])));
  const make = async (token: string) => {
    await db.insert(sessions).values({ id: hashToken(token), userId: s.userId, expiresAt: new Date(Date.now() + 86_400_000), deviceKey: s.deviceKey });
    return c.call('GET', '/api/workouts', undefined, { headers: { cookie: `tanq_session=${token}` } });
  };
  assert.equal((await make('k'.repeat(100))).status, 200, '100 znaków przechodzi');
  assert.equal((await make('k'.repeat(101))).status, 401, '101 znaków odrzucone');
});

test('cookie flags: __Host- prefix, Secure, HttpOnly, SameSite=Lax, Max-Age when BASE_URL is https', async () => {
  const { app: a } = await app(HTTPS);
  const c = new Client(a, { origin: 'https://tanq.example' });
  const r = await c.register({ email: email('ck'), password: HASLO, displayName: 'Ck' });
  assert.equal(r.status, 200);
  const sc = String(r.res.headers['set-cookie']);
  assert.match(sc, /^__Host-tanq=[A-Za-z0-9_-]{43};/);
  for (const flag of ['Max-Age=2592000', 'Path=/', 'HttpOnly', 'Secure', 'SameSite=Lax']) assert.ok(sc.includes(flag), `${flag} w ${sc}`);
  assert.ok(!/Domain=/i.test(sc));
  assert.equal((await c.call('GET', '/api/auth/me')).status, 200);
  const out = await c.call('POST', '/api/auth/logout');
  assert.match(String(out.res.headers['set-cookie']), /^__Host-tanq=;.*Max-Age=0/);

  const { app: dev } = await app();
  const d = new Client(dev);
  const rd = await d.register({ email: email('ck'), password: HASLO, displayName: 'Dev' });
  const scd = String(rd.res.headers['set-cookie']);
  assert.match(scd, /^tanq_session=/);
  assert.ok(!scd.includes('Secure'));
  assert.ok(scd.includes('Max-Age=2592000'));
});

/* -------------------------------------------------------------- rozmiary */

test('body limits: 64 KB global (413), 4 KB on /api/auth/*, 1 MB on workout writes', async () => {
  const { app: a } = await app();
  const c = new Client(a);
  assert.equal((await c.call('POST', '/api/auth/login', { email: 'a@b.pl', password: 'x'.repeat(5000) })).status, 413);
  // bez sesji: 401, zanim ciało zostanie w ogóle odczytane (nawet za duże albo zepsute)
  assert.equal((await c.call('POST', '/api/workouts', { name: 'x'.repeat(1100 * 1024) })).status, 401);
  const junk = await a.inject({
    method: 'POST',
    url: '/api/workouts',
    payload: '{"name":"' + 'x'.repeat(900 * 1024),
    headers: { 'content-type': 'application/json', origin: 'http://localhost:5173' },
  });
  assert.equal(junk.statusCode, 401, 'zepsuty JSON bez sesji → 401, nie błąd parsowania');

  assert.equal((await c.register({ email: email('body'), password: HASLO, displayName: 'Body' })).status, 200);
  const big = await c.call('POST', '/api/exercises', { name: 'x'.repeat(70 * 1024) });
  assert.equal(big.status, 413);
  assert.equal(big.body.error, 'Za duże żądanie');
  const workout = await c.call('POST', '/api/workouts', { name: 'x'.repeat(70 * 1024) });
  assert.equal(workout.status, 400, 'trening do 1 MB — dochodzi do walidacji');
  assert.equal((await c.call('POST', '/api/workouts', { name: 'x'.repeat(1100 * 1024) })).status, 413);
});

test('errors: 4xx without internals, malformed JSON gets a generic message', async () => {
  const { app: a } = await app();
  const r = await a.inject({ method: 'POST', url: '/api/auth/login', payload: '{"email":', headers: { 'content-type': 'application/json' } });
  assert.equal(r.statusCode, 400);
  assert.equal(r.json().error, 'Nieprawidłowe żądanie');
  assert.equal(r.headers['cache-control'], 'no-store');
});

/* ---------------------------------------------------- sesje i hasło */

test('password change logs out other devices; sessions list and delete; wyloguj-inne', async () => {
  const { app: a, db } = await app();
  const e = email('pw');
  const phone = new Client(a, { origin: 'http://localhost:5173', userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/130.0 Mobile' });
  assert.equal((await phone.register({ email: e, password: HASLO, displayName: 'Pw' })).status, 200);
  const laptop = new Client(a, { origin: 'http://localhost:5173', userAgent: 'Mozilla/5.0 (Windows NT 10.0) Firefox/133.0' });
  assert.equal((await laptop.login(e, HASLO)).status, 200);
  const tablet = new Client(a);
  assert.equal((await tablet.login(e, HASLO)).status, 200);

  const list = await phone.call('GET', '/api/auth/sesje');
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 3);
  const mine = list.body.find((s: { biezaca: boolean }) => s.biezaca);
  assert.equal(mine.urzadzenie, 'Android, Chrome');
  assert.match(mine.id, /^[0-9a-f]{16}$/);
  for (const k of ['id', 'urzadzenie', 'utworzona', 'ostatnio', 'biezaca']) assert.ok(k in mine, k);

  const me = await phone.call('GET', '/api/auth/me');
  assert.equal(me.body.bezpieczenstwo.nieudaneProby, 0);
  assert.ok(me.body.bezpieczenstwo.noweUrzadzenia.some((d: { urzadzenie: string }) => d.urzadzenie === 'Windows, Firefox'));

  // wylogowanie wskazanego urządzenia
  const lap = list.body.find((s: { urzadzenie: string }) => s.urzadzenie === 'Windows, Firefox');
  assert.equal((await phone.call('DELETE', `/api/auth/sesje/${lap.id}`)).status, 200);
  assert.equal((await laptop.call('GET', '/api/auth/me')).status, 401);
  assert.equal((await phone.call('DELETE', `/api/auth/sesje/${lap.id}`)).status, 404);

  // zła obecna hasło
  const bad = await phone.call('POST', '/api/auth/haslo', { current: 'nie-to-haslo', new: 'nowe-mocne-haslo-7' });
  assert.equal(bad.status, 400);
  assert.equal((await phone.call('POST', '/api/auth/haslo', { current: HASLO, new: 'qwertyuiop' })).status, 400, 'polityka haseł');

  const ch = await phone.call('POST', '/api/auth/haslo', { current: HASLO, new: 'nowe-mocne-haslo-7' });
  assert.equal(ch.status, 200, JSON.stringify(ch.body));
  assert.equal(ch.body.usuniete, 1);
  assert.equal((await tablet.call('GET', '/api/auth/me')).status, 401, 'inne urządzenie wylogowane');
  assert.equal((await phone.call('GET', '/api/auth/me')).status, 200, 'bieżące zostaje');
  assert.equal((await new Client(a).login(e, HASLO)).status, 401);
  const again = new Client(a);
  assert.equal((await again.login(e, 'nowe-mocne-haslo-7')).status, 200);

  const out = await phone.call('POST', '/api/auth/wyloguj-inne');
  assert.deepEqual(out.body, { usuniete: 1 });
  assert.equal((await again.call('GET', '/api/auth/me')).status, 401);
  const logs = await db.select({ akcja: dziennik.akcja }).from(dziennik).innerJoin(users, eq(users.id, dziennik.userId)).where(eq(users.email, e));
  for (const akcja of ['zmiana hasła', 'wylogowanie innych urządzeń', 'logowanie na nowym urządzeniu']) {
    assert.ok(logs.some((l) => l.akcja === akcja), akcja);
  }
});

test('security notice: failed attempts survive a good login, own login hidden, cleared when acknowledged', async () => {
  const { app: a } = await app();
  const e = email('notice');
  const phone = new Client(a, { origin: 'http://localhost:5173', userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/130.0 Mobile' });
  assert.equal((await phone.register({ email: e, password: HASLO, displayName: 'Ania' })).status, 200);
  let me = await phone.call('GET', '/api/auth/me');
  assert.deepEqual(me.body.bezpieczenstwo, { nieudaneProby: 0, noweUrzadzenia: [] }, 'własna rejestracja to nie „nowe urządzenie”');

  for (let i = 0; i < 3; i++) {
    const r = await new Client(a, { origin: 'http://localhost:5173', remoteAddress: `198.51.100.${60 + i}` }).login(e, 'nie-to-haslo-1');
    assert.equal(r.status, 401);
  }
  const laptop = new Client(a, { origin: 'http://localhost:5173', userAgent: 'Mozilla/5.0 (Windows NT 10.0) Firefox/133.0' });
  assert.equal((await laptop.login(e, HASLO)).status, 200);
  me = await laptop.call('GET', '/api/auth/me');
  assert.equal(me.body.bezpieczenstwo.nieudaneProby, 3, 'udane logowanie nie zeruje powiadomienia');
  assert.ok(!me.body.bezpieczenstwo.noweUrzadzenia.some((d: { urzadzenie: string }) => d.urzadzenie === 'Windows, Firefox'), 'bez własnego logowania');
  me = await phone.call('GET', '/api/auth/me');
  assert.ok(me.body.bezpieczenstwo.noweUrzadzenia.some((d: { urzadzenie: string }) => d.urzadzenie === 'Windows, Firefox'));

  assert.deepEqual((await laptop.call('POST', '/api/auth/bezpieczenstwo/przeczytane')).body, { ok: true });
  await new Promise((r) => setTimeout(r, 5));
  me = await phone.call('GET', '/api/auth/me');
  assert.deepEqual(me.body.bezpieczenstwo, { nieudaneProby: 0, noweUrzadzenia: [] });
  assert.equal((await new Client(a).call('POST', '/api/auth/bezpieczenstwo/przeczytane')).status, 401);
});

test('legacy bcrypt hash logs in and is rehashed to p1$; p1$ without pepper fails closed', async () => {
  const { app: a, db } = await app();
  const e = email('old');
  await db.insert(users).values({ email: e, passwordHash: bcrypt.hashSync('stare-haslo', 4), displayName: 'Stary' });
  const r = await new Client(a).login(e, 'stare-haslo');
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const [u] = await db.select().from(users).where(eq(users.email, e));
  assert.match(u.passwordHash, /^p1\$[A-Za-z0-9_-]{22}\$[A-Za-z0-9_-]{43}$/);
  assert.equal((await new Client(a).login(e, 'stare-haslo')).status, 200, 'nowy hash działa');

  const { app: noPepper } = await app({ PASSWORD_PEPPER: '' });
  assert.equal((await new Client(noPepper).login(e, 'stare-haslo')).status, 401, 'p1$ bez pieprzu → odmowa');
});

test('password reset link from admin: single use, logs out everything, signs in', async () => {
  const { app: a, db, handle, config } = await app();
  const admin = await buildAdminApp({ db, config, pglite: handle.pglite });
  apps.push(admin);
  const e = email('rst');
  const old = new Client(a);
  assert.equal((await old.register({ email: e, password: HASLO, displayName: 'Rst' })).status, 200);
  assert.equal((await admin.inject({ method: 'POST', url: '/reset-hasla', payload: { email: 'nikt@example.com' } })).statusCode, 404);
  const res = await admin.inject({ method: 'POST', url: '/reset-hasla', payload: { email: e } });
  const token = String(res.json().link).split('#reset=')[1];
  assert.ok(token);

  const c = new Client(a);
  c.device = newDevice();
  assert.equal((await c.call('POST', '/api/auth/reset', { token: 'zly', password: 'inne-haslo-123', deviceKey: c.device.jwk })).status, 400);
  const ok = await c.call('POST', '/api/auth/reset', { token, password: 'inne-haslo-123', deviceKey: c.device.jwk });
  assert.equal(ok.status, 200, JSON.stringify(ok.body));
  assert.equal((await c.call('GET', '/api/auth/me')).status, 200);
  assert.equal((await old.call('GET', '/api/auth/me')).status, 401, 'stare sesje usunięte');
  const reuse = await new Client(a).call('POST', '/api/auth/reset', { token, password: 'jeszcze-inne-1', deviceKey: newDevice().jwk });
  assert.equal(reuse.status, 400);
  assert.equal((await new Client(a).login(e, 'inne-haslo-123')).status, 200);

  // admin: wylogowanie i stan
  const st = await admin.inject({ url: '/stan' });
  assert.equal(st.statusCode, 200);
  assert.ok(st.json().konta >= 1);
  assert.equal(st.json().wersja, 'lokalna');
  const wy = await admin.inject({ method: 'POST', url: '/wyloguj', payload: { email: e } });
  assert.ok(wy.json().usuniete >= 2);
  assert.equal((await c.call('GET', '/api/auth/me')).status, 401);
});

test('admin creates an account with a generated password and can issue a new one', async () => {
  const { app: a, db, handle, config } = await app();
  const admin = await buildAdminApp({ db, config, pglite: handle.pglite });
  apps.push(admin);
  const login = `kuba${Math.floor(Math.random() * 1e6)}`;
  assert.equal((await admin.inject({ method: 'POST', url: '/konto', payload: { login: 'x' } })).statusCode, 400, 'za krótki login');
  assert.equal((await admin.inject({ method: 'POST', url: '/konto', payload: { login: 'zły login' } })).statusCode, 400);
  const r = await admin.inject({ method: 'POST', url: '/konto', payload: { login: login.toUpperCase(), imie: 'Kuba' } });
  assert.equal(r.statusCode, 200, r.body);
  const { login: l, haslo } = r.json();
  assert.equal(l, login);
  assert.match(haslo, /^([A-Za-z2-9]{4}-){3}[A-Za-z2-9]{4}$/);
  assert.equal((await admin.inject({ method: 'POST', url: '/konto', payload: { login } })).statusCode, 409);

  const c = new Client(a);
  assert.equal((await c.login(` ${login.toUpperCase()} `, haslo)).status, 200, 'logowanie loginem bez @');
  const me = await c.call('GET', '/api/auth/me');
  assert.equal(me.body.displayName, 'Kuba');

  const n = await admin.inject({ method: 'POST', url: '/nowe-haslo', payload: { email: login } });
  assert.equal(n.statusCode, 200);
  assert.notEqual(n.json().haslo, haslo);
  assert.equal((await c.call('GET', '/api/auth/me')).status, 401, 'sesje usunięte');
  assert.equal((await new Client(a).login(login, haslo)).status, 401, 'stare hasło nie działa');
  assert.equal((await new Client(a).login(login, n.json().haslo)).status, 200);

  // imię i rutyna przez administratora
  assert.equal((await admin.inject({ method: 'POST', url: '/imie', payload: { email: login, imie: 'Norbert' } })).statusCode, 200);
  const c2 = new Client(a);
  assert.equal((await c2.login(login, n.json().haslo)).status, 200);
  assert.equal((await c2.call('GET', '/api/auth/me')).body.displayName, 'Norbert');
  const rutyna = {
    name: 'Góra (z Hevy)',
    exercises: [
      { slug: 'incline-chest-press-machine', restSeconds: 180, sets: [{ weightKg: 100, reps: 8, repsMax: 12 }] },
      { slug: 'overhead-triceps-extension', supersetGroup: 1, notes: 'x', sets: [{ weightKg: 16, reps: 15 }] },
      { slug: 'v-up', sets: [{ reps: 15 }] },
    ],
  };
  const zly = await admin.inject({ method: 'POST', url: '/rutyna', payload: { email: login, rutyna: { ...rutyna, exercises: [{ slug: 'nie-ma', sets: [] }] } } });
  assert.equal(zly.statusCode, 400);
  assert.match(zly.json().error, /nie-ma/);
  const ok = await admin.inject({ method: 'POST', url: '/rutyna', payload: { email: login, rutyna } });
  assert.equal(ok.statusCode, 200, ok.body);
  const rs = (await c2.call('GET', '/api/routines')).body;
  assert.equal(rs.length, 1);
  assert.equal(rs[0].name, 'Góra (z Hevy)');
  assert.deepEqual(rs[0].exercises.map((e: { slug: string }) => e.slug), ['incline-chest-press-machine', 'overhead-triceps-extension', 'v-up']);
  assert.equal(rs[0].exercises[0].sets[0].weightKg, 100);
  assert.equal(rs[0].exercises[0].sets[0].repsMax, 12);
  assert.equal(rs[0].exercises[1].supersetGroup, 1);

  // superseria w istniejącej rutynie: podgląd, połączenie sąsiednich, odrzucenie niesąsiednich, rozłączenie
  const ss = (slugi?: string[]) => admin.inject({ method: 'POST', url: '/superseria', payload: { email: login, rutyna: rs[0].name, ...(slugi ? { slugi } : {}) } });
  assert.deepEqual((await ss()).json().cwiczenia.map((e: { superseria: number | null }) => e.superseria), [null, 1, null]);
  assert.equal((await ss(['incline-chest-press-machine', 'v-up'])).statusCode, 400, 'niesąsiednie');
  assert.equal((await ss(['v-up', 'nie-ma'])).statusCode, 400);
  const pol = await ss(['v-up', 'overhead-triceps-extension']);
  assert.equal(pol.statusCode, 200, pol.body);
  assert.deepEqual(pol.json().cwiczenia.map((e: { superseria: number | null }) => e.superseria), [null, 2, 2]);
  assert.equal((await c2.call('GET', '/api/routines')).body[0].exercises[2].supersetGroup, 2);
  assert.deepEqual((await ss([])).json().cwiczenia.map((e: { superseria: number | null }) => e.superseria), [null, null, null]);
  assert.equal((await admin.inject({ method: 'POST', url: '/superseria', payload: { email: login, rutyna: 'Nie ma takiej' } })).statusCode, 404);

  // nadpisanie istniejącej rutyny po nazwie (ta sama rutyna, nowa nazwa i treść)
  const zast = await admin.inject({
    method: 'POST',
    url: '/rutyna',
    payload: { email: login, zastap: rs[0].name, rutyna: { name: 'Upper', exercises: [{ slug: 'v-up', sets: [{ reps: 15 }] }] } },
  });
  assert.equal(zast.statusCode, 200, zast.body);
  const rs2 = (await c2.call('GET', '/api/routines')).body;
  assert.equal(rs2.length, rs.length);
  assert.equal(rs2.find((r: { id: string }) => r.id === rs[0].id).name, 'Upper');
  assert.equal((await admin.inject({ method: 'POST', url: '/rutyna', payload: { email: login, zastap: 'Nie ma takiej', rutyna: { name: 'x', exercises: [] } } })).statusCode, 404);

  // trening z przeszłości → kolumna „Poprzednio”
  const tr = await admin.inject({
    method: 'POST',
    url: '/trening',
    payload: {
      email: login,
      trening: {
        name: 'Góra (Hevy)',
        startedAt: '2026-12-15T17:00:00Z',
        endedAt: '2026-12-15T18:10:00Z',
        exercises: [{ slug: 'incline-chest-press-machine', sets: [{ weightKg: 100, reps: 8 }, { weightKg: 93, reps: 6 }] }],
      },
    },
  });
  assert.equal(tr.statusCode, 200, tr.body);
  const exId = rs[0].exercises[0].exerciseId;
  const prev = (await c2.call('GET', `/api/exercises/previous?ids=${exId}`)).body;
  assert.deepEqual(prev[exId].map((x: { weightKg: number; reps: number }) => [x.weightKg, x.reps]), [[100, 8], [93, 6]]);
  const czas = (o: object) => admin.inject({ method: 'POST', url: '/czas', payload: { email: login, ...o } });
  const przed = (await czas({})).json().treningi[0];
  const nowy = { id: przed.id, startedAt: '2026-12-09T19:07:33+01:00', endedAt: '2026-12-09T20:15:09+01:00' };
  const po = (await czas(nowy)).json();
  assert.equal(po.bylo.start, przed.start);
  assert.deepEqual([po.jest.start, po.jest.koniec], ['2026-12-09T18:07:33.000Z', '2026-12-09T19:15:09.000Z']);
  assert.equal((await czas({ ...nowy, endedAt: nowy.startedAt })).statusCode, 400);
  assert.equal((await czas({ ...nowy, id: crypto.randomUUID() })).statusCode, 404);
  assert.equal((await czas({ id: przed.id })).statusCode, 400);
  await czas({ id: przed.id, startedAt: przed.start, endedAt: przed.koniec });

  const zlyTr = await admin.inject({ method: 'POST', url: '/trening', payload: { email: login, trening: { name: 'x', startedAt: '2026-12-15T18:00:00Z', endedAt: '2026-12-15T17:00:00Z', exercises: [{ slug: 'v-up', sets: [] }] } } });
  assert.equal(zlyTr.statusCode, 400);
});

test('DELETE /api/me needs the password and removes the account', async () => {
  const { app: a, db } = await app();
  const e = email('del');
  const c = new Client(a);
  assert.equal((await c.register({ email: e, password: HASLO, displayName: 'Del' })).status, 200);
  assert.equal((await c.call('DELETE', '/api/me', { password: 'zle-haslo-1' })).status, 400);
  const ok = await c.call('DELETE', '/api/me', { password: HASLO });
  assert.equal(ok.status, 200);
  assert.equal((await db.select().from(users).where(eq(users.email, e))).length, 0);
  assert.equal((await c.call('GET', '/api/auth/me')).status, 401);
});

test('auth rate limit and admin backup', async () => {
  const { app: a, db, handle, config } = await app();
  // 60 żądań / min na adres do /api/auth/*
  let last = 0;
  for (let i = 0; i < 61; i++) last = (await a.inject({ url: '/api/auth/rejestracja', remoteAddress: '198.51.100.200' })).statusCode;
  assert.equal(last, 429);

  // kopia: zrzut PGlite przez kanał admina i sprawdzenie jak kopia-sprawdz
  const admin = await buildAdminApp({ db, config, pglite: handle.pglite });
  apps.push(admin);
  const dump = await admin.inject({ method: 'POST', url: '/kopia' });
  assert.equal(dump.statusCode, 200);
  assert.equal(dump.headers['content-type'], 'application/gzip');
  const wynik = await sprawdzKopie(dump.rawPayload);
  assert.ok(wynik.users >= 1);
  assert.equal(typeof wynik.workouts, 'number');
  await assert.rejects(sprawdzKopie(Buffer.from('to nie jest kopia, tylko tekst, który ma ponad sto bajtów długości i nie zaczyna się od nagłówka gzip.')));
  const noPg = await buildAdminApp({ db, config, pglite: null });
  apps.push(noPg);
  assert.equal((await noPg.inject({ method: 'POST', url: '/kopia' })).statusCode, 501);
});

test('PGlite single-writer lock file', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tanq-lock-'));
  const data = path.join(dir, 'pglite');
  const release = lockDataDir(data);
  const pidZBlokady = () => fs.readFileSync(`${data}.lock`, 'utf8').split('\n')[0];
  assert.equal(pidZBlokady(), String(process.pid));
  assert.throws(() => lockDataDir(data), /już otwarta/);
  release();
  assert.ok(!fs.existsSync(`${data}.lock`));
  fs.writeFileSync(`${data}.lock`, '999999999'); // proces, którego nie ma
  const again = lockDataDir(data);
  assert.equal(pidZBlokady(), String(process.pid));
  again();
  if (fs.existsSync('/proc/sys/kernel/random/boot_id')) {
    // blokada z poprzedniego uruchomienia systemu: PID (tu żywy) należy już do kogoś innego — przejmujemy
    fs.writeFileSync(`${data}.lock`, `${process.pid}\ninne-uruchomienie\n`);
    lockDataDir(data)();
  }
  fs.rmSync(dir, { recursive: true, force: true });
});
