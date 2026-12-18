import type { HistorySet } from '../queries.js';
import { estimate1RM } from '../records.js';

/**
 * „WHOOP a trening”: siła a regeneracja i sen, regeneracja po treningach, sygnał do lżejszego tygodnia.
 * Same obliczenia — dane WHOOP pobiera index.ts i trzyma je tylko chwilę w pamięci (regulamin API).
 */

/** Poranek: ocena regeneracji WHOOP i sen, po którym powstała. */
export interface Poranek {
  cykl: number;
  /** koniec snu (ms) */
  kiedy: number;
  regeneracja: number;
  sen: number | null;
}
/** Zakończony dzień WHOOP: od zaśnięcia do następnego zaśnięcia. */
export interface Dzien {
  cykl: number;
  start: number;
  koniec: number;
  strain: number;
}
export interface TreningCzas {
  id: string;
  name: string;
  startedAt: Date;
  endedAt: Date;
}

export interface Grupa {
  klucz: string;
  n: number;
  /** null, gdy pomiarów jest mniej niż `MIN_SREDNIA` */
  srednia: number | null;
}
/** malo = za mało pomiarów, brak = nie widać różnicy, roznica = różnica większa niż zwykły rozrzut */
export interface Wniosek {
  stan: 'malo' | 'brak' | 'roznica';
  roznica: number | null;
}
export interface Analiza {
  minSrednia: number;
  minWniosek: number;
  sila: { n: number; strefy: Grupa[]; strefyWniosek: Wniosek; sen: Grupa[]; senWniosek: Wniosek };
  koszt: {
    treningi: { nazwa: string; n: number; regeneracja: number | null; zmiana: number | null; sen: number | null }[];
    bezTreningu: { n: number; regeneracja: number | null; sen: number | null };
    obciazenie: Grupa[];
    obciazenieWniosek: Wniosek;
  };
  lzej: { sygnal: boolean; slabePoranki: number };
}

const H = 3600_000;
export const MIN_SREDNIA = 3;
export const MIN_WNIOSEK = 8;
/** krótsze treningi to zwykle „przeklikane” — nie liczą się */
const MIN_TRENING_MS = 10 * 60_000;

const srednia = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
const zaokr = (x: number, m = 0) => Math.round(x * 10 ** m) / 10 ** m;
const sredniaOd3 = (x: number[], m = 0) => (x.length >= MIN_SREDNIA ? zaokr(srednia(x), m) : null);

/** Różnica średnich a − b; „różnica” dopiero przy ≥ 8 pomiarach z każdej strony i |t| ≥ 2 (test Welcha). */
export function wniosek(a: number[], b: number[]): Wniosek {
  if (a.length < MIN_WNIOSEK || b.length < MIN_WNIOSEK) return { stan: 'malo', roznica: null };
  const w = (x: number[]) => {
    const m = srednia(x);
    return x.reduce((s, v) => s + (v - m) ** 2, 0) / (x.length - 1) / x.length;
  };
  const r = srednia(a) - srednia(b);
  const blad = Math.sqrt(w(a) + w(b));
  return { stan: r !== 0 && Math.abs(r) >= 2 * blad ? 'roznica' : 'brak', roznica: zaokr(r, 1) };
}

/**
 * Wynik siłowy treningu w % ostatniej formy: najlepsze szacowane 1RM ćwiczenia podzielone przez średnią z najlepszych
 * wyników z maks. 3 poprzednich treningów z tym ćwiczeniem, uśrednione po ćwiczeniach. 100 = jak ostatnio.
 * `sety` muszą być posortowane po czasie treningu (loadUserSets).
 */
export function wynikiSilowe(sety: HistorySet[], pomin: (workoutId: string) => boolean = () => false): Map<string, number> {
  const naj = new Map<string, Map<string, number>>(); // trening → ćwiczenie → najlepsze 1RM
  for (const s of sety) {
    if (!s.completed || s.type === 'warmup' || s.exerciseType !== 'weight_reps' || pomin(s.workoutId)) continue;
    const rm = estimate1RM(s.weightKg ?? 0, s.reps ?? 0);
    if (rm <= 0) continue;
    const t = naj.get(s.workoutId) ?? new Map<string, number>();
    t.set(s.exerciseId, Math.max(t.get(s.exerciseId) ?? 0, rm));
    naj.set(s.workoutId, t);
  }
  const historia = new Map<string, number[]>();
  const wynik = new Map<string, number>();
  for (const [trening, cwiczenia] of naj) {
    const proc: number[] = [];
    for (const [cw, rm] of cwiczenia) {
      const h = historia.get(cw) ?? [];
      if (h.length) proc.push((rm / srednia(h.slice(-3))) * 100);
      historia.set(cw, [...h, rm]);
    }
    if (proc.length) wynik.set(trening, srednia(proc));
  }
  return wynik;
}

/** Poranek, po którym był trening (ten sam dzień). */
export function poranekPrzed(poranki: Poranek[], start: number): Poranek | null {
  return poranki.filter((p) => p.kiedy <= start && start - p.kiedy <= 20 * H).at(-1) ?? null;
}
/** Pierwszy poranek po treningu. */
export function poranekPo(poranki: Poranek[], koniec: number): Poranek | null {
  return poranki.find((p) => p.kiedy > koniec && p.kiedy - koniec <= 36 * H) ?? null;
}

const strefa = (r: number) => (r >= 67 ? 'zielona' : r >= 34 ? 'zolta' : 'czerwona');

export function analizuj(poranki0: Poranek[], dni: Dzien[], treningi0: TreningCzas[], sety: HistorySet[], teraz = Date.now()): Analiza {
  const poranki = [...poranki0].sort((a, b) => a.kiedy - b.kiedy);
  const treningi = treningi0
    .filter((t) => t.endedAt.getTime() - t.startedAt.getTime() >= MIN_TRENING_MS)
    .sort((a, b) => a.startedAt.getTime() - b.startedAt.getTime());
  const liczone = new Set(treningi.map((t) => t.id));
  const sila = wynikiSilowe(sety, (id) => !liczone.has(id));

  /* siła a poranna regeneracja i sen */
  const wgStrefy: Record<string, number[]> = { zielona: [], zolta: [], czerwona: [] };
  const wgSnu: Record<string, number[]> = { dlugi: [], sredni: [], krotki: [] };
  let nSila = 0;
  for (const t of treningi) {
    const s = sila.get(t.id);
    const p = poranekPrzed(poranki, t.startedAt.getTime());
    if (s === undefined || !p) continue;
    nSila++;
    wgStrefy[strefa(p.regeneracja)].push(s);
    if (p.sen !== null) wgSnu[p.sen >= 7 ? 'dlugi' : p.sen >= 6 ? 'sredni' : 'krotki'].push(s);
  }
  const grupy = (o: Record<string, number[]>, m = 0): Grupa[] => Object.entries(o).map(([klucz, x]) => ({ klucz, n: x.length, srednia: sredniaOd3(x, m) }));

  /* regeneracja następnego ranka — po dwóch treningach jednego dnia liczy się późniejszy */
  const poKtorym = new Map<Poranek, TreningCzas>();
  for (const t of treningi) {
    const p = poranekPo(poranki, t.endedAt.getTime());
    if (p) poKtorym.set(p, t);
  }
  const koszt = new Map<string, { nazwa: string; reg: number[]; zmiana: number[]; sen: number[] }>();
  for (const [p, t] of poKtorym) {
    const klucz = t.name.trim().toLowerCase();
    const k = koszt.get(klucz) ?? { nazwa: t.name.trim(), reg: [], zmiana: [], sen: [] };
    k.nazwa = t.name.trim();
    k.reg.push(p.regeneracja);
    if (p.sen !== null) k.sen.push(p.sen);
    const przed = poranekPrzed(poranki, t.startedAt.getTime());
    if (przed) k.zmiana.push(p.regeneracja - przed.regeneracja);
    koszt.set(klucz, k);
  }
  // dni bez treningu dopiero od pierwszego treningu w TANQ — wcześniejszych treningów tu nie znamy
  const odKiedy = treningi[0]?.endedAt.getTime() ?? Infinity;
  const wolne = poranki.filter((p) => p.kiedy > odKiedy && !poKtorym.has(p));

  /* obciążenie całego dnia → następny ranek */
  const wgObciazenia: Record<string, number[]> = { lekki: [], sredni: [], ciezki: [] };
  const poCyklu = new Map(poranki.map((p) => [p.cykl, p]));
  const kolejne = [...dni].sort((a, b) => a.start - b.start);
  for (let i = 0; i + 1 < kolejne.length; i++) {
    const d = kolejne[i];
    const p = poCyklu.get(kolejne[i + 1].cykl);
    if (!p || Math.abs(kolejne[i + 1].start - d.koniec) > H) continue;
    wgObciazenia[d.strain >= 14 ? 'ciezki' : d.strain >= 10 ? 'sredni' : 'lekki'].push(p.regeneracja);
  }

  /* lżejszy tydzień: ≥ 3 słabe poranki z rzędu do dziś ORAZ słabsze wyniki w 2 ostatnich treningach */
  let slabe = 0;
  const ostatni = poranki.at(-1);
  if (ostatni && teraz - ostatni.kiedy <= 36 * H) {
    const miesiac = poranki.filter((p) => teraz - p.kiedy <= 30 * 24 * H).map((p) => p.regeneracja);
    const norma = miesiac.length >= 10 ? srednia(miesiac) : null;
    for (let i = poranki.length - 1; i >= 0; i--) {
      const p = poranki[i];
      if (i < poranki.length - 1 && poranki[i + 1].kiedy - p.kiedy > 36 * H) break;
      if (p.regeneracja > 33 && (norma === null || p.regeneracja > norma - 15)) break;
      slabe++;
    }
  }
  const ostatnie = treningi.filter((t) => sila.has(t.id) && teraz - t.startedAt.getTime() <= 14 * 24 * H).slice(-2);
  const spadek = ostatnie.length === 2 && ostatnie.every((t) => sila.get(t.id)! < 97);

  return {
    minSrednia: MIN_SREDNIA,
    minWniosek: MIN_WNIOSEK,
    sila: {
      n: nSila,
      strefy: grupy(wgStrefy, 1),
      strefyWniosek: wniosek(wgStrefy.zielona, [...wgStrefy.zolta, ...wgStrefy.czerwona]),
      sen: grupy(wgSnu, 1),
      senWniosek: wniosek(wgSnu.dlugi, [...wgSnu.sredni, ...wgSnu.krotki]),
    },
    koszt: {
      treningi: [...koszt.values()]
        .map((k) => ({ nazwa: k.nazwa, n: k.reg.length, regeneracja: sredniaOd3(k.reg), zmiana: sredniaOd3(k.zmiana), sen: sredniaOd3(k.sen, 1) }))
        .sort((a, b) => b.n - a.n || a.nazwa.localeCompare(b.nazwa))
        .slice(0, 8),
      bezTreningu: {
        n: wolne.length,
        regeneracja: sredniaOd3(wolne.map((p) => p.regeneracja)),
        sen: sredniaOd3(wolne.flatMap((p) => (p.sen === null ? [] : [p.sen])), 1),
      },
      obciazenie: grupy(wgObciazenia),
      obciazenieWniosek: wniosek(wgObciazenia.ciezki, wgObciazenia.lekki),
    },
    lzej: { sygnal: slabe >= 3 && spadek, slabePoranki: slabe },
  };
}
