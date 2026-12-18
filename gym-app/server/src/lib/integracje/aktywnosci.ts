/**
 * Aktywności z WHOOP (biegi, rower, …) obok treningów TANQ — bez dubli. Trening TANQ potrafi wrócić z WHOOP dwiema drogami:
 * opaska sama wykrywa siłownię, a wysłany trening idzie Dropbox → tapiriik → Strava → WHOOP.
 */
export interface Aktywnosc {
  id: string;
  /** nazwa sportu małymi literami i spacjami, np. „running”, „mountain biking” */
  sport: string;
  start: number;
  koniec: number;
  strain: number | null;
  avgHr: number | null;
  maxHr: number | null;
  kcal: number | null;
  dystansM: number | null;
  /** spacer, sprzątanie, dojazd… — widoczne w historii, ale dzień dalej jest „bez treningu” */
  lekka: boolean;
}

const MIN = 60_000;
const LUZ_SILA = 180 * MIN;
/** trening wpisany w TANQ z przybliżoną godziną (np. przeniesiony z innej aplikacji) — tylko jeden do jednego */
const LUZ_WPISANY = 480 * MIN;

const REGENERACJA = /\b(sauna|steam|ice bath|cold|massage|meditation|breathwork|air compression|cryo\w*|contrast)\b/;
const LEKKIE = /\b(walking|commuting|yard work|manual labor|cooking|cleaning|parenting|toddlerwearing|babywearing|watching sports|public speaking|high stress work|gaming|coaching|caddying|stretching)\b/;
const SILA = /\b(weight ?lifting|weight ?training|strength\w*|powerlifting)\b/;
const OGOLNA = /^(activity|other|workout|)$/;

export const normalizujSport = (s: unknown) => (typeof s === 'string' ? s.toLowerCase().replace(/[^a-z0-9&']+/g, ' ').trim().slice(0, 60) : '');

/** Wpis z /v2/activity/workout; null dla zabiegów regeneracyjnych (sauna, masaż…) i wpisów bez czasu. */
export function aktywnosc(r: Record<string, unknown>): Aktywnosc | null {
  const start = Date.parse(String(r.start));
  const koniec = Date.parse(String(r.end));
  const sport = normalizujSport(r.sport_name);
  if (!Number.isFinite(start) || !Number.isFinite(koniec) || koniec <= start || REGENERACJA.test(sport)) return null;
  const sc = (r.score_state === 'SCORED' && r.score && typeof r.score === 'object' ? r.score : {}) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const kj = num(sc.kilojoule);
  const strain = num(sc.strain);
  const dystans = num(sc.distance_meter);
  return {
    id: String(r.id),
    sport,
    start,
    koniec,
    strain: strain === null ? null : Math.round(strain * 10) / 10,
    avgHr: num(sc.average_heart_rate),
    maxHr: num(sc.max_heart_rate),
    kcal: kj === null ? null : Math.round(kj / 4.184),
    dystansM: dystans !== null && dystans > 0 ? Math.round(dystans) : null,
    lekka: LEKKIE.test(sport),
  };
}

/** Czy wspólny czas to co najmniej połowa krótszej z dwóch aktywności. */
function pokrywa(a: { start: number; koniec: number }, b: { start: number; koniec: number }): boolean {
  const wspolne = Math.min(a.koniec, b.koniec) - Math.max(a.start, b.start);
  return wspolne > 0 && wspolne >= 0.5 * Math.min(a.koniec - a.start, b.koniec - b.start);
}

/** Przerwa między aktywnościami (ujemna, gdy się nakładają). */
const odstep = (a: { start: number; koniec: number }, b: { start: number; koniec: number }) => Math.max(a.start - b.koniec, b.start - a.koniec);

/**
 * Usuwa duble: (1) ta sama aktywność dwa razy w WHOOP (wykryta przez opaskę i z importu ze Stravy), (2) trening z TANQ —
 * ten sam czas, a dla aktywności siłowych także do 3 h obok (trening wpisany w TANQ później). Potem (3) trening z TANQ,
 * który nie ma jeszcze pary w WHOOP, zabiera najbliższą aktywność siłową do 8 h obok. Wynik od najstarszej.
 */
export function bezDubli(aktywnosci: Aktywnosc[], treningi: { startedAt: Date; endedAt: Date }[]): Aktywnosc[] {
  const tanq = treningi.map((t) => ({ start: t.startedAt.getTime(), koniec: t.endedAt.getTime(), para: false }));
  const wynik: Aktywnosc[] = [];
  for (const a of [...aktywnosci].sort((x, y) => x.start - y.start)) {
    const sila = SILA.test(a.sport);
    const te = tanq.filter((t) => pokrywa(a, t) || (sila && odstep(a, t) <= LUZ_SILA));
    if (te.length) {
      for (const t of te) t.para = true;
      continue;
    }
    const i = wynik.findIndex((w) => pokrywa(a, w));
    if (i < 0) {
      wynik.push(a);
      continue;
    }
    // zostaje wpis z nazwanym sportem, potem ten z większym strain; brakujące liczby uzupełnia drugi
    const w = wynik[i];
    const ocena = (x: Aktywnosc) => (OGOLNA.test(x.sport) ? 0 : 100) + (x.strain ?? -1);
    const [lepszy, drugi] = ocena(a) > ocena(w) ? [a, w] : [w, a];
    wynik[i] = {
      ...lepszy,
      strain: lepszy.strain ?? drugi.strain,
      avgHr: lepszy.avgHr ?? drugi.avgHr,
      maxHr: lepszy.maxHr ?? drugi.maxHr,
      kcal: lepszy.kcal ?? drugi.kcal,
      dystansM: lepszy.dystansM ?? drugi.dystansM,
    };
  }
  // od najbliższych par, żeby dwa treningi tego samego dnia trafiły do właściwych
  const pary = tanq
    .filter((t) => !t.para)
    .flatMap((t) => wynik.filter((a) => SILA.test(a.sport)).map((a) => ({ t, a, o: odstep(a, t) })))
    .filter((p) => p.o <= LUZ_WPISANY)
    .sort((x, y) => x.o - y.o);
  const usuniete = new Set<Aktywnosc>();
  for (const { t, a } of pary) {
    if (t.para || usuniete.has(a)) continue;
    t.para = true;
    usuniete.add(a);
  }
  return wynik.filter((a) => !usuniete.has(a)).sort((x, y) => x.start - y.start);
}
