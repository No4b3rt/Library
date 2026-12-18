/**
 * Tłumaczenia interfejsu (PL — język źródłowy, EN).
 *
 * Kluczem jest polski tekst: t('Zapisz trening') zwraca go bez zmian po polsku, a po angielsku — wpis ze słowników
 * src/i18n/en/*.ts (brak wpisu → polski tekst). Zmienne: t('Spróbuj za {n} min.', { n: 5 }).
 * Liczba mnoga: plural(n, 'seria', 'serie', 'serii') — po angielsku klucz 'seria|serie|serii' → 'set|sets'.
 * Komunikaty z serwera (po polsku) tłumaczy api.ts tym samym t(); zmienne części łapią wzory (wzory w słownikach).
 * Zmiana języka zapisuje wybór na tym urządzeniu i przeładowuje stronę (wszystko renderuje się od nowa).
 * Kontrola kompletności: npm run i18n --workspace web.
 */
import * as konto from '../i18n/en/konto';
import * as integracje from '../i18n/en/integracje';
import * as trening from '../i18n/en/trening';
import * as plan from '../i18n/en/plan';
import * as cwiczeniaUi from '../i18n/en/cwiczenia-ui';

export type Jezyk = 'pl' | 'en';
export const JEZYKI: readonly { kod: Jezyk; nazwa: string }[] = [
  { kod: 'pl', nazwa: 'Polski' },
  { kod: 'en', nazwa: 'English' },
];

const KLUCZ = 'tanq.jezyk';

function wykryj(): Jezyk {
  try {
    const z = localStorage.getItem(KLUCZ);
    if (z === 'pl' || z === 'en') return z;
  } catch {
    /* brak localStorage (tryb prywatny) */
  }
  const nav = typeof navigator !== 'undefined' ? (navigator.languages?.[0] ?? navigator.language ?? 'pl') : 'pl';
  return nav.toLowerCase().startsWith('pl') ? 'pl' : 'en';
}

/** język tej sesji strony (stały do przeładowania) */
export const jezyk: Jezyk = wykryj();
if (typeof document !== 'undefined') document.documentElement.lang = jezyk;

/** zapisuje wybór na tym urządzeniu i przeładowuje aplikację */
export function ustawJezyk(j: Jezyk) {
  if (j === jezyk) return;
  try {
    localStorage.setItem(KLUCZ, j);
  } catch {
    /* bez zapisu wybór działa do końca tej wizyty */
  }
  location.reload();
}

/** locale dla Intl (daty, liczby) */
export const locale = jezyk === 'en' ? 'en-GB' : 'pl-PL';

const SLOWNIKI = [konto, trening, plan, cwiczeniaUi, integracje];
const EN: Record<string, string> = Object.assign({}, ...SLOWNIKI.map((s) => s.slownik));
const WZORY: [RegExp, string][] = SLOWNIKI.flatMap((s) => s.wzory);

const wstaw = (s: string, vars?: Record<string, string | number>) =>
  vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s;

/** tekst w języku interfejsu; klucz to polski oryginał */
export function t(pl: string, vars?: Record<string, string | number>): string {
  if (jezyk === 'pl') return wstaw(pl, vars);
  const en = EN[pl];
  if (en !== undefined) return wstaw(en, vars);
  for (const [re, zamiana] of WZORY) {
    if (re.test(pl)) return wstaw(pl.replace(re, zamiana), vars);
  }
  if (import.meta.env?.DEV) brakuje(pl);
  return wstaw(pl, vars);
}

const zgloszone = new Set<string>();
function brakuje(pl: string) {
  if (zgloszone.has(pl)) return;
  zgloszone.add(pl);
  console.warn('[i18n] brak tłumaczenia EN:', pl);
}

/**
 * Liczba mnoga. Po polsku: plural(5, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń') → 'ćwiczeń'.
 * Po angielsku: słownik 'ćwiczenie|ćwiczenia|ćwiczeń' → 'exercise|exercises' (1 → pierwsze, reszta → drugie).
 */
export function plural(n: number, one: string, few: string, many: string): string {
  if (jezyk === 'en') {
    const en = EN[`${one}|${few}|${many}`];
    if (en !== undefined) {
      const [jedno, wiele] = en.split('|');
      return Math.abs(n) === 1 ? jedno : (wiele ?? jedno);
    }
    if (import.meta.env?.DEV) brakuje(`${one}|${few}|${many}`);
  }
  if (n === 1) return one;
  const d = n % 10;
  const dd = n % 100;
  return d >= 2 && d <= 4 && (dd < 10 || dd >= 20) ? few : many;
}
