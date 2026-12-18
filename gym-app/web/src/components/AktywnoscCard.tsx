import { useQuery } from '@tanstack/react-query';
import { api, type WhoopAktywnosc } from '../lib/api';
import { fmtDate, fmtDistance, fmtDuration, fmtNum, fmtTime } from '../lib/format';
import { t } from '../lib/i18n';
import { nazwaSportu } from '../lib/sporty';
import { ZnakUslugi } from './Integracje';

/** Biegi i inne aktywności z WHOOP (120 dni), bez treningów zapisanych w TANQ. Tylko gdy WHOOP jest połączony. */
export function useAktywnosci() {
  const lista = useQuery({ queryKey: ['integrations'], queryFn: api.integrations });
  const polaczony = lista.data?.some((i) => i.provider === 'whoop' && i.connected) ?? false;
  const q = useQuery({ queryKey: ['whoop', 'activities'], queryFn: api.whoopActivities, staleTime: 5 * 60_000, enabled: polaczony });
  return { aktywnosci: polaczony ? (q.data ?? []) : [], laduje: lista.isLoading || (polaczony && q.isLoading), blad: polaczony ? q.error : null };
}

export function AktywnoscCard({ a }: { a: WhoopAktywnosc }) {
  const pola: [string, string][] = [[t('Czas'), fmtDuration(Math.round((Date.parse(a.koniec) - Date.parse(a.start)) / 1000))]];
  if (a.dystansM !== null) pola.push([t('Dystans'), fmtDistance(a.dystansM)]);
  if (a.avgHr !== null) pola.push([t('Śr. tętno'), fmtNum(Math.round(a.avgHr))]);
  if (a.strain !== null) pola.push(['Strain', fmtNum(a.strain)]);
  if (a.kcal !== null) pola.push(['kcal', fmtNum(a.kcal)]);
  return (
    <div className="card stack">
      <div className="row" style={{ gap: 12 }}>
        <div className="grow" style={{ minWidth: 0 }}>
          <h3>{nazwaSportu(a.sport)}</h3>
          <div className="small muted" style={{ textTransform: 'capitalize' }}>{fmtDate(a.start)}, {fmtTime(a.start)}</div>
        </div>
        <ZnakUslugi p="whoop" size={28} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(88px, 1fr))', gap: 8 }}>
        {pola.map(([label, v]) => <div key={label} className="stat"><div className="label">{label}</div><div className="value" style={{ whiteSpace: 'nowrap' }}>{v}</div></div>)}
      </div>
    </div>
  );
}
