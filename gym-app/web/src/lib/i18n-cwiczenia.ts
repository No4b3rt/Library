import { jezyk } from './i18n';
import type { CwiczenieEn } from '../i18n/cwiczenia/typy';

/**
 * Nazwy i opisy ćwiczeń z biblioteki po angielsku. Serwer zawsze zwraca polskie dane; tutaj (po stronie aplikacji)
 * każdy obiekt odpowiedzi z polem slug znanym w słowniku dostaje angielskie name (i content). Ćwiczenia własne
 * użytkownika (slug = null) zostają bez zmian. Słownik ładuje się osobnym plikiem tylko przy języku EN.
 */
let mapa: Promise<Record<string, CwiczenieEn>> | null = null;

const zaladuj = () =>
  (mapa ??= Promise.all([import('../i18n/cwiczenia/en1'), import('../i18n/cwiczenia/en2'), import('../i18n/cwiczenia/en3')]).then((czesci) =>
    Object.assign({}, ...czesci.map((c) => c.cwiczenia)),
  ));

function zamien(v: unknown, m: Record<string, CwiczenieEn>, glebokosc = 0): void {
  if (!v || typeof v !== 'object' || glebokosc > 12) return;
  if (Array.isArray(v)) {
    for (const x of v) zamien(x, m, glebokosc + 1);
    return;
  }
  const o = v as Record<string, unknown>;
  if (typeof o.slug === 'string') {
    const en = m[o.slug];
    if (en) {
      if (typeof o.name === 'string') o.name = en.name;
      if (o.content && en.content) o.content = en.content;
    }
  }
  for (const k in o) zamien(o[k], m, glebokosc + 1);
}

/** podmienia nazwy/opisy ćwiczeń z biblioteki w odpowiedzi API (w miejscu) */
export async function lokalizujCwiczenia<T>(data: T): Promise<T> {
  if (jezyk === 'pl' || !data || typeof data !== 'object') return data;
  try {
    zamien(data, await zaladuj());
  } catch {
    mapa = null; // offline i plik jeszcze niepobrany — zostają polskie nazwy, następnym razem spróbuje znowu
  }
  return data;
}
