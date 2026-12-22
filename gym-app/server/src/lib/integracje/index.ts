import crypto from 'node:crypto';
import { and, desc, eq, lt, or } from 'drizzle-orm';
import type { DB } from '../../db/index.js';
import type { Config } from '../../config.js';
import { integrations, oauthStates, workoutExports, workouts, type IntegrationSettings, type Provider } from '../../db/schema.js';
import { HttpError } from '../http.js';
import { zapiszDziennik } from '../auth.js';
import { buildWorkouts, loadWorkout, type ApiWorkout } from '../../routes/workouts.js';
import { loadUserSets } from '../queries.js';
import { aktywnosc, bezDubli, type Aktywnosc } from './aktywnosci.js';
import { analizuj, poranekPo, poranekPrzed, type Analiza, type Dzien, type Poranek } from './analiza.js';
import { BladUslugi, DOSTAWCY, DROPBOX_API, DROPBOX_PLIKI, WHOOP_API, json, type Tokeny } from './dostawcy.js';
import { csvTreningow, tcxTreningu } from './plik.js';
import { Szyfr } from './szyfr.js';
import { BladSieci, wybierzTransport, type Transport } from './siec.js';

export const PROVIDERS: Provider[] = ['strava', 'whoop', 'dropbox'];
const STATE_MIN = 10;
/** token odświeżamy, gdy zostało mniej niż tyle */
const ZAPAS_MS = 5 * 60_000;
const CACHE_MS = 5 * 60_000;
const MAKS_CACHE = 2000;
/** okres analizy „WHOOP a trening” */
const ANALIZA_MS = 120 * 24 * 3600_000;
/** strony po 25 wpisów (limit WHOOP) */
const MAKS_STRON = 12;

const sha = (s: string) => crypto.createHash('sha256').update(s).digest('hex');

export function poprawnaStrefa(tz: unknown): string | undefined {
  if (typeof tz !== 'string' || tz.length > 64 || !/^[A-Za-z0-9_+\-/]+$/.test(tz)) return undefined;
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
    return tz;
  } catch {
    return undefined;
  }
}

/** Lokalny czas w strefie jako ISO 8601 z przesunięciem, np. 2026-12-18T17:05:00+01:00 (start_date_local Stravy). */
export function czasLokalny(d: Date, tz = 'Europe/Warsaw'): string {
  const czesci = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  const sciana = `${czesci.year}-${czesci.month}-${czesci.day}T${czesci.hour}:${czesci.minute}:${czesci.second}`;
  const offMin = Math.round((Date.parse(sciana + 'Z') - Math.floor(d.getTime() / 1000) * 1000) / 60_000);
  const z = offMin >= 0 ? '+' : '-';
  const a = Math.abs(offMin);
  return `${sciana}${z}${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`;
}

const liczba = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');

function czasTrwania(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  return h ? `${h} h ${m} min` : `${m} min`;
}

/** Polska odmiana liczebnika: 1 seria, 2–4 serie, 5+ serii (12–14 serii, 22–24 serie). */
function odmiana(n: number, jeden: string, kilka: string, wiele: string): string {
  if (n === 1) return `1 ${jeden}`;
  const j = n % 10;
  const d = n % 100;
  return `${n} ${j >= 2 && j <= 4 && (d < 12 || d > 14) ? kilka : wiele}`;
}

/**
 * Opis aktywności w Stravie: podsumowanie, potem jedno ćwiczenie w linii, serie o tym samym ciężarze zebrane razem
 * („36 kg × 12, 10, 8”). FitnessSyncer gubi znaki nowej linii, więc każde ćwiczenie zaczyna się od „•” — po sklejeniu
 * w jeden akapit opis nadal da się czytać.
 */
export function opisTreningu(w: ApiWorkout): string {
  const naglowek = [
    'Zapisane w TANQ',
    czasTrwania(w.durationS),
    `${liczba(w.volumeKg)} kg`,
    odmiana(w.setCount, 'seria', 'serie', 'serii'),
    ...(w.prCount ? [odmiana(w.prCount, 'rekord', 'rekordy', 'rekordów')] : []),
  ].join(' · ');
  const linie = [naglowek];
  for (const e of w.exercises) {
    const grupy: { klucz: string; wartosci: string[]; koniec: string }[] = [];
    for (const s of e.sets.filter((x) => x.completed)) {
      let klucz: string;
      let wartosc: string;
      let koniec = '';
      if (s.durationS !== null && (e.type === 'duration' || e.type === 'distance_duration')) {
        klucz = '';
        wartosc = [s.distanceM ? `${liczba(s.distanceM)} m` : '', `${s.durationS} s`].filter(Boolean).join(' ');
      } else {
        if (s.reps === null) continue;
        const ciezar = s.weightKg !== null && s.weightKg > 0 ? `${e.type === 'weighted_bodyweight' ? '+' : ''}${liczba(s.weightKg)} kg` : '';
        klucz = ciezar ? `${ciezar} × ` : '';
        wartosc = String(s.reps);
        if (!ciezar) koniec = ' powt.';
      }
      if (s.type === 'warmup') klucz = `rozgrzewka ${klucz}`;
      const ost = grupy[grupy.length - 1];
      if (ost && ost.klucz === klucz) ost.wartosci.push(wartosc);
      else grupy.push({ klucz, wartosci: [wartosc], koniec });
    }
    if (!grupy.length) continue;
    const tekst = grupy
      .map((g) => `${g.klucz}${g.wartosci.join(', ')}${g.koniec}`)
      .join('; ');
    linie.push(`• ${e.name}: ${tekst}`);
  }
  return linie.join('\n').slice(0, 3800);
}

interface Wpis<T> {
  t: number;
  v: T;
}

export interface WhoopPodsumowanie {
  recovery: { score: number; hrv: number | null; rhr: number | null; calibrating: boolean } | null;
  sleep: { performance: number | null; hours: number; efficiency: number | null } | null;
  cycle: { strain: number; kcal: number | null; start: string } | null;
}

export interface WhoopTrening {
  sport: string;
  strain: number | null;
  avgHr: number | null;
  maxHr: number | null;
  kcal: number | null;
  start: string;
  end: string;
}

/** Integracje Strava i WHOOP: OAuth, tokeny (szyfrowane, odświeżane), wysyłanie treningów, odczyt WHOOP. */
export class Integracje {
  private szyfr: Szyfr;
  private transport: Transport | null;
  private blokady = new Map<string, Promise<string>>();
  private cache = new Map<string, Wpis<unknown>>();

  constructor(
    private db: DB,
    private cfg: Config,
    transport?: Transport | null,
    /** do testów: zadania w tle (wysyłanie) zbierane, żeby dało się na nie poczekać */
    public wTle: Set<Promise<unknown>> = new Set(),
  ) {
    this.szyfr = new Szyfr(cfg.pepper);
    this.transport = transport === undefined ? wybierzTransport(cfg) : transport;
  }

  dostepny(p: Provider): boolean {
    return !!this.cfg[p] && !!this.transport;
  }

  redirectUri(p: Provider): string {
    return `${this.cfg.baseUrl}/oauth/${p}/callback`;
  }

  private siec(): Transport {
    if (!this.transport) throw new HttpError(503, 'Połączenia z innymi usługami są wyłączone na tym serwerze');
    return this.transport;
  }

  private app(p: Provider) {
    const a = this.cfg[p];
    if (!a || !this.transport) throw new HttpError(503, `${DOSTAWCY[p].etykieta}: połączenie nie jest jeszcze skonfigurowane na serwerze`);
    return a;
  }

  /* ---------------------------------------------------------------- OAuth */

  async start(userId: string, p: Provider, settings: IntegrationSettings): Promise<string> {
    const app = this.app(p);
    const state = crypto.randomBytes(24).toString('base64url');
    await this.db.delete(oauthStates).where(lt(oauthStates.expiresAt, new Date()));
    await this.db.insert(oauthStates).values({ hash: sha(state), userId, provider: p, settings, expiresAt: new Date(Date.now() + STATE_MIN * 60_000) });
    return DOSTAWCY[p].authorizeUrl(app, this.redirectUri(p), state);
  }

  /** Powrót z ekranu zgody. Zwraca wynik do pokazania w aplikacji (nigdy nie rzuca z treścią odpowiedzi usługi). */
  async callback(p: Provider, q: { code?: string; state?: string; scope?: string; error?: string }): Promise<'ok' | 'odmowa' | 'blad' | 'zakres' | 'wygaslo'> {
    if (!q.state || q.state.length > 200) return 'wygaslo';
    const [st] = await this.db.delete(oauthStates).where(eq(oauthStates.hash, sha(q.state))).returning();
    if (!st || st.provider !== p || st.expiresAt < new Date()) return 'wygaslo';
    if (q.error) return 'odmowa';
    if (!q.code || q.code.length > 500) return 'blad';
    const d = DOSTAWCY[p];
    if (p === 'strava' && !d.zakresOk(q.scope ?? '')) return 'zakres';
    let tk: Tokeny;
    try {
      tk = await d.wymiana(this.siec(), this.app(p), q.code, this.redirectUri(p));
    } catch (e) {
      console.error(`[integracje] ${p}: wymiana kodu nie powiodła się:`, (e as Error).message);
      return 'blad';
    }
    const values = {
      externalId: tk.externalId ?? '',
      scope: q.scope || tk.scope,
      accessToken: this.szyfr.zaszyfruj(tk.accessToken),
      refreshToken: this.szyfr.zaszyfruj(tk.refreshToken),
      expiresAt: tk.expiresAt,
      lastError: null,
    };
    const settings: IntegrationSettings = p === 'whoop' ? { ...st.settings } : { autoUpload: true, ...st.settings };
    await this.db
      .insert(integrations)
      .values({ userId: st.userId, provider: p, settings, ...values })
      .onConflictDoUpdate({ target: [integrations.userId, integrations.provider], set: { ...values, settings } });
    this.czyscCache(st.userId);
    await zapiszDziennik(this.db, st.userId, 'integracja_polaczona', p);
    if (p === 'dropbox') await this.folderDropboxa(st.userId);
    return 'ok';
  }

  async lista(userId: string) {
    const rows = await this.db.select().from(integrations).where(eq(integrations.userId, userId));
    return PROVIDERS.map((p) => {
      const r = rows.find((x) => x.provider === p);
      return {
        provider: p,
        available: this.dostepny(p),
        connected: !!r,
        connectedAt: r?.createdAt ?? null,
        externalId: r?.externalId || null,
        settings: r?.settings ?? {},
        lastError: r?.lastError ?? null,
      };
    });
  }

  private async wiersz(userId: string, p: Provider) {
    const [r] = await this.db.select().from(integrations).where(and(eq(integrations.userId, userId), eq(integrations.provider, p))).limit(1);
    return r ?? null;
  }

  async ustawienia(userId: string, p: Provider, zmiany: IntegrationSettings) {
    const r = await this.wiersz(userId, p);
    if (!r) throw new HttpError(404, 'Konto nie jest połączone');
    const settings = { ...r.settings, ...zmiany };
    await this.db.update(integrations).set({ settings }).where(eq(integrations.id, r.id));
    return settings;
  }

  async rozlacz(userId: string, p: Provider) {
    const r = await this.wiersz(userId, p);
    if (!r) return;
    // najpierw odwołanie zgody w usłudze (najlepiej jak się da), potem usunięcie tokenów u nas — zawsze
    try {
      const app = this.cfg[p];
      if (app && this.transport) await DOSTAWCY[p].odwolaj(this.transport, app, this.szyfr.odszyfruj(r.accessToken), this.szyfr.odszyfruj(r.refreshToken));
    } catch (e) {
      console.error(`[integracje] ${p}: odwołanie zgody nie powiodło się:`, (e as Error).message);
    }
    await this.db.delete(integrations).where(eq(integrations.id, r.id));
    this.czyscCache(userId);
    await zapiszDziennik(this.db, userId, 'integracja_rozlaczona', p);
  }

  /* --------------------------------------------------------------- tokeny */

  /** Ważny token dostępu (odświeżany pod blokadą: refresh tokeny Stravy i WHOOP są jednorazowe). */
  private token(userId: string, p: Provider, wymus = false): Promise<string> {
    const klucz = `${userId}:${p}`;
    const trwa = this.blokady.get(klucz);
    if (trwa) return trwa;
    const zadanie = (async () => {
      const r = await this.wiersz(userId, p);
      if (!r) throw new HttpError(409, `${DOSTAWCY[p].etykieta}: konto nie jest połączone`);
      if (!wymus && r.expiresAt.getTime() - Date.now() > ZAPAS_MS) return this.szyfr.odszyfruj(r.accessToken);
      let tk: Tokeny;
      try {
        tk = await DOSTAWCY[p].odswiez(this.siec(), this.app(p), this.szyfr.odszyfruj(r.refreshToken));
      } catch (e) {
        if (e instanceof BladUslugi && (e.status === 400 || e.status === 401)) {
          await this.db.update(integrations).set({ lastError: 'Połączenie wygasło — połącz konto ponownie' }).where(eq(integrations.id, r.id));
          throw new HttpError(409, `${DOSTAWCY[p].etykieta}: połączenie wygasło — połącz konto ponownie`);
        }
        throw this.blad(p, e);
      }
      await this.db
        .update(integrations)
        .set({ accessToken: this.szyfr.zaszyfruj(tk.accessToken), refreshToken: this.szyfr.zaszyfruj(tk.refreshToken), expiresAt: tk.expiresAt, lastError: null })
        .where(eq(integrations.id, r.id));
      return tk.accessToken;
    })().finally(() => this.blokady.delete(klucz));
    this.blokady.set(klucz, zadanie);
    return zadanie;
  }

  private blad(p: Provider, e: unknown): Error {
    if (e instanceof HttpError) return e;
    console.error(`[integracje] ${p}:`, (e as Error).message);
    if (e instanceof BladUslugi && e.status === 429) return new HttpError(429, `${DOSTAWCY[p].etykieta}: za dużo zapytań — spróbuj za kilka minut`);
    if (e instanceof BladSieci || e instanceof BladUslugi) return new HttpError(502, `${DOSTAWCY[p].etykieta} nie odpowiada — spróbuj później`);
    return e as Error;
  }

  /** Zapytanie do API usługi z tokenem; przy 401 jedno odświeżenie i ponowienie. */
  private async api(userId: string, p: Provider, z: { url: string; method: 'GET' | 'POST'; body?: string; form?: boolean; headers?: Record<string, string> }) {
    const t = this.siec();
    for (let proba = 0; proba < 2; proba++) {
      const access = await this.token(userId, p, proba > 0);
      let r;
      try {
        r = await t({
          url: z.url,
          method: z.method,
          body: z.body,
          headers: { authorization: `Bearer ${access}`, accept: 'application/json', ...(z.form ? { 'content-type': 'application/x-www-form-urlencoded' } : {}), ...z.headers },
        });
      } catch (e) {
        throw this.blad(p, e);
      }
      if (r.status === 401 && proba === 0) continue;
      try {
        return json(r.status, r.body, DOSTAWCY[p].etykieta);
      } catch (e) {
        throw this.blad(p, e);
      }
    }
    throw new HttpError(409, `${DOSTAWCY[p].etykieta}: połączenie wygasło — połącz konto ponownie`);
  }

  /* --------------------------------------------------------------- Strava */

  /** Po zapisaniu nowego treningu: wysyłka do Stravy w tle, gdy włączona. Nigdy nie rzuca. */
  poZapisie(userId: string, workoutId: string) {
    const wTle = (p: Provider, f: () => Promise<unknown>) => {
      if (!this.dostepny(p)) return;
      const z = (async () => {
        const r = await this.wiersz(userId, p);
        if (!r || r.settings.autoUpload === false) return;
        await f();
      })()
        .catch((e) => console.error(`[integracje] ${p}: automatyczne wysłanie nie powiodło się:`, (e as Error).message))
        .finally(() => this.wTle.delete(z));
      this.wTle.add(z);
    };
    wTle('strava', () => this.wyslijDoStravy(userId, workoutId));
    wTle('dropbox', () => this.wyslijDoDropboxa(userId, workoutId));
  }

  /* -------------------------------------------------------------- Dropbox */

  /** Folder „strength” od razu po połączeniu — żeby tapiriik miał co wskazać jako folder synchronizacji (/Apps/TANQ). */
  private async folderDropboxa(userId: string) {
    try {
      await this.api(userId, 'dropbox', {
        url: `${DROPBOX_API}/2/files/create_folder_v2`,
        method: 'POST',
        body: JSON.stringify({ path: '/strength', autorename: false }),
        headers: { 'content-type': 'application/json' },
      });
    } catch {
      /* już istnieje (409) albo chwilowy błąd — pierwszy wysłany trening i tak założy folder */
    }
  }

  /**
   * Plik TCX treningu do folderu aplikacji w Dropboxie: /Apps/<aplikacja>/strength/TANQ-….tcx. Stamtąd tapiriik
   * (tapiriik.com, folder synchronizacji = folder aplikacji) wysyła go do Stravy jako „Weight Training” — typ bierze
   * z nazwy folderu „strength”, nazwę aktywności z pierwszej linii Notes. Nazwa pliku bez nazwy treningu, żeby
   * żadne słowo (np. „row”, „run”) nie zmieniło typu. Ponowne wysłanie nadpisuje ten sam plik.
   * Obok /fitnesssyncer/treningi.csv: ostatnie wysłane treningi dla FitnessSyncer (Dropbox → Strava raz na dobę).
   */
  async wyslijDoDropboxa(userId: string, workoutId: string): Promise<{ status: string; path: string }> {
    const w = await loadWorkout(this.db, userId, workoutId);
    if (!w) throw new HttpError(404, 'Nie znaleziono treningu');
    const r = await this.wiersz(userId, 'dropbox');
    if (!r) throw new HttpError(409, 'Dropbox nie jest połączony');
    const start = new Date(w.startedAt).toISOString();
    const path = `/strength/TANQ-${start.slice(0, 10)}_${start.slice(11, 16).replace(':', '-')}-${workoutId.slice(0, 8)}.tcx`;
    await this.db
      .insert(workoutExports)
      .values({ workoutId, provider: 'dropbox', status: 'pending' })
      .onConflictDoUpdate({ target: [workoutExports.workoutId, workoutExports.provider], set: { status: 'pending', error: null, createdAt: new Date() } });
    const gdzie = and(eq(workoutExports.workoutId, workoutId), eq(workoutExports.provider, 'dropbox'));
    try {
      const pliki = [
        [path, tcxTreningu(w).content],
        ['/fitnesssyncer/treningi.csv', csvTreningow(await this.ostatnieDoDropboxa(userId))],
      ];
      for (const [sciezka, body] of pliki) {
        await this.api(userId, 'dropbox', {
          url: `${DROPBOX_PLIKI}/2/files/upload`,
          method: 'POST',
          body,
          headers: { 'content-type': 'application/octet-stream', 'dropbox-api-arg': JSON.stringify({ path: sciezka, mode: 'overwrite', autorename: false, mute: true }) },
        });
      }
      await this.db.update(workoutExports).set({ status: 'ok', externalId: path, error: null }).where(gdzie);
      return { status: 'ok', path };
    } catch (e) {
      const msg = e instanceof HttpError ? e.message : 'Nie udało się wysłać';
      await this.db.update(workoutExports).set({ status: 'error', error: msg.slice(0, 300) }).where(gdzie);
      throw e;
    }
  }

  /** Ostatnie treningi przeznaczone do Dropboxa (najnowsze pierwsze): pominięta doba w FitnessSyncer nic nie gubi. */
  private async ostatnieDoDropboxa(userId: string) {
    const wiersze = await this.db
      .select({ w: workouts })
      .from(workouts)
      .innerJoin(workoutExports, and(eq(workoutExports.workoutId, workouts.id), eq(workoutExports.provider, 'dropbox')))
      .where(eq(workouts.userId, userId))
      .orderBy(desc(workouts.startedAt))
      .limit(30);
    return buildWorkouts(this.db, userId, wiersze.map((x) => x.w));
  }

  async eksport(workoutId: string, p: Provider) {
    const [e] = await this.db.select().from(workoutExports).where(and(eq(workoutExports.workoutId, workoutId), eq(workoutExports.provider, p))).limit(1);
    return e ?? null;
  }

  /** Tworzy aktywność „WeightTraining” w Stravie (raz na trening; nieudaną próbę można powtórzyć). */
  async wyslijDoStravy(userId: string, workoutId: string): Promise<{ status: string; activityId: string | null; url: string | null }> {
    const w = await loadWorkout(this.db, userId, workoutId);
    if (!w) throw new HttpError(404, 'Nie znaleziono treningu');
    const r = await this.wiersz(userId, 'strava');
    if (!r) throw new HttpError(409, 'Strava nie jest połączona');
    // rezerwacja: tylko jedna wysyłka na trening (pending/ok blokują kolejną, error pozwala powtórzyć)
    const [zarezerwowany] = await this.db
      .insert(workoutExports)
      .values({ workoutId, provider: 'strava', status: 'pending' })
      .onConflictDoNothing()
      .returning();
    if (!zarezerwowany) {
      const [poprawka] = await this.db
        .update(workoutExports)
        .set({ status: 'pending', error: null, createdAt: new Date() })
        .where(
          and(
            eq(workoutExports.workoutId, workoutId),
            eq(workoutExports.provider, 'strava'),
            // nieudana próba albo „pending” porzucone przez restart serwera
            or(eq(workoutExports.status, 'error'), and(eq(workoutExports.status, 'pending'), lt(workoutExports.createdAt, new Date(Date.now() - 10 * 60_000)))),
          ),
        )
        .returning();
      if (!poprawka) {
        const e = await this.eksport(workoutId, 'strava');
        return { status: e?.status ?? 'pending', activityId: e?.externalId ?? null, url: e?.externalId ? `https://www.strava.com/activities/${e.externalId}` : null };
      }
    }
    try {
      const o = await this.api(userId, 'strava', {
        url: 'https://www.strava.com/api/v3/activities',
        method: 'POST',
        form: true,
        body: new URLSearchParams({
          name: w.name.slice(0, 80),
          sport_type: 'WeightTraining',
          type: 'WeightTraining',
          start_date_local: czasLokalny(new Date(w.startedAt), poprawnaStrefa(r.settings.timeZone)),
          elapsed_time: String(Math.max(60, w.durationS)),
          description: opisTreningu(w),
        }).toString(),
      });
      const id = typeof o.id === 'number' || typeof o.id === 'string' ? String(o.id) : null;
      if (!id) throw new HttpError(502, 'Strava: brak identyfikatora aktywności');
      await this.db.update(workoutExports).set({ status: 'ok', externalId: id, error: null }).where(and(eq(workoutExports.workoutId, workoutId), eq(workoutExports.provider, 'strava')));
      return { status: 'ok', activityId: id, url: `https://www.strava.com/activities/${id}` };
    } catch (e) {
      const msg = e instanceof HttpError ? e.message : 'Nie udało się wysłać';
      await this.db.update(workoutExports).set({ status: 'error', error: msg.slice(0, 300) }).where(and(eq(workoutExports.workoutId, workoutId), eq(workoutExports.provider, 'strava')));
      throw e;
    }
  }

  /* ---------------------------------------------------------------- WHOOP */

  private czyscCache(userId: string) {
    for (const k of this.cache.keys()) if (k.startsWith(userId + ':')) this.cache.delete(k);
  }

  private async zCache<T>(klucz: string, f: () => Promise<T>): Promise<T> {
    const w = this.cache.get(klucz) as Wpis<T> | undefined;
    if (w && Date.now() - w.t < CACHE_MS) return w.v;
    const v = await f();
    if (this.cache.size >= MAKS_CACHE) this.cache.clear();
    this.cache.set(klucz, { t: Date.now(), v });
    return v;
  }

  private rekordy(o: Record<string, unknown>): Record<string, unknown>[] {
    return Array.isArray(o.records) ? (o.records.filter((x) => x && typeof x === 'object') as Record<string, unknown>[]) : [];
  }

  /** Regeneracja, sen i obciążenie dnia z WHOOP (ostatnie ocenione wpisy), 5 min w pamięci. */
  whoopPodsumowanie(userId: string): Promise<WhoopPodsumowanie> {
    return this.zCache(`${userId}:whoop:podsumowanie`, async () => {
      const [rec, cyc, slp] = await Promise.all([
        this.api(userId, 'whoop', { url: `${WHOOP_API}/v2/recovery?limit=1`, method: 'GET' }),
        this.api(userId, 'whoop', { url: `${WHOOP_API}/v2/cycle?limit=1`, method: 'GET' }),
        this.api(userId, 'whoop', { url: `${WHOOP_API}/v2/activity/sleep?limit=5`, method: 'GET' }),
      ]);
      const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
      const wynik: WhoopPodsumowanie = { recovery: null, sleep: null, cycle: null };
      const r = this.rekordy(rec)[0];
      const rs = r?.score_state === 'SCORED' ? (r.score as Record<string, unknown>) : null;
      if (rs && num(rs.recovery_score) !== null) {
        wynik.recovery = { score: Math.round(num(rs.recovery_score)!), hrv: num(rs.hrv_rmssd_milli), rhr: num(rs.resting_heart_rate), calibrating: rs.user_calibrating === true };
      }
      const s = this.rekordy(slp).find((x) => x.nap !== true && x.score_state === 'SCORED');
      if (s) {
        const sc = s.score as Record<string, unknown>;
        const st = (sc.stage_summary ?? {}) as Record<string, unknown>;
        const sen = (num(st.total_light_sleep_time_milli) ?? 0) + (num(st.total_slow_wave_sleep_time_milli) ?? 0) + (num(st.total_rem_sleep_time_milli) ?? 0);
        wynik.sleep = { performance: num(sc.sleep_performance_percentage), hours: Math.round((sen / 3600_000) * 10) / 10, efficiency: num(sc.sleep_efficiency_percentage) };
      }
      const c = this.rekordy(cyc)[0];
      if (c && c.score_state === 'SCORED') {
        const sc = c.score as Record<string, unknown>;
        const kj = num(sc.kilojoule);
        if (num(sc.strain) !== null) wynik.cycle = { strain: Math.round(num(sc.strain)! * 10) / 10, kcal: kj === null ? null : Math.round(kj / 4.184), start: String(c.start ?? '') };
      }
      return wynik;
    });
  }

  /** Aktywność WHOOP w czasie treningu (największa część wspólna, ±15 min zapasu). */
  async whoopDlaTreningu(userId: string, workoutId: string): Promise<WhoopTrening | null> {
    const w = await loadWorkout(this.db, userId, workoutId);
    if (!w) throw new HttpError(404, 'Nie znaleziono treningu');
    const od = new Date(w.startedAt).getTime();
    const doo = new Date(w.endedAt).getTime();
    return this.zCache(`${userId}:whoop:trening:${workoutId}`, async () => {
      const q = new URLSearchParams({ start: new Date(od - 15 * 60_000).toISOString(), end: new Date(doo + 15 * 60_000).toISOString(), limit: '10' });
      const o = await this.api(userId, 'whoop', { url: `${WHOOP_API}/v2/activity/workout?${q}`, method: 'GET' });
      let najlepszy: Record<string, unknown> | null = null;
      let wspolne = 0;
      for (const r of this.rekordy(o)) {
        const a = Date.parse(String(r.start));
        const b = Date.parse(String(r.end));
        const x = Math.min(b, doo) - Math.max(a, od);
        if (Number.isFinite(x) && x > wspolne) {
          wspolne = x;
          najlepszy = r;
        }
      }
      if (!najlepszy) return null;
      const sc = (najlepszy.score_state === 'SCORED' ? najlepszy.score : {}) as Record<string, unknown>;
      const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
      const kj = num(sc.kilojoule);
      return {
        sport: typeof najlepszy.sport_name === 'string' ? najlepszy.sport_name : '',
        strain: num(sc.strain) === null ? null : Math.round(num(sc.strain)! * 10) / 10,
        avgHr: num(sc.average_heart_rate),
        maxHr: num(sc.max_heart_rate),
        kcal: kj === null ? null : Math.round(kj / 4.184),
        start: String(najlepszy.start),
        end: String(najlepszy.end),
      };
    });
  }

  /** Wszystkie wpisy z okresu (WHOOP oddaje po 25 na stronę). */
  private async strony(userId: string, sciezka: string, od: number, doo: number): Promise<Record<string, unknown>[]> {
    const wynik: Record<string, unknown>[] = [];
    let nextToken = '';
    for (let i = 0; i < MAKS_STRON; i++) {
      const q = new URLSearchParams({ start: new Date(od).toISOString(), end: new Date(doo).toISOString(), limit: '25', ...(nextToken ? { nextToken } : {}) });
      const o = await this.api(userId, 'whoop', { url: `${WHOOP_API}${sciezka}?${q}`, method: 'GET' });
      wynik.push(...this.rekordy(o));
      if (typeof o.next_token !== 'string' || !o.next_token) break;
      nextToken = o.next_token;
    }
    return wynik;
  }

  /** Ocenione poranki (regeneracja + sen przed nią), od najstarszego; bez dni kalibracji WHOOP. */
  private async poranki(userId: string, od: number, doo: number): Promise<Poranek[]> {
    const [rec, slp] = await Promise.all([this.strony(userId, '/v2/recovery', od, doo), this.strony(userId, '/v2/activity/sleep', od, doo)]);
    const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
    const sny = new Map(slp.map((s) => [String(s.id), s]));
    const wynik: Poranek[] = [];
    for (const r of rec) {
      const sc = (r.score_state === 'SCORED' ? r.score : null) as Record<string, unknown> | null;
      const s = sny.get(String(r.sleep_id));
      const regeneracja = num(sc?.recovery_score);
      const kiedy = Date.parse(String(s?.end));
      const cykl = num(r.cycle_id);
      if (!sc || !s || regeneracja === null || cykl === null || !Number.isFinite(kiedy) || sc.user_calibrating === true) continue;
      const st = (s.score_state === 'SCORED' ? (s.score as Record<string, unknown>).stage_summary : null) as Record<string, unknown> | null;
      const sen = st ? (num(st.total_light_sleep_time_milli) ?? 0) + (num(st.total_slow_wave_sleep_time_milli) ?? 0) + (num(st.total_rem_sleep_time_milli) ?? 0) : 0;
      wynik.push({ cykl, kiedy, regeneracja: Math.round(regeneracja), sen: sen > 0 ? sen / 3600_000 : null });
    }
    return wynik.sort((a, b) => a.kiedy - b.kiedy);
  }

  private treningiCzas(userId: string) {
    return this.db
      .select({ id: workouts.id, name: workouts.name, startedAt: workouts.startedAt, endedAt: workouts.endedAt })
      .from(workouts)
      .where(eq(workouts.userId, userId));
  }

  /** Biegi i inne aktywności WHOOP z ostatnich 120 dni, których nie ma w TANQ (od najstarszej). */
  async whoopAktywnosci(userId: string): Promise<Aktywnosc[]> {
    if (!(await this.wiersz(userId, 'whoop'))) throw new HttpError(409, 'WHOOP: konto nie jest połączone');
    const teraz = Date.now();
    const surowe = await this.zCache(`${userId}:whoop:aktywnosci`, async () =>
      (await this.strony(userId, '/v2/activity/workout', teraz - ANALIZA_MS, teraz)).map(aktywnosc).filter((a): a is Aktywnosc => a !== null),
    );
    return bezDubli(surowe, await this.treningiCzas(userId));
  }

  /** „WHOOP a trening” z ostatnich 120 dni. Z WHOOP nic nie trafia do bazy — tylko 5 min w pamięci. */
  async whoopAnaliza(userId: string): Promise<Analiza> {
    if (!(await this.wiersz(userId, 'whoop'))) throw new HttpError(409, 'WHOOP: konto nie jest połączone');
    const teraz = Date.now();
    const od = teraz - ANALIZA_MS;
    const aktywnosci = this.whoopAktywnosci(userId);
    aktywnosci.catch(() => {}); // błąd zgłosi await niżej
    const w = await this.zCache(`${userId}:whoop:historia`, async () => {
      const [poranki, cykle] = await Promise.all([this.poranki(userId, od, teraz), this.strony(userId, '/v2/cycle', od, teraz)]);
      const dni: Dzien[] = [];
      for (const c of cykle) {
        const strain = (c.score_state === 'SCORED' ? (c.score as Record<string, unknown>).strain : null) as unknown;
        const start = Date.parse(String(c.start));
        // trwający dzień nie ma jeszcze końca — w następnym kroku liczy się tylko jego poranek
        const koniec = c.end ? Date.parse(String(c.end)) : Infinity;
        if (typeof c.id === 'number' && typeof strain === 'number' && Number.isFinite(start)) dni.push({ cykl: c.id, start, koniec, strain });
      }
      return { poranki, dni };
    });
    // wszystkie treningi: te sprzed 120 dni są punktem odniesienia dla wyników
    return analizuj(w.poranki, w.dni, await this.treningiCzas(userId), await loadUserSets(this.db, userId), teraz, await aktywnosci);
  }

  /** Regeneracja i sen pierwszego ranka po treningu oraz zmiana względem ranka przed nim (null = jeszcze nie ma). */
  async whoopPoTreningu(userId: string, workoutId: string): Promise<{ regeneracja: number; zmiana: number | null; sen: number | null } | null> {
    const w = await loadWorkout(this.db, userId, workoutId);
    if (!w) throw new HttpError(404, 'Nie znaleziono treningu');
    const start = new Date(w.startedAt).getTime();
    const koniec = new Date(w.endedAt).getTime();
    return this.zCache(`${userId}:whoop:po:${workoutId}`, async () => {
      const p = await this.poranki(userId, start - 36 * 3600_000, koniec + 48 * 3600_000);
      const po = poranekPo(p, koniec);
      const przed = poranekPrzed(p, start);
      return po && { regeneracja: po.regeneracja, zmiana: przed ? po.regeneracja - przed.regeneracja : null, sen: po.sen === null ? null : Math.round(po.sen * 10) / 10 };
    });
  }

  async cleanup() {
    await this.db.delete(oauthStates).where(lt(oauthStates.expiresAt, new Date()));
  }
}
