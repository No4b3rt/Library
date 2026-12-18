import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, type WhoopAnaliza, type WhoopGrupa, type WhoopWniosek } from '../lib/api';
import { fmtNum } from '../lib/format';
import { t } from '../lib/i18n';
import { nazwaSportu } from '../lib/sporty';
import { ZnakUslugi, kolorRegeneracji, zeZnakiem } from './Integracje';

const NAZWY: Record<string, string> = {
  zielona: t('Zielona (od 67%)'),
  zolta: t('Żółta (34–66%)'),
  czerwona: t('Czerwona (do 33%)'),
  dlugi: t('7 h i więcej'),
  sredni: t('6–7 h'),
  krotki: t('Poniżej 6 h'),
};
const OBCIAZENIE: Record<string, string> = { lekki: t('Lekki (poniżej 10)'), sredni: t('Średni (10–14)'), ciezki: t('Ciężki (od 14)') };
const KROPKA: Record<string, number> = { zielona: 100, zolta: 50, czerwona: 0 };

const proc = (n: number) => `${fmtNum(n)}%`;

/** Okienko „WHOOP a trening” w profilu — tylko gdy WHOOP jest połączony. */
export function WhoopTreningCard() {
  const lista = useQuery({ queryKey: ['integrations'], queryFn: api.integrations });
  const polaczony = lista.data?.some((i) => i.provider === 'whoop' && i.connected) ?? false;
  const q = useQuery({ queryKey: ['whoop', 'insights'], queryFn: api.whoopInsights, staleTime: 5 * 60_000, enabled: polaczony });
  if (!polaczony) return null;
  return (
    <div className="card stack" style={{ gap: 16 }}>
      <div className="row" style={{ gap: 12 }}>
        <ZnakUslugi p="whoop" size={32} />
        <div className="grow">
          <h2>{t('WHOOP a trening')}</h2>
          <div className="small muted">{t('Ostatnie 120 dni')}</div>
        </div>
      </div>
      {q.isLoading && <p className="muted small" style={{ margin: 0 }}>{t('Ładowanie danych WHOOP…')}</p>}
      {q.error && <p className="error small" style={{ margin: 0 }}>{q.error.message}</p>}
      {q.data && <Tresc d={q.data} />}
    </div>
  );
}

function Tresc({ d }: { d: WhoopAnaliza }) {
  const wartosc = (g: { n: number }, v: string | null) => v ?? t('{n} z {min}', { n: g.n, min: d.minSrednia });
  const wiersze = (g: WhoopGrupa[], nazwy: Record<string, string>) =>
    g.map((x) => ({
      klucz: x.klucz,
      nazwa: nazwy[x.klucz] ?? x.klucz,
      kropka: KROPKA[x.klucz],
      blade: x.srednia === null,
      pola: [wartosc(x, x.srednia === null ? null : proc(x.srednia)), fmtNum(x.n)],
    }));
  const wolne = d.koszt.bezTreningu;
  return (
    <>
      {d.lzej.sygnal && (
        <div className="small" role="status" style={{ background: 'var(--surface-2)', borderRadius: 10, padding: '10px 12px', borderLeft: '3px solid var(--whoop-recovery-medium)' }}>
          <b>{t('Sugestia: lżejszy tydzień')}</b>
          <div className="muted" style={{ marginTop: 2 }}>
            {t('Słabe poranki z rzędu: {n}, a w dwóch ostatnich treningach wyniki były niższe niż zwykle. Decyzja należy do Ciebie — plan się nie zmienia.', { n: d.lzej.slabePoranki })}
          </div>
        </div>
      )}

      <Sekcja tytul={t('Siła a regeneracja')} opis={t('100% to Twój poziom z 3 poprzednich treningów tych samych ćwiczeń.')}>
        <Tabela naglowki={[t('Regeneracja rano'), t('Siła'), t('Treningi')]} wiersze={wiersze(d.sila.strefy, NAZWY)} />
        <Wniosek w={d.sila.strefyWniosek} min={d.minWniosek} co={(r) => (r > 0 ? t('W zielone dni podnosisz więcej: o {r} pkt proc.', { r: fmtNum(r) }) : t('W zielone dni podnosisz mniej: o {r} pkt proc.', { r: fmtNum(-r) }))} brak={t('Na razie nie widać, żeby kolor regeneracji zmieniał Twoją siłę.')} />
      </Sekcja>

      <Sekcja tytul={t('Siła a sen')}>
        <Tabela naglowki={[t('Sen przed treningiem'), t('Siła'), t('Treningi')]} wiersze={wiersze(d.sila.sen, NAZWY)} />
        <Wniosek w={d.sila.senWniosek} min={d.minWniosek} co={(r) => (r > 0 ? t('Po co najmniej 7 h snu podnosisz więcej: o {r} pkt proc.', { r: fmtNum(r) }) : t('Po co najmniej 7 h snu podnosisz mniej: o {r} pkt proc.', { r: fmtNum(-r) }))} brak={t('Na razie nie widać, żeby długość snu zmieniała Twoją siłę.')} />
      </Sekcja>

      <Sekcja tytul={t('Ranek po treningu')} opis={t('Średnia regeneracja i sen w noc po treningu, biegu lub innej aktywności z WHOOP. Zmiana — względem ranka w dniu treningu.')}>
        <Tabela
          naglowki={[t('Trening'), t('Regen.'), t('Zmiana'), t('Sen'), t('Liczba')]}
          wiersze={[
            ...d.koszt.treningi.map((k) => ({
              klucz: `t:${k.nazwa}`,
              nazwa: k.czesci?.map((c) => (c.zrodlo === 'whoop' ? nazwaSportu(c.nazwa) : c.nazwa)).join(' + ') ?? k.nazwa,
              blade: k.regeneracja === null,
              pola: [wartosc(k, k.regeneracja === null ? null : proc(k.regeneracja)), k.zmiana === null ? '–' : zeZnakiem(k.zmiana), k.sen === null ? '–' : `${fmtNum(k.sen)} h`, fmtNum(k.n)],
            })),
            {
              klucz: 'wolne',
              nazwa: t('Bez treningu'),
              blade: wolne.regeneracja === null,
              pola: [wartosc(wolne, wolne.regeneracja === null ? null : proc(wolne.regeneracja)), '–', wolne.sen === null ? '–' : `${fmtNum(wolne.sen)} h`, fmtNum(wolne.n)],
            },
          ]}
        />
      </Sekcja>

      <Sekcja tytul={t('Ranek po ciężkim dniu')} opis={t('Całe obciążenie dnia według WHOOP, nie tylko trening.')}>
        <Tabela naglowki={[t('Dzień'), t('Regen.'), t('Dni')]} wiersze={wiersze(d.koszt.obciazenie, OBCIAZENIE)} />
        <Wniosek w={d.koszt.obciazenieWniosek} min={d.minWniosek} co={(r) => (r < 0 ? t('Po ciężkich dniach regeneracja jest niższa niż po lekkich: o {r} pkt proc.', { r: fmtNum(-r) }) : t('Po ciężkich dniach regeneracja jest wyższa niż po lekkich: o {r} pkt proc.', { r: fmtNum(r) }))} brak={t('Na razie nie widać różnicy między rankiem po ciężkim i po lekkim dniu.')} />
      </Sekcja>

      <p className="tiny muted" style={{ margin: 0 }}>
        {t('Średnia pojawia się od {a} pomiarów, a wniosek od {b} w każdej z porównywanych grup. Treningi krótsze niż 10 minut się nie liczą. To obserwacje z Twoich danych, nie dowód przyczyny.', { a: d.minSrednia, b: d.minWniosek })}
      </p>
    </>
  );
}

function Sekcja({ tytul, opis, children }: { tytul: string; opis?: string; children: ReactNode }) {
  return (
    <section className="stack" style={{ gap: 6 }}>
      <h3 style={{ margin: 0 }}>{tytul}</h3>
      {opis && <p className="small muted" style={{ margin: 0 }}>{opis}</p>}
      {children}
    </section>
  );
}

function Tabela({ naglowki, wiersze }: { naglowki: string[]; wiersze: { klucz: string; nazwa: string; kropka?: number; blade: boolean; pola: string[] }[] }) {
  return (
    <table className="whoop-tabela">
      <thead>
        <tr>{naglowki.map((n) => <th key={n} scope="col">{n}</th>)}</tr>
      </thead>
      <tbody>
        {wiersze.map((w) => (
          <tr key={w.klucz}>
            <th scope="row">
              {w.kropka !== undefined && <span aria-hidden className="kropka" style={{ background: kolorRegeneracji(w.kropka) }} />}
              {w.nazwa}
            </th>
            {w.pola.map((p, i) => <td key={i} className={i === 0 && !w.blade ? 'glowna' : undefined}>{p}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Wniosek({ w, co, brak, min }: { w: WhoopWniosek; co: (r: number) => string; brak: string; min: number }) {
  return (
    <p className="small" style={{ margin: 0 }}>
      {w.stan === 'roznica' && w.roznica !== null ? <b>{co(w.roznica)}</b> : <span className="muted">{w.stan === 'brak' ? brak : t('Za mało danych na wniosek — potrzeba {min} w każdej grupie.', { min })}</span>}
    </p>
  );
}
