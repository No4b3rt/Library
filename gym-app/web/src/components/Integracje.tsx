import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Integracja, type Provider, type WhoopSummary } from '../lib/api';
import { fmtNum } from '../lib/format';
import { toast } from '../lib/hooks';
import { t } from '../lib/i18n';
import { Confirm } from './Sheet';

const NAZWA: Record<Provider, string> = { strava: 'Strava', whoop: 'WHOOP', dropbox: 'Dropbox' };

/** Znak usługi: Strava pomarańczowa #FC4C02, WHOOP czarny z turkusem (docs/reports/Kolory aplikacji TANQ.md), Dropbox niebieski #0061FE. */
export function ZnakUslugi({ p, size = 36 }: { p: Provider; size?: number }) {
  const styl =
    p === 'strava'
      ? { background: '#FC4C02', color: '#fff' }
      : p === 'dropbox'
        ? { background: '#0061FE', color: '#fff' }
        : { background: '#000', color: '#00F19F', border: '1px solid var(--border)' };
  return (
    <span aria-hidden style={{ ...styl, width: size, height: size, borderRadius: 10, display: 'inline-grid', placeItems: 'center', fontWeight: 800, fontSize: size * 0.42, flex: 'none' }}>
      {p === 'strava' ? 'S' : p === 'dropbox' ? 'D' : 'W'}
    </span>
  );
}

const WYNIKI: Record<string, string> = {
  ok: t('Połączono konto {nazwa}.'),
  odmowa: t('{nazwa}: nie udzielono zgody — konto nie zostało połączone.'),
  zakres: t('{nazwa}: zaznacz zgodę na dodawanie aktywności i połącz ponownie.'),
  wygaslo: t('{nazwa}: link wygasł — spróbuj połączyć jeszcze raz.'),
  blad: t('{nazwa}: nie udało się połączyć — spróbuj później.'),
};

/** zmiana ze znakiem: +5, −9, 0 */
export const zeZnakiem = (n: number) => (n > 0 ? `+${fmtNum(n)}` : n < 0 ? `−${fmtNum(-n)}` : '0');

/** kolor wyniku regeneracji jak w WHOOP: ≥ 67 % zielony, 34–66 % żółty, ≤ 33 % czerwony */
export const kolorRegeneracji = (s: number) => (s >= 67 ? 'var(--whoop-recovery-high)' : s >= 34 ? 'var(--whoop-recovery-medium)' : 'var(--whoop-recovery-low)');

/** Karta „Połączenia” w profilu: Strava (wysyłanie treningów) i WHOOP (regeneracja, sen, obciążenie). */
export function PolaczeniaCard() {
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const lista = useQuery({ queryKey: ['integrations'], queryFn: api.integrations });

  // powrót z ekranu zgody: /profile?integracja=strava&wynik=ok
  useEffect(() => {
    const p = params.get('integracja');
    const w = params.get('wynik');
    if ((p === 'strava' || p === 'whoop' || p === 'dropbox') && w) {
      toast((WYNIKI[w] ?? WYNIKI.blad).replace('{nazwa}', NAZWA[p]));
      qc.invalidateQueries({ queryKey: ['integrations'] });
      const n = new URLSearchParams(params);
      n.delete('integracja');
      n.delete('wynik');
      setParams(n, { replace: true });
    }
  }, [params, setParams, qc]);

  return (
    <div className="card stack">
      <h2>{t('Połączenia')}</h2>
      {lista.isLoading && <p className="muted small">{t('Ładowanie…')}</p>}
      {lista.error && <p className="error small">{lista.error.message}</p>}
      {/* usługa nieznana tej wersji aplikacji (serwer nowszy niż zapamiętana wersja PWA) — pomijamy zamiast pokazać ją jako WHOOP */}
      {lista.data?.filter((i) => i.provider in NAZWA).map((i) => <Usluga key={i.provider} i={i} />)}
    </div>
  );
}

function Usluga({ i }: { i: Integracja }) {
  const qc = useQueryClient();
  const [rozlacz, setRozlacz] = useState(false);
  const start = useMutation({
    mutationFn: () => api.integrationStart(i.provider),
    onSuccess: ({ url }) => window.location.assign(url),
    onError: (e) => toast(e.message),
  });
  const odlacz = useMutation({
    mutationFn: () => api.integrationDisconnect(i.provider),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['integrations'] });
      qc.removeQueries({ queryKey: ['whoop'] });
      qc.invalidateQueries({ queryKey: ['workout-integrations'] });
      toast(t('Rozłączono konto {nazwa}.').replace('{nazwa}', NAZWA[i.provider]));
    },
    onError: (e) => toast(e.message),
  });
  const auto = useMutation({
    mutationFn: (autoUpload: boolean) => api.integrationUpdate(i.provider, { autoUpload }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['integrations'] }),
    onError: (e) => toast(e.message),
  });

  const opis =
    i.provider === 'strava'
      ? t('Zakończone treningi trafiają do Stravy jako „Trening siłowy” z listą ćwiczeń i serii.')
      : i.provider === 'dropbox'
        ? t('Zakończone treningi trafiają jako plik do Twojego Dropboxa, a tapiriik.com przenosi je do Stravy jako „Trening siłowy” (Strava dalej do WHOOP).')
        : t('Regeneracja, sen i obciążenie dnia z WHOOP oraz tętno i strain przy treningach.');

  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
        <ZnakUslugi p={i.provider} />
        <div className="grow" style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 650 }}>{NAZWA[i.provider]}</div>
          <div className="small muted">
            {!i.available
              ? i.provider === 'strava'
                ? t('Bez automatycznego wysyłania: przy każdym treningu pobierzesz plik i wgrasz go na strava.com.')
                : t('Jeszcze niedostępne na tym serwerze')
              : i.connected
                ? i.provider === 'dropbox'
                  ? t('Połączono — pliki trafiają do folderu Apps/TANQ/strength. W tapiriik.com połącz Dropbox (pełny dostęp, folder /Apps/TANQ) i Stravę.')
                  : t('Połączono')
                : opis}
          </div>
          {i.lastError && <div className="small error">{t(i.lastError)}</div>}
        </div>
        {i.available && !i.connected && (
          <button className="btn sm primary" onClick={() => start.mutate()} disabled={start.isPending}>{start.isPending ? t('Łączenie…') : t('Połącz')}</button>
        )}
        {i.connected && (
          <button className="btn sm" onClick={() => setRozlacz(true)} disabled={odlacz.isPending}>{t('Rozłącz')}</button>
        )}
      </div>
      {i.connected && (i.provider === 'strava' || i.provider === 'dropbox') && (
        <label className="row small" style={{ gap: 10, cursor: 'pointer' }}>
          <input type="checkbox" checked={i.settings.autoUpload !== false} disabled={auto.isPending} onChange={(e) => auto.mutate(e.target.checked)} style={{ width: 20, height: 20, accentColor: 'var(--accent)' }} />
          {t('Wysyłaj każdy zakończony trening automatycznie')}
        </label>
      )}
      {i.connected && i.provider === 'whoop' && <WhoopDzis />}
      {rozlacz && (
        <Confirm
          title={t('Rozłączyć {nazwa}?').replace('{nazwa}', NAZWA[i.provider])}
          message={t('TANQ usunie zapisane klucze dostępu i cofnie zgodę w usłudze. Aktywności już wysłane do Stravy zostaną.')}
          confirmLabel={t('Rozłącz')}
          danger
          onConfirm={() => odlacz.mutate()}
          onClose={() => setRozlacz(false)}
        />
      )}
    </div>
  );
}

function Kafel({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="stat" style={{ background: 'var(--surface-2)', borderRadius: 10, padding: '8px 10px' }}>
      <div className="label">{label}</div>
      <div className="value" style={color ? { color } : undefined}>{value}</div>
    </div>
  );
}

function WhoopDzis() {
  const q = useQuery<WhoopSummary>({ queryKey: ['whoop', 'summary'], queryFn: api.whoopSummary, staleTime: 5 * 60_000 });
  if (q.isLoading) return <p className="muted small" style={{ margin: 0 }}>{t('Ładowanie danych WHOOP…')}</p>;
  if (q.error) return <p className="error small" style={{ margin: 0 }}>{q.error.message}</p>;
  const d = q.data!;
  if (!d.recovery && !d.sleep && !d.cycle) return <p className="muted small" style={{ margin: 0 }}>{t('WHOOP nie ma jeszcze ocenionych danych.')}</p>;
  return (
    <div className="stack" style={{ gap: 6 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(96px, 1fr))', gap: 8 }}>
        {d.recovery && <Kafel label={t('Regeneracja')} value={`${d.recovery.score}%`} color={kolorRegeneracji(d.recovery.score)} />}
        {d.recovery?.hrv != null && <Kafel label="HRV" value={`${fmtNum(Math.round(d.recovery.hrv))} ms`} />}
        {d.recovery?.rhr != null && <Kafel label={t('Tętno spocz.')} value={`${fmtNum(Math.round(d.recovery.rhr))}`} />}
        {d.sleep && <Kafel label={t('Sen')} value={`${fmtNum(d.sleep.hours)} h${d.sleep.performance != null ? ` · ${Math.round(d.sleep.performance)}%` : ''}`} />}
        {d.cycle && <Kafel label={t('Obciążenie dnia')} value={fmtNum(d.cycle.strain)} />}
      </div>
      {d.recovery?.calibrating && <p className="tiny muted" style={{ margin: 0 }}>{t('WHOOP jeszcze się kalibruje — wyniki mogą być mniej dokładne.')}</p>}
    </div>
  );
}

/** Na ekranie treningu: aktywność w Stravie (wyślij / zobacz) i dane WHOOP z czasu treningu. */
export function TreningIntegracje({ id }: { id: string }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['workout-integrations', id],
    queryFn: () => api.workoutIntegrations(id),
    // świeżo zakończony trening: wysyłka do Stravy trwa w tle — odpytujemy, aż się skończy
    refetchInterval: (query) => (query.state.data?.strava?.status === 'pending' ? 3000 : false),
  });
  const wyslij = useMutation({
    mutationFn: () => api.sendToStrava(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['workout-integrations', id] });
      toast(t('Wysłano do Stravy'));
    },
    onError: (e) => {
      qc.invalidateQueries({ queryKey: ['workout-integrations', id] });
      toast(e.message);
    },
  });
  const plik = useMutation({
    mutationFn: () => api.stravaFile(id),
    onSuccess: ({ fileName, content }) => {
      const url = URL.createObjectURL(new Blob([content], { type: 'application/vnd.garmin.tcx+xml' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    },
    onError: (e) => toast(e.message),
  });
  const doDropboxa = useMutation({
    mutationFn: () => api.sendToDropbox(id),
    onSettled: () => qc.invalidateQueries({ queryKey: ['workout-integrations', id] }),
    onError: (e) => toast(e.message),
  });
  const d = q.data;
  if (!d) return null;
  const s = d.strava;
  const w = d.whoop;
  const b = d.dropbox ?? null;
  return (
    <div className="card stack" style={{ gap: 12 }}>
      {!s && b && (
        <div className="row" style={{ gap: 12 }}>
          <ZnakUslugi p="strava" size={32} />
          <div className="grow small" style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 650 }}>{t('Strava przez Dropbox')}</div>
            <div className="muted">
              {b.status === 'ok'
                ? t('Plik jest w Dropboxie — tapiriik przeniesie go do Stravy')
                : b.status === 'pending'
                  ? t('Wysyłanie…')
                  : b.status === 'error'
                    ? t(b.error ?? 'Nie udało się wysłać')
                    : t('Nie wysłano')}
            </div>
          </div>
          {b.connected && b.status !== 'pending' && (
            <button className={`btn sm${b.status === 'ok' ? '' : ' primary'}`} onClick={() => doDropboxa.mutate()} disabled={doDropboxa.isPending}>
              {doDropboxa.isPending ? t('Wysyłanie…') : b.status === null ? t('Wyślij') : t('Wyślij ponownie')}
            </button>
          )}
        </div>
      )}
      {!s && !b && (
        <div className="row" style={{ gap: 12 }}>
          <ZnakUslugi p="strava" size={32} />
          <div className="grow small" style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 650 }}>Strava</div>
            <div className="muted">
              {t('Pobierz plik i wgraj go na')}{' '}
              <a href="https://www.strava.com/upload/select" target="_blank" rel="noopener noreferrer">strava.com/upload</a>
              {t(', potem zmień typ na „Trening siłowy”.')}
            </div>
          </div>
          <button className="btn sm" onClick={() => plik.mutate()} disabled={plik.isPending}>{plik.isPending ? t('Przygotowanie…') : t('Pobierz plik')}</button>
        </div>
      )}
      {s && (
        <div className="row" style={{ gap: 12 }}>
          <ZnakUslugi p="strava" size={32} />
          <div className="grow small" style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 650 }}>Strava</div>
            <div className="muted">
              {s.status === 'ok' ? t('Trening jest w Stravie') : s.status === 'pending' ? t('Wysyłanie…') : s.status === 'error' ? t(s.error ?? 'Nie udało się wysłać') : t('Nie wysłano')}
            </div>
          </div>
          {s.status === 'ok' && s.url && (
            <a className="btn sm" href={s.url} target="_blank" rel="noopener noreferrer">{t('Zobacz')}</a>
          )}
          {s.connected && (s.status === null || s.status === 'error') && (
            <button className="btn sm primary" onClick={() => wyslij.mutate()} disabled={wyslij.isPending}>
              {wyslij.isPending ? t('Wysyłanie…') : s.status === 'error' ? t('Wyślij ponownie') : t('Wyślij')}
            </button>
          )}
        </div>
      )}
      {s && w && <div className="divider" />}
      {w && (
        <div className="stack" style={{ gap: 8 }}>
          <div className="row" style={{ gap: 12 }}>
            <ZnakUslugi p="whoop" size={32} />
            <div className="grow small">
              <div style={{ fontWeight: 650 }}>WHOOP</div>
              <div className="muted">
                {w.error ? t(w.error) : w.workout ? t('Aktywność z czasu tego treningu') : t('Brak aktywności WHOOP w czasie tego treningu')}
              </div>
            </div>
          </div>
          {w.workout && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))', gap: 8 }}>
              {w.workout.strain != null && <Kafel label="Strain" value={fmtNum(w.workout.strain)} />}
              {w.workout.avgHr != null && <Kafel label={t('Śr. tętno')} value={fmtNum(Math.round(w.workout.avgHr))} />}
              {w.workout.maxHr != null && <Kafel label={t('Maks. tętno')} value={fmtNum(Math.round(w.workout.maxHr))} />}
              {w.workout.kcal != null && <Kafel label="kcal" value={fmtNum(w.workout.kcal)} />}
            </div>
          )}
          {w.nextMorning && (
            <div className="small">
              <span className="muted">{t('Następny ranek:')}</span> <b>{t('regeneracja {n}%', { n: w.nextMorning.regeneracja })}</b>
              {w.nextMorning.zmiana !== null && <span className="muted"> ({t('{n} względem ranka przed treningiem', { n: zeZnakiem(w.nextMorning.zmiana) })})</span>}
              {w.nextMorning.sen !== null && <>{' · '}{t('sen {h} h', { h: fmtNum(w.nextMorning.sen) })}</>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
