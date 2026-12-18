import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { integrations } from '../src/db/schema.js';
import { czasLokalny, opisTreningu } from '../src/lib/integracje/index.js';
import { sprawdzAdres, type ZapytanieHttp } from '../src/lib/integracje/siec.js';
import { Szyfr } from '../src/lib/integracje/szyfr.js';
import { ConfigError, loadConfig } from '../src/config.js';
import { Client, newApp, sharedDb } from './pomocnik.js';

const apps: { close: () => Promise<unknown> }[] = [];
after(async () => {
  for (const a of apps) await a.close();
  await (await sharedDb()).close();
});

const KLUCZE = { STRAVA_CLIENT_ID: '123', STRAVA_CLIENT_SECRET: 'sekret-s', WHOOP_CLIENT_ID: 'w-id', WHOOP_CLIENT_SECRET: 'sekret-w' };

/** Udawana Strava i WHOOP: zapisuje zapytania, odpowiada jak prawdziwe API. */
function udawanaSiec() {
  const zapytania: ZapytanieHttp[] = [];
  let licznik = 0;
  const stan = { stravaRefresh: 'r-strava-1', whoopRefresh: 'r-whoop-1', aktywnosci: 0, odwolane: [] as string[] };
  const siec = async (z: ZapytanieHttp) => {
    sprawdzAdres(z.url);
    zapytania.push(z);
    const u = new URL(z.url);
    const f = new URLSearchParams(z.body ?? '');
    const ok = (o: unknown, status = 200) => ({ status, body: JSON.stringify(o) });
    if (u.pathname === '/oauth/token') {
      if (f.get('grant_type') === 'authorization_code') return ok({ access_token: 'a-strava-1', refresh_token: stan.stravaRefresh, expires_at: Math.floor(Date.now() / 1000) + 21600, athlete: { id: 777 } });
      if (f.get('refresh_token') !== stan.stravaRefresh) return ok({ message: 'Bad Request' }, 400);
      stan.stravaRefresh = `r-strava-${++licznik + 1}`;
      return ok({ access_token: `a-strava-${licznik + 1}`, refresh_token: stan.stravaRefresh, expires_at: Math.floor(Date.now() / 1000) + 21600 });
    }
    if (u.pathname === '/oauth/revoke') {
      stan.odwolane.push('strava:' + f.get('token'));
      return ok({});
    }
    if (u.pathname === '/api/v3/activities' && z.method === 'POST') {
      stan.aktywnosci++;
      return ok({ id: 9000 + stan.aktywnosci, sport_type: f.get('sport_type') }, 201);
    }
    if (u.pathname === '/oauth/oauth2/token') {
      if (f.get('grant_type') === 'authorization_code') return ok({ access_token: 'a-whoop-1', refresh_token: stan.whoopRefresh, expires_in: 3600, scope: 'offline read:recovery', token_type: 'bearer' });
      stan.whoopRefresh = `r-whoop-${++licznik + 1}`;
      return ok({ access_token: `a-whoop-${licznik + 1}`, refresh_token: stan.whoopRefresh, expires_in: 3600, scope: 'offline' });
    }
    if (u.pathname === '/developer/v2/user/profile/basic') return ok({ user_id: 4242, email: 'x@example.com' });
    if (u.pathname === '/developer/v2/user/access') {
      stan.odwolane.push('whoop');
      return { status: 204, body: '' };
    }
    if (u.pathname === '/developer/v2/recovery') return ok({ records: [{ cycle_id: 1, score_state: 'SCORED', score: { user_calibrating: false, recovery_score: 67, resting_heart_rate: 52, hrv_rmssd_milli: 61.3 } }], next_token: null });
    if (u.pathname === '/developer/v2/cycle') return ok({ records: [{ id: 1, start: '2026-12-18T06:00:00Z', score_state: 'SCORED', score: { strain: 11.234, kilojoule: 8368, average_heart_rate: 70, max_heart_rate: 160 } }] });
    if (u.pathname === '/developer/v2/activity/sleep') {
      return ok({ records: [
        { id: 'n', nap: true, score_state: 'SCORED', score: { stage_summary: {} } },
        { id: 's', nap: false, score_state: 'SCORED', score: { sleep_performance_percentage: 88, sleep_efficiency_percentage: 91, stage_summary: { total_light_sleep_time_milli: 3 * 3600_000, total_slow_wave_sleep_time_milli: 1.5 * 3600_000, total_rem_sleep_time_milli: 2 * 3600_000 } } },
      ] });
    }
    if (u.pathname === '/developer/v2/activity/workout') {
      const start = u.searchParams.get('start')!;
      const a = new Date(Date.parse(start) + 20 * 60_000).toISOString();
      const b = new Date(Date.parse(start) + 80 * 60_000).toISOString();
      return ok({ records: [{ id: 'w1', start: a, end: b, sport_name: 'weightlifting', score_state: 'SCORED', score: { strain: 9.87, average_heart_rate: 118, max_heart_rate: 165, kilojoule: 1255 } }] });
    }
    return ok({ message: 'Not Found' }, 404);
  };
  return { siec, zapytania, stan };
}

async function uzytkownik(env: Record<string, string> = KLUCZE) {
  const s = udawanaSiec();
  const ctx = await newApp(env, { siec: s.siec });
  apps.push(ctx.app);
  const c = new Client(ctx.app);
  const r = await c.register({ email: `i${crypto.randomBytes(4).toString('hex')}@example.com`, password: 'mocne-haslo-42', displayName: 'Ina' });
  assert.equal(r.status, 200);
  return { ...ctx, ...s, c };
}

/** Pełne „połączenie”: start → (zgoda) → callback ze state z adresu autoryzacji. */
async function polacz(c: Client, provider: 'strava' | 'whoop', scope = 'read,activity:write') {
  const s = await c.call('POST', `/api/integrations/${provider}/start`, { timeZone: 'Europe/Warsaw' });
  assert.equal(s.status, 200);
  const url = new URL(s.body.url);
  const state = url.searchParams.get('state')!;
  const cb = await c.call('GET', `/oauth/${provider}/callback?code=kod123&state=${encodeURIComponent(state)}&scope=${encodeURIComponent(scope)}`, undefined, {
    sign: false,
    headers: { 'sec-fetch-site': 'cross-site' },
  });
  return { url, cb };
}

test('integracje: bez kluczy aplikacji usługi są niedostępne', async () => {
  const { c } = await uzytkownik({});
  const l = await c.call('GET', '/api/integrations');
  assert.equal(l.status, 200);
  assert.deepEqual(l.body.map((x: { provider: string; available: boolean }) => [x.provider, x.available]), [['strava', false], ['whoop', false]]);
  assert.equal((await c.call('POST', '/api/integrations/strava/start', {})).status, 503);
});

test('integracje: produkcja bez bramy nie ma sieci', () => {
  const cfg = loadConfig({ NODE_ENV: 'production', BASE_URL: 'https://t.example', PASSWORD_PEPPER: 'a'.repeat(64), ...KLUCZE });
  assert.equal(cfg.bramaSocket, undefined);
  assert.throws(() => loadConfig({ STRAVA_CLIENT_ID: '1' }), ConfigError);
  assert.throws(() => loadConfig({ BRAMA_SOCKET: '127.0.0.1:1' }), /BRAMA_SOCKET/);
});

test('integracje: tylko dozwolone hosty i https', () => {
  assert.throws(() => sprawdzAdres('https://example.com/x'));
  assert.throws(() => sprawdzAdres('http://www.strava.com/x'));
  assert.throws(() => sprawdzAdres('https://www.strava.com:444/x'));
  assert.throws(() => sprawdzAdres('https://u:p@www.strava.com/x'));
  assert.equal(sprawdzAdres('https://api.prod.whoop.com/developer/v2/cycle').hostname, 'api.prod.whoop.com');
});

test('integracje: szyfr tokenów i czas lokalny', () => {
  const s = new Szyfr(crypto.randomBytes(32));
  const z = s.zaszyfruj('tajny-token');
  assert.ok(!z.includes('tajny'));
  assert.equal(s.odszyfruj(z), 'tajny-token');
  assert.throws(() => new Szyfr(crypto.randomBytes(32)).odszyfruj(z), 'inny klucz nie odszyfruje');
  assert.equal(czasLokalny(new Date('2026-12-18T16:05:00Z'), 'Europe/Warsaw'), '2026-12-18T17:05:00+01:00');
  assert.equal(czasLokalny(new Date('2026-07-01T10:00:00Z'), 'Europe/Warsaw'), '2026-07-01T12:00:00+02:00');
});

test('integracje: Strava — połączenie, automatyczne wysłanie, bez duplikatów, odświeżenie i rozłączenie', async () => {
  const { c, db, zapytania, stan, app } = await uzytkownik();
  const { url, cb } = await polacz(c, 'strava');
  assert.equal(url.origin + url.pathname, 'https://www.strava.com/oauth/authorize');
  assert.equal(url.searchParams.get('scope'), 'activity:write');
  assert.equal(url.searchParams.get('redirect_uri'), 'http://localhost:5173/oauth/strava/callback');
  assert.equal(cb.status, 303);
  assert.equal(cb.res.headers.location, '/profile?integracja=strava&wynik=ok');

  // tokeny w bazie tylko zaszyfrowane
  const [w] = await db.select().from(integrations).where(eq(integrations.provider, 'strava')).orderBy(integrations.createdAt);
  assert.ok(!w.accessToken.includes('a-strava') && !w.refreshToken.includes('r-strava'));

  // ten sam state drugi raz nie działa
  const again = await c.call('GET', `/oauth/strava/callback?code=x&state=${url.searchParams.get('state')}&scope=activity:write`, undefined, { sign: false });
  assert.equal(again.res.headers.location, '/profile?integracja=strava&wynik=wygaslo');

  const l = (await c.call('GET', '/api/integrations')).body;
  const st = l.find((x: { provider: string }) => x.provider === 'strava');
  assert.equal(st.connected, true);
  assert.equal(st.externalId, '777');
  assert.equal(st.settings.autoUpload, true);
  assert.equal(st.settings.timeZone, 'Europe/Warsaw');

  const ex = (await c.call('GET', '/api/exercises')).body as { id: string }[];
  const wk = await c.call('POST', '/api/workouts', {
    name: 'Push',
    startedAt: '2026-12-18T16:00:00Z',
    endedAt: '2026-12-18T17:10:00Z',
    exercises: [{ exerciseId: ex[0].id, sets: [{ weightKg: 32.5, reps: 12 }, { weightKg: 32.5, reps: 9 }] }],
  });
  assert.equal(wk.status, 200);
  await Promise.all([...app.integracje.wTle]);
  const post = zapytania.find((z) => z.url === 'https://www.strava.com/api/v3/activities')!;
  const f = new URLSearchParams(post.body);
  assert.equal(f.get('sport_type'), 'WeightTraining');
  assert.equal(f.get('start_date_local'), '2026-12-18T17:00:00+01:00');
  assert.equal(f.get('elapsed_time'), '4200');
  assert.match(f.get('description')!, /32,5 kg × 12, 32,5 kg × 9/);
  assert.equal(post.headers!.authorization, 'Bearer a-strava-1');

  const s1 = await c.call('GET', `/api/workouts/${wk.body.id}/integrations`);
  assert.equal(s1.body.strava.status, 'ok');
  assert.equal(s1.body.strava.url, 'https://www.strava.com/activities/9001');
  assert.equal(s1.body.whoop, null);
  const s2 = await c.call('POST', `/api/workouts/${wk.body.id}/strava`, {});
  assert.equal(s2.body.activityId, '9001');
  assert.equal(stan.aktywnosci, 1, 'drugi raz ta sama aktywność nie powstaje');

  // wygasły token → odświeżenie (refresh token rotuje)
  await db.update(integrations).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(integrations.id, w.id));
  const wk2 = await c.call('POST', '/api/workouts', { name: 'Pull', startedAt: '2026-12-19T16:00:00Z', endedAt: '2026-12-19T17:00:00Z', exercises: [{ exerciseId: ex[0].id, sets: [{ weightKg: 10, reps: 8 }] }] });
  await Promise.all([...app.integracje.wTle]);
  assert.equal(stan.aktywnosci, 2);
  assert.equal((await c.call('GET', `/api/workouts/${wk2.body.id}/integrations`)).body.strava.status, 'ok');
  assert.equal(stan.stravaRefresh, 'r-strava-2');

  // wyłączone automatyczne wysyłanie
  assert.equal((await c.call('PATCH', '/api/integrations/strava', { autoUpload: false })).body.settings.autoUpload, false);
  await c.call('POST', '/api/workouts', { name: 'Legs', startedAt: '2026-12-20T16:00:00Z', endedAt: '2026-12-20T17:00:00Z', exercises: [{ exerciseId: ex[0].id, sets: [{ weightKg: 10, reps: 8 }] }] });
  await Promise.all([...app.integracje.wTle]);
  assert.equal(stan.aktywnosci, 2);

  assert.equal((await c.call('DELETE', '/api/integrations/strava')).status, 200);
  assert.deepEqual(stan.odwolane, ['strava:r-strava-2']);
  assert.equal((await db.select().from(integrations).where(and(eq(integrations.id, w.id)))).length, 0);
});

test('integracje: Strava bez zgody activity:write i po odmowie', async () => {
  const { c } = await uzytkownik();
  assert.equal((await polacz(c, 'strava', 'read')).cb.res.headers.location, '/profile?integracja=strava&wynik=zakres');
  const s = await c.call('POST', '/api/integrations/strava/start', {});
  const state = new URL(s.body.url).searchParams.get('state')!;
  const r = await c.call('GET', `/oauth/strava/callback?state=${encodeURIComponent(state)}&error=access_denied`, undefined, { sign: false });
  assert.equal(r.res.headers.location, '/profile?integracja=strava&wynik=odmowa');
  assert.equal((await c.call('GET', '/api/integrations')).body[0].connected, false);
});

test('integracje: WHOOP — podsumowanie dnia i dane treningu', async () => {
  const { c, stan } = await uzytkownik();
  const { url, cb } = await polacz(c, 'whoop');
  assert.equal(url.origin + url.pathname, 'https://api.prod.whoop.com/oauth/oauth2/auth');
  assert.match(url.searchParams.get('scope')!, /\boffline\b/);
  assert.ok(url.searchParams.get('state')!.length >= 8);
  assert.equal(cb.res.headers.location, '/profile?integracja=whoop&wynik=ok');

  const p = await c.call('GET', '/api/whoop/summary');
  assert.equal(p.status, 200);
  assert.deepEqual(p.body.recovery, { score: 67, hrv: 61.3, rhr: 52, calibrating: false });
  assert.deepEqual(p.body.sleep, { performance: 88, hours: 6.5, efficiency: 91 });
  assert.equal(p.body.cycle.strain, 11.2);
  assert.equal(p.body.cycle.kcal, 2000);

  const ex = (await c.call('GET', '/api/exercises')).body as { id: string }[];
  const wk = await c.call('POST', '/api/workouts', { name: 'Upper', startedAt: '2026-12-18T16:00:00Z', endedAt: '2026-12-18T17:00:00Z', exercises: [{ exerciseId: ex[0].id, sets: [{ weightKg: 10, reps: 8 }] }] });
  const i = await c.call('GET', `/api/workouts/${wk.body.id}/integrations`);
  assert.equal(i.status, 200);
  assert.equal(i.body.strava, null);
  assert.equal(i.body.whoop.workout.strain, 9.9);
  assert.equal(i.body.whoop.workout.avgHr, 118);
  assert.equal(i.body.whoop.workout.kcal, 300);

  await c.call('DELETE', '/api/integrations/whoop');
  assert.deepEqual(stan.odwolane, ['whoop']);
  assert.equal((await c.call('GET', '/api/whoop/summary')).status, 409);
});

test('integracje: cudzy trening i nieznana usługa', async () => {
  const a = await uzytkownik();
  const b = await uzytkownik();
  await polacz(a.c, 'strava');
  const ex = (await b.c.call('GET', '/api/exercises')).body as { id: string }[];
  const wk = await b.c.call('POST', '/api/workouts', { name: 'B', startedAt: '2026-12-18T16:00:00Z', endedAt: '2026-12-18T17:00:00Z', exercises: [{ exerciseId: ex[0].id, sets: [{ weightKg: 10, reps: 8 }] }] });
  assert.equal((await a.c.call('POST', `/api/workouts/${wk.body.id}/strava`, {})).status, 404);
  assert.equal((await a.c.call('POST', '/api/integrations/garmin/start', {})).status, 400);
  assert.equal((await a.c.call('GET', '/oauth/garmin/callback?state=x', undefined, { sign: false })).status, 404);
  assert.equal((await a.c.call('GET', '/api/integrations', undefined, { sign: false })).status, 401);
});

test('integracje: opis treningu', () => {
  const opis = opisTreningu({
    id: 'x', name: 'Push', notes: '', routineId: null, startedAt: new Date(), endedAt: new Date(), durationS: 4380, volumeKg: 1234.5, setCount: 3, prCount: 1,
    exercises: [
      { exerciseId: 'e', name: 'Podciąganie', slug: null, muscleGroup: 'lats', secondaryMuscles: [], equipment: 'bodyweight', type: 'weighted_bodyweight', notes: '', supersetGroup: null,
        sets: [{ id: '1', type: 'warmup', weightKg: 0, reps: 5, durationS: null, distanceM: null, rpe: null, completed: true, records: [] }, { id: '2', type: 'normal', weightKg: 10, reps: 8, durationS: null, distanceM: null, rpe: null, completed: true, records: [] }, { id: '3', type: 'normal', weightKg: 10, reps: 8, durationS: null, distanceM: null, rpe: null, completed: false, records: [] }] },
    ],
  });
  assert.equal(opis, '1 h 13 min · 1234,5 kg · serie: 3 · rekordy: 1\n\nPodciąganie\nR 5, +10 kg × 8\n\nZapisane w TANQ');
});

test('integracje: plik TCX dla Stravy bez kluczy API', async () => {
  const a = await uzytkownik({});
  const b = await uzytkownik({});
  const ex = (await a.c.call('GET', '/api/exercises')).body as { id: string }[];
  const wk = await a.c.call('POST', '/api/workouts', { name: 'Push & <Pull>', startedAt: '2026-12-18T16:00:00Z', endedAt: '2026-12-18T16:02:10Z', exercises: [{ exerciseId: ex[0].id, sets: [{ weightKg: 10, reps: 8 }] }] });
  const r = await a.c.call('GET', `/api/workouts/${wk.body.id}/strava-file`);
  assert.equal(r.status, 200);
  const { fileName, content } = r.body as { fileName: string; content: string };
  assert.equal(fileName, 'TANQ-2026-12-18-Push-Pull.tcx');
  assert.match(content, /<Activity Sport="Other">\s*<Id>2026-12-18T16:00:00Z<\/Id>/);
  assert.match(content, /<TotalTimeSeconds>130<\/TotalTimeSeconds>/);
  assert.equal((content.match(/<Trackpoint>/g) ?? []).length, 6); // 0, 30, … 120, 130 s
  assert.match(content, /<Time>2026-12-18T16:02:10Z<\/Time>/);
  assert.match(content, /<Notes>Push &amp; &lt;Pull&gt;\n\n/);
  assert.equal((await b.c.call('GET', `/api/workouts/${wk.body.id}/strava-file`)).status, 404);
});
