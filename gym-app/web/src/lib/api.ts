import { nowaPara, przeladujPare, sign as signRequest, zapiszPare, type DeviceKey } from './urzadzenie';
import { usunPamiecOffline, zapomnijUzytkownika } from './pamiec';
import { jezyk, locale, t } from './i18n';
import { lokalizujCwiczenia } from './i18n-cwiczenia';

export type ExerciseType = 'weight_reps' | 'reps_only' | 'weighted_bodyweight' | 'duration' | 'distance_duration';
export type SetType = 'normal' | 'warmup' | 'drop' | 'failure';
export type RecordKind = 'weight' | 'e1rm' | 'set_volume' | 'reps' | 'duration' | 'distance';

export interface User {
  id: string;
  email: string;
  displayName: string;
  defaultRestSeconds: number;
  /** missing in a copy of the user remembered by an older version */
  bodyweightKg?: number | null;
  bodyweightAt?: string | null;
  createdAt: string;
  profile: TrainingProfile | null;
}

export type Goal = 'strength' | 'muscle' | 'fat_loss' | 'general';
export type Experience = 'beginner' | 'intermediate' | 'advanced';
export type Equipment = 'gym' | 'dumbbells' | 'bodyweight';
export type Limitation = 'knees' | 'lower_back' | 'shoulders';
export type Priority = 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'glutes' | 'abs';

export interface ProfileAnswers {
  goal: Goal;
  experience: Experience;
  daysPerWeek: number;
  sessionMinutes: number;
  equipment: Equipment;
  pullupBar: boolean;
  limitations: Limitation[];
  priorities: Priority[];
}

export interface TrainingProfile extends ProfileAnswers {
  completedAt: string;
  skipped?: boolean;
}

export interface PlannedRoutine {
  key: string;
  name: string;
  notes: string;
  estimatedMinutes: number;
  exercises: { slug: string; name: string; restSeconds: number; sets: SetValues[] }[];
}

export interface Program {
  name: string;
  summary: string;
  routines: PlannedRoutine[];
}

export interface ExerciseContent {
  steps: string[];
  mistakes: string[];
  tips: string[];
}

/** what thumbnails and muscle maps need */
export interface ExerciseLook {
  slug?: string | null;
  muscleGroup: string;
  secondaryMuscles: string[];
  equipment: string;
}

export interface Exercise {
  id: string;
  slug: string | null;
  name: string;
  muscleGroup: string;
  secondaryMuscles: string[];
  equipment: string;
  type: ExerciseType;
  custom: boolean;
  timesPerformed?: number;
  lastPerformedAt?: string | null;
}

export interface ExerciseDetail extends Exercise {
  content: ExerciseContent | null;
  description: string;
}

export interface SetValues {
  type: SetType;
  weightKg: number | null;
  reps: number | null;
  /** upper end of a rep range in templates ("8–12") */
  repsMax?: number | null;
  durationS: number | null;
  distanceM: number | null;
}

export interface RoutineExercise {
  exerciseId: string;
  slug: string | null;
  name: string;
  muscleGroup: string;
  secondaryMuscles: string[];
  equipment: string;
  type: ExerciseType;
  restSeconds: number | null;
  notes: string;
  supersetGroup: number | null;
  sets: SetValues[];
}

export interface Routine {
  id: string;
  name: string;
  notes: string;
  program: string | null;
  createdAt: string;
  updatedAt: string;
  exercises: RoutineExercise[];
}

export interface WorkoutSet extends SetValues {
  id: string;
  rpe: number | null;
  completed: boolean;
  records: RecordKind[];
}

export interface Workout {
  id: string;
  name: string;
  notes: string;
  routineId: string | null;
  startedAt: string;
  endedAt: string;
  durationS: number;
  volumeKg: number;
  /** body weight on that day, counted in pull-ups and dips */
  bodyweightKg: number | null;
  setCount: number;
  prCount: number;
  exercises: {
    exerciseId: string;
    slug: string | null;
    name: string;
    muscleGroup: string;
    secondaryMuscles: string[];
    equipment: string;
    type: ExerciseType;
    notes: string;
    supersetGroup: number | null;
    sets: WorkoutSet[];
  }[];
}

export interface WorkoutInput {
  name: string;
  notes: string;
  routineId: string | null;
  startedAt: string;
  endedAt: string;
  bodyweightKg?: number;
  exercises: { exerciseId: string; notes: string; supersetGroup: number | null; sets: (SetValues & { rpe: number | null; completed: boolean })[] }[];
}

export interface RoutineInput {
  name: string;
  notes: string;
  exercises: { exerciseId: string; restSeconds: number | null; notes: string; supersetGroup: number | null; sets: SetValues[] }[];
}

export interface RecordEntry {
  value: number;
  workoutId: string;
  date: string;
  weightKg: number | null;
  reps: number | null;
  durationS: number | null;
  distanceM: number | null;
}

export interface ExerciseSession {
  workoutId: string;
  workoutName: string;
  startedAt: string;
  sets: (SetValues & { id: string; rpe: number | null; records: RecordKind[] })[];
  maxWeight: number;
  e1rm: number;
  volume: number;
  totalReps: number;
  bestDuration: number;
  totalDistance: number;
}

export interface ExerciseHistory {
  exercise: ExerciseDetail;
  records: Partial<Record<RecordKind | 'session_volume', RecordEntry>>;
  sessions: ExerciseSession[];
}

export interface Stats {
  totals: { workouts: number; durationS: number; volumeKg: number; sets: number };
  weekly: { weekStart: string; workouts: number; durationS: number; volumeKg: number; sets: number }[];
  muscles: { muscle: string; sets: number }[];
  days: string[];
  streakWeeks: number;
}

export type ExerciseInput = Pick<ExerciseDetail, 'name' | 'muscleGroup' | 'equipment' | 'type' | 'secondaryMuscles' | 'description'>;

export interface Bezpieczenstwo {
  /** failed login attempts on this account the user has not been told about yet */
  nieudaneProby: number;
  noweUrzadzenia: { kiedy: string; urzadzenie: string }[];
}

/** GET /api/auth/me */
export type Me = User & { bezpieczenstwo?: Bezpieczenstwo };

export interface Sesja {
  /** short id (not the token) */
  id: string;
  urzadzenie: string;
  utworzona: string;
  ostatnio: string;
  biezaca: boolean;
}

export type TrybRejestracji = 'zaproszenia' | 'otwarta';

export class ApiError extends Error {
  constructor(public status: number, message: string, public retryAfterS: number | null = null) {
    super(message);
  }
}

/** "Retry-After: 120" or an HTTP date → seconds */
function parseRetryAfter(h: string | null): number | null {
  if (!h) return null;
  const n = Number(h);
  if (Number.isFinite(n)) return Math.max(0, Math.ceil(n));
  const d = Date.parse(h);
  return Number.isNaN(d) ? null : Math.max(0, Math.ceil((d - Date.now()) / 1000));
}

export function fmtCzekanie(s: number): string {
  if (s < 60) return `${Math.max(1, s)} s`;
  if (s < 3600) return `${Math.ceil(s / 60)} min`;
  const h = Math.floor(s / 3600);
  const m = Math.ceil((s % 3600) / 60);
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** server clock − device clock, learned from X-Czas (the signature timestamp must be within ±30 min of the server) */
let clockOffset = 0;
/** bumped on every successful login / register / reset: a 401 of a request sent before it is stale */
let sessionGen = 0;

/** responses the service worker may serve from its cache — their X-Czas is old, so the clock is not learned from them */
const swCached = (pathname: string) => pathname === '/api/exercises' || pathname.startsWith('/api/routines');
/** routes that work without a session: their 401 means bad credentials, not an expired session */
const OPEN_ROUTES = new Set(['/api/health', '/api/auth/rejestracja', '/api/auth/login', '/api/auth/register', '/api/auth/reset', '/api/auth/logout']);
/** calls that check the password again: their 401 is a session loss only when the server says "Nie zalogowano" */
const PASSWORD_CALLS = new Set(['POST /api/auth/haslo', 'DELETE /api/me']);
const isSessionLoss = (method: string, pathname: string, error: unknown) =>
  !OPEN_ROUTES.has(pathname) && (!PASSWORD_CALLS.has(`${method} ${pathname}`) || error === 'Nie zalogowano');

const expiredListeners = new Set<() => void>();
/** called when the server says the session is gone (401 on a call other than /api/auth/me) */
export function onSessionExpired(l: () => void) {
  expiredListeners.add(l);
  return () => expiredListeners.delete(l);
}

const keyChangedListeners = new Set<() => void>();
/** called when another tab / the installed app logged in and this tab picked up its device key (the account may differ) */
export function onDeviceKeyChanged(l: () => void) {
  keyChangedListeners.add(l);
  return () => keyChangedListeners.delete(l);
}

async function sessionLost(pathname: string) {
  // whatever was cached for offline use belongs to a session that no longer exists
  await usunPamiecOffline();
  zapomnijUzytkownika();
  if (pathname !== '/api/auth/me') expiredListeners.forEach((l) => l());
}

async function send(method: string, path: string, body: unknown): Promise<Response> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const ts = Math.round(Date.now() + clockOffset);
  try {
    const sig = await signRequest(ts, method, path);
    if (sig) headers['X-Podpis'] = `${ts}.${sig}`;
  } catch {
    /* no key → the server answers 401 where a session is needed */
  }
  const sentAt = Date.now();
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const serverNow = Number(res.headers.get('X-Czas'));
  if (serverNow > 0 && !(method === 'GET' && swCached(new URL(path, location.origin).pathname))) {
    clockOffset = serverNow - (sentAt + Date.now()) / 2;
  }
  return res;
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  // what is signed must equal req.url on the server: pathname + query, starting with /api/
  const u = new URL(`/api${url}`, location.origin);
  const path = u.pathname + u.search;
  const gen = sessionGen;
  let res: Response;
  try {
    const offsetBefore = clockOffset;
    res = await send(method, path, body);
    // the device clock was off and this was the first answer that told us — sign again with the corrected time
    if (res.status === 401 && !OPEN_ROUTES.has(u.pathname) && Math.abs(clockOffset - offsetBefore) > 60_000) {
      res = await send(method, path, body);
    }
    // another tab or the installed app logged in since: the shared cookie now belongs to its key — sign again with it
    if (res.status === 401 && !OPEN_ROUTES.has(u.pathname) && gen === sessionGen && (await przeladujPare())) {
      res = await send(method, path, body);
      if (res.ok) keyChangedListeners.forEach((l) => l());
    }
  } catch {
    throw new ApiError(0, t('Brak połączenia z serwerem'));
  }
  const data = res.headers.get('content-type')?.includes('application/json') ? await res.json().catch(() => null) : null;
  if (!res.ok) {
    if (res.status === 401 && gen === sessionGen && isSessionLoss(method, u.pathname, data?.error)) await sessionLost(u.pathname);
    // komunikaty serwera są po polsku — t() tłumaczy je na język interfejsu (słowniki src/i18n/en)
    const msg: string = typeof data?.error === 'string' ? data.error : t('Błąd {n}', { n: res.status });
    if (res.status === 429) {
      const wait = parseRetryAfter(res.headers.get('Retry-After'));
      // the server usually says when to come back already ("… Spróbuj za 15 min.")
      if (/spróbuj/i.test(msg)) throw new ApiError(429, t(msg), wait);
      const base = typeof data?.error === 'string' ? t(data.error).replace(/\.?\s*$/, '.') : t('Za dużo prób.');
      throw new ApiError(
        429,
        wait !== null ? `${base} ${t('Spróbuj ponownie za {czas}.', { czas: fmtCzekanie(wait) })}` : `${base} ${t('Spróbuj ponownie za chwilę.')}`,
        wait,
      );
    }
    throw new ApiError(res.status, t(msg));
  }
  return lokalizujCwiczenia(data as T);
}

/** login / register / reset: a fresh device key, kept only when the server accepted it */
async function withNewDeviceKey<T>(fn: (deviceKey: DeviceKey) => Promise<T>): Promise<T> {
  let fresh: Awaited<ReturnType<typeof nowaPara>>;
  try {
    fresh = await nowaPara();
  } catch (e) {
    throw new ApiError(0, e instanceof Error ? t(e.message) : t('Nie udało się utworzyć klucza urządzenia.'));
  }
  const result = await fn(fresh.deviceKey);
  await zapiszPare(fresh.para);
  sessionGen++;
  return result;
}

export type Provider = 'strava' | 'whoop' | 'dropbox';

export interface Integracja {
  provider: Provider;
  /** serwer ma klucze aplikacji i dostęp do sieci */
  available: boolean;
  connected: boolean;
  connectedAt: string | null;
  externalId: string | null;
  settings: { autoUpload?: boolean; timeZone?: string };
  lastError: string | null;
}

export interface WhoopSummary {
  recovery: { score: number; hrv: number | null; rhr: number | null; calibrating: boolean } | null;
  sleep: { performance: number | null; hours: number; efficiency: number | null } | null;
  cycle: { strain: number; kcal: number | null; start: string } | null;
}

/** Bieg lub inna aktywność z WHOOP, której nie ma w TANQ (server/src/lib/integracje/aktywnosci.ts) */
export interface WhoopAktywnosc {
  id: string;
  sport: string;
  start: string;
  koniec: string;
  strain: number | null;
  avgHr: number | null;
  maxHr: number | null;
  kcal: number | null;
  dystansM: number | null;
  /** spacer, sprzątanie… — nie liczy się jako trening */
  lekka: boolean;
}

export interface WhoopGrupa {
  klucz: string;
  n: number;
  /** null, gdy pomiarów jest za mało */
  srednia: number | null;
}
export interface WhoopWniosek {
  stan: 'malo' | 'brak' | 'roznica';
  roznica: number | null;
}
/** „WHOOP a trening” (server/src/lib/integracje/analiza.ts) */
export interface WhoopAnaliza {
  minSrednia: number;
  minWniosek: number;
  sila: { n: number; strefy: WhoopGrupa[]; strefyWniosek: WhoopWniosek; sen: WhoopGrupa[]; senWniosek: WhoopWniosek };
  koszt: {
    treningi: { nazwa: string; czesci?: { zrodlo: 'tanq' | 'whoop'; nazwa: string }[]; n: number; regeneracja: number | null; zmiana: number | null; sen: number | null }[];
    bezTreningu: { n: number; regeneracja: number | null; sen: number | null };
    obciazenie: WhoopGrupa[];
    obciazenieWniosek: WhoopWniosek;
  };
  lzej: { sygnal: boolean; slabePoranki: number };
}

export interface WhoopWorkout {
  sport: string;
  strain: number | null;
  avgHr: number | null;
  maxHr: number | null;
  kcal: number | null;
  start: string;
  end: string;
}

export interface StravaExport {
  status: 'pending' | 'ok' | 'error' | null;
  activityId: string | null;
  url: string | null;
  error?: string | null;
  connected?: boolean;
}

export interface WorkoutIntegracje {
  strava: StravaExport | null;
  whoop: { workout: WhoopWorkout | null; nextMorning?: { regeneracja: number; zmiana: number | null; sen: number | null } | null; error: string | null } | null;
  dropbox?: { connected: boolean; status: 'pending' | 'ok' | 'error' | null; path: string | null; error: string | null } | null;
}

/** strefa czasowa urządzenia — Strava pokazuje godzinę startu treningu w czasie lokalnym */
const strefa = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
};

export const api = {
  me: () => request<Me>('GET', '/auth/me'),
  rejestracja: () => request<{ tryb: TrybRejestracji }>('GET', '/auth/rejestracja'),
  login: (email: string, password: string) =>
    withNewDeviceKey((deviceKey) => request<Me>('POST', '/auth/login', { email, password, deviceKey })),
  register: (email: string, password: string, displayName: string, invite?: string) =>
    withNewDeviceKey((deviceKey) => request<Me>('POST', '/auth/register', { email, password, displayName, deviceKey, ...(invite ? { invite } : {}) })),
  reset: (token: string, password: string) =>
    withNewDeviceKey((deviceKey) => request<Me>('POST', '/auth/reset', { token, password, deviceKey })),
  logout: () => request<{ ok: true }>('POST', '/auth/logout'),
  changePassword: (current: string, next: string) => request<{ ok: true; usuniete?: number }>('POST', '/auth/haslo', { current, new: next }),
  logoutOthers: () => request<{ usuniete: number }>('POST', '/auth/wyloguj-inne'),
  securitySeen: () => request<{ ok: true }>('POST', '/auth/bezpieczenstwo/przeczytane'),
  sessions: () => request<Sesja[]>('GET', '/auth/sesje'),
  deleteSession: (id: string) => request<unknown>('DELETE', `/auth/sesje/${encodeURIComponent(id)}`),
  deleteAccount: (password: string) => request<unknown>('DELETE', '/me', { password }),
  updateMe: (patch: Partial<Pick<User, 'displayName' | 'defaultRestSeconds' | 'bodyweightKg'>>) => request<User>('PATCH', '/me', patch),

  // serwer sortuje po polskiej nazwie — po angielsku lista ma być alfabetyczna według angielskich nazw
  exercises: () =>
    request<Exercise[]>('GET', '/exercises').then((l) => (jezyk === 'pl' ? l : [...l].sort((a, b) => a.name.localeCompare(b.name, locale)))),
  exercise: (id: string) => request<ExerciseHistory>('GET', `/exercises/${id}`),
  createExercise: (e: ExerciseInput) => request<ExerciseDetail>('POST', '/exercises', e),
  updateExercise: (id: string, e: ExerciseInput) => request<ExerciseDetail>('PUT', `/exercises/${id}`, e),
  deleteExercise: (id: string) => request<{ ok: true }>('DELETE', `/exercises/${id}`),
  bestValues: (ids: string[]) => request<Record<string, Partial<Record<RecordKind, number>>>>('GET', `/exercises/records?ids=${ids.join(',')}`),
  previous: (ids: string[]) => request<Record<string, SetValues[]>>('GET', `/exercises/previous?ids=${ids.join(',')}`),

  routines: () => request<Routine[]>('GET', '/routines'),
  routine: (id: string) => request<Routine>('GET', `/routines/${id}`),
  createRoutine: (r: RoutineInput) => request<Routine>('POST', '/routines', r),
  updateRoutine: (id: string, r: RoutineInput) => request<Routine>('PUT', `/routines/${id}`, r),
  deleteRoutine: (id: string) => request<{ ok: true }>('DELETE', `/routines/${id}`),

  workouts: (before?: string) => request<{ items: Workout[]; nextBefore: string | null }>('GET', `/workouts${before ? `?before=${encodeURIComponent(before)}` : ''}`),
  workout: (id: string) => request<Workout>('GET', `/workouts/${id}`),
  createWorkout: (w: WorkoutInput) => request<Workout>('POST', '/workouts', w),
  updateWorkout: (id: string, w: WorkoutInput) => request<Workout>('PUT', `/workouts/${id}`, w),
  deleteWorkout: (id: string) => request<{ ok: true }>('DELETE', `/workouts/${id}`),

  // jezyk: w jakim języku serwer nazwie plan i rutyny (zapisane rutyny są danymi użytkownika — zostają w tym języku)
  onboardingPreview: (a: ProfileAnswers) => request<Program>('POST', '/onboarding/preview', { ...a, jezyk }),
  onboardingApply: (a: ProfileAnswers, replacePrevious = true) =>
    request<{ user: User; routines: Routine[] }>('POST', '/onboarding/apply', { ...a, replacePrevious, jezyk }),
  onboardingSkip: () => request<User>('POST', '/onboarding/skip'),

  integrations: () => request<Integracja[]>('GET', '/integrations'),
  integrationStart: (p: Provider) => request<{ url: string }>('POST', `/integrations/${p}/start`, { timeZone: strefa() }),
  integrationUpdate: (p: Provider, patch: { autoUpload?: boolean }) =>
    request<{ settings: Integracja['settings'] }>('PATCH', `/integrations/${p}`, { ...patch, timeZone: strefa() }),
  integrationDisconnect: (p: Provider) => request<{ ok: true }>('DELETE', `/integrations/${p}`),
  workoutIntegrations: (id: string) => request<WorkoutIntegracje>('GET', `/workouts/${id}/integrations`),
  sendToStrava: (id: string) => request<StravaExport>('POST', `/workouts/${id}/strava`),
  sendToDropbox: (id: string) => request<{ status: string; path: string }>('POST', `/workouts/${id}/dropbox`),
  stravaFile: (id: string) => request<{ fileName: string; content: string }>('GET', `/workouts/${id}/strava-file`),
  whoopSummary: () => request<WhoopSummary>('GET', '/whoop/summary'),
  whoopActivities: () => request<WhoopAktywnosc[]>('GET', '/whoop/activities'),
  whoopInsights: () => request<WhoopAnaliza>('GET', '/whoop/insights'),

  stats: (weeks = 12) => request<Stats>('GET', `/stats?weeks=${weeks}&tzOffset=${new Date().getTimezoneOffset()}`),
};
