import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Me, type Sesja, type Stats, type WhoopAktywnosc } from '../lib/api';
import { fmtClock, fmtDuration, fmtNum, fmtShortDate, fmtVolume, numToInput, parseNum, plural } from '../lib/format';
import { validBodyweight } from '../lib/bodyweight';
import { muscle } from '../lib/labels';
import { toast, useMe } from '../lib/hooks';
import { BarChart } from '../components/Charts';
import { IconBack, IconSpark } from '../components/Icons';
import { Confirm, Sheet } from '../components/Sheet';
import { bladHasla, PODPOWIEDZ_HASLA, poUsunieciuKonta, wyloguj } from '../lib/sesja';
import { getActiveWorkout } from '../lib/activeWorkout';
import { Link } from 'react-router';
import { locale, t } from '../lib/i18n';
import { JezykWybor } from '../components/JezykWybor';
import { PolaczeniaCard } from '../components/Integracje';
import { useAktywnosci } from '../components/AktywnoscCard';
import { WhoopTreningCard } from '../components/WhoopTrening';

const WEEK_METRICS: { key: keyof Stats['weekly'][number]; label: string; format: (v: number) => string }[] = [
  { key: 'workouts', label: t('Treningi'), format: (v) => fmtNum(v) },
  { key: 'durationS', label: t('Czas'), format: fmtDuration },
  { key: 'volumeKg', label: t('Objętość'), format: fmtVolume },
  { key: 'sets', label: t('Serie'), format: (v) => fmtNum(v) },
];

/** Biegi i inne aktywności z WHOOP w tygodniach wykresu (poniedziałek, to samo przesunięcie strefy co w GET /stats). */
function tygodnieWhoop(aktywnosci: WhoopAktywnosc[]) {
  const przesuniecie = new Date().getTimezoneOffset() * 60_000;
  const tygodnie = new Map<string, { workouts: number; durationS: number }>();
  for (const a of aktywnosci) {
    if (a.lekka) continue;
    const start = Date.parse(a.start);
    const d = new Date(start - przesuniecie);
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const klucz = d.toISOString().slice(0, 10);
    const w = tygodnie.get(klucz) ?? { workouts: 0, durationS: 0 };
    w.workouts++;
    w.durationS += Math.round((Date.parse(a.koniec) - start) / 1000);
    tygodnie.set(klucz, w);
  }
  return tygodnie;
}

export function Profile() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const stats = useQuery({ queryKey: ['stats'], queryFn: () => api.stats(12) });
  const [metric, setMetric] = useState(0);
  const logout = useMutation({ mutationFn: () => wyloguj(qc) });
  const [confirmLogout, setConfirmLogout] = useState(false);
  const { aktywnosci, blad: bladWhoop } = useAktywnosci();
  const whoop = useMemo(() => tygodnieWhoop(aktywnosci), [aktywnosci]);
  if (!me) return null;
  const s = stats.data;
  const m = WEEK_METRICS[metric];
  // objętość i serie są tylko z siłowni; biegi dokładają się do liczby treningów i czasu
  const zWhoop = m.key === 'workouts' || m.key === 'durationS' ? m.key : null;
  const biegi = zWhoop !== null && (s?.weekly.some((w) => whoop.has(w.weekStart)) ?? false);

  return (
    <div className="page">
      <div className="row" style={{ gap: 14 }}>
        <div className="avatar" style={{ width: 56, height: 56, fontSize: '1.2rem' }}>{me.displayName.slice(0, 2).toUpperCase()}</div>
        <div className="grow">
          <h1 className="ellipsis">{me.displayName}</h1>
          <div className="small muted ellipsis">{me.email}</div>
        </div>
      </div>

      <SecurityNotice me={me} />

      {stats.isLoading && <p className="muted">{t('Ładowanie statystyk…')}</p>}
      {stats.error && <p className="error">{stats.error.message}</p>}
      {s && (
        <>
          <div className="card">
            <div className="stats-row">
              <div className="stat"><div className="label">{t('Treningi')}</div><div className="value">{s.totals.workouts}</div></div>
              <div className="stat"><div className="label">{t('Łączny czas')}</div><div className="value">{fmtDuration(s.totals.durationS)}</div></div>
              <div className="stat"><div className="label">{t('Objętość')}</div><div className="value">{fmtVolume(s.totals.volumeKg)}</div></div>
            </div>
            <div className="divider" style={{ margin: '12px 0' }} />
            <div className="small">
              🔥 {t('Seria:')} <b>{s.streakWeeks} {plural(s.streakWeeks, 'tydzień', 'tygodnie', 'tygodni')}</b> <span className="muted">{t('z rzędu z co najmniej jednym treningiem')}</span>
            </div>
          </div>

          <div className="card stack">
            <div className="row between"><h2>{t('Ostatnie 12 tygodni')}</h2></div>
            <div className="chips">
              {WEEK_METRICS.map((x, i) => <button key={x.key} className={`chip${i === metric ? ' active' : ''}`} onClick={() => setMetric(i)}>{x.label}</button>)}
            </div>
            <BarChart
              bars={s.weekly.map((w) => ({ label: fmtShortDate(w.weekStart), tip: t('Tydzień od {data}', { data: fmtShortDate(w.weekStart) }), value: w[m.key] as number, extra: zWhoop ? (whoop.get(w.weekStart)?.[zWhoop] ?? 0) : 0 }))}
              format={m.format}
              axis={m.key === 'durationS' ? { unit: 3600, suffix: ' h' } : undefined}
              table={{ label: m.label }}
              stack={biegi ? { base: 'TANQ', extra: t('Biegi i inne (WHOOP)'), color: 'var(--whoop)' } : undefined}
            />
            {zWhoop && bladWhoop && <p className="tiny muted" style={{ margin: 0 }}>{t('Nie udało się pobrać aktywności z WHOOP — wykres pokazuje tylko treningi z TANQ.')}</p>}
          </div>

          <div className="card stack">
            <h2>{t('Partie mięśniowe')}</h2>
            <p className="small muted" style={{ margin: 0 }}>{t('Serie robocze w ostatnich 30 dniach (wg głównej partii ćwiczenia)')}</p>
            {s.muscles.length === 0 && <p className="muted small">{t('Brak danych')}</p>}
            {s.muscles.map((x) => {
              const max = s.muscles[0].sets;
              return (
                <div key={x.muscle} className="hbar">
                  <span className="ellipsis">{muscle(x.muscle)}</span>
                  <div className="track"><div className="fill" style={{ width: `${(x.sets / max) * 100}%` }} /></div>
                  <span className="val">{x.sets}</span>
                </div>
              );
            })}
          </div>

          <Calendar days={s.days} />
        </>
      )}

      <WhoopTreningCard />
      <PlanCard />
      <PolaczeniaCard />
      <Settings />
      <Language />
      <Security />
      <button className="btn danger block" onClick={() => (getActiveWorkout() ? setConfirmLogout(true) : logout.mutate())} disabled={logout.isPending}>
        {logout.isPending ? t('Wylogowywanie…') : t('Wyloguj się')}
      </button>
      <p className="tiny muted center">{t('TANQ · wersja {v}', { v: '0.1' })}</p>
      {confirmLogout && (
        <Confirm
          title={t('Wylogować się?')}
          message={t('Masz niezakończony trening. Po wylogowaniu zniknie z tego urządzenia — zakończ go najpierw, jeśli chcesz go zapisać.')}
          confirmLabel={t('Wyloguj i usuń trening')}
          danger
          onConfirm={() => logout.mutate()}
          onClose={() => setConfirmLogout(false)}
        />
      )}
    </div>
  );
}

function Calendar({ days }: { days: string[] }) {
  const [offset, setOffset] = useState(0);
  const set = useMemo(() => new Set(days), [days]);
  const { aktywnosci } = useAktywnosci();
  const whoop = useMemo(() => new Set(aktywnosci.filter((a) => !a.lekka).map((a) => {
    const d = new Date(a.start);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })), [aktywnosci]);
  const base = new Date();
  const month = new Date(base.getFullYear(), base.getMonth() + offset, 1);
  const first = (month.getDay() + 6) % 7; // Monday first
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const iso = (d: number) => `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const todayIso = new Date(base.getTime() - base.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const inMonth = Array.from({ length: count }, (_, i) => iso(i + 1)).filter((d) => set.has(d)).length;
  return (
    <div className="card stack">
      <div className="row between">
        <button className="icon-btn" onClick={() => setOffset(offset - 1)} aria-label={t('Poprzedni miesiąc')}><IconBack /></button>
        <div className="center">
          <h2 style={{ textTransform: 'capitalize' }}>{month.toLocaleDateString(locale, { month: 'long', year: 'numeric' })}</h2>
          <div className="small muted">{inMonth} {plural(inMonth, 'trening', 'treningi', 'treningów')}</div>
        </div>
        <button className="icon-btn" onClick={() => setOffset(offset + 1)} disabled={offset >= 0} aria-label={t('Następny miesiąc')} style={{ transform: 'rotate(180deg)' }}><IconBack /></button>
      </div>
      <div className="calendar">
        {[t('Pn'), t('Wt'), t('Śr'), t('Cz'), t('Pt'), t('So'), t('Nd')].map((d) => <div key={d} className="dow">{d}</div>)}
        {Array.from({ length: first }, (_, i) => <div key={`e${i}`} />)}
        {Array.from({ length: count }, (_, i) => {
          const d = iso(i + 1);
          return <div key={d} className={`day${set.has(d) ? ' on' : ''}${whoop.has(d) ? ' whoop' : ''}${d === todayIso ? ' today' : ''}`} aria-label={set.has(d) ? (whoop.has(d) ? t('{n} – trening i aktywność z WHOOP', { n: i + 1 }) : t('{n} – trening', { n: i + 1 })) : whoop.has(d) ? t('{n} – aktywność z WHOOP', { n: i + 1 }) : undefined}>{i + 1}</div>;
        })}
      </div>
      {whoop.size > 0 && <div className="tiny muted row" style={{ gap: 6 }}><span aria-hidden className="kropka-whoop" />{t('Bieg lub inna aktywność z WHOOP')}</div>}
    </div>
  );
}

const GOAL_LABEL = { strength: t('Siła'), muscle: t('Budowa mięśni'), fat_loss: t('Redukcja i kondycja'), general: t('Ogólna sprawność') } as const;
const EQUIPMENT_LABEL = { gym: t('Siłownia'), dumbbells: t('Dom: hantle'), bodyweight: t('Dom: bez sprzętu') } as const;

function PlanCard() {
  const { data: me } = useMe();
  const p = me?.profile;
  return (
    <div className="card stack">
      <h2>{t('Twój plan')}</h2>
      {p && !p.skipped ? (
        <p className="small muted" style={{ margin: 0 }}>
          {GOAL_LABEL[p.goal]} · {p.daysPerWeek} {plural(p.daysPerWeek, 'dzień', 'dni', 'dni')} {t('w tygodniu')} · {p.sessionMinutes} min · {EQUIPMENT_LABEL[p.equipment]}
        </p>
      ) : (
        <p className="small muted" style={{ margin: 0 }}>{t('Odpowiedz na kilka pytań, a ułożę rutyny dopasowane do Twojego celu, czasu i sprzętu.')}</p>
      )}
      <Link to="/plan" className="btn"><IconSpark width={18} height={18} /> {p && !p.skipped ? t('Dopasuj plan ponownie') : t('Ułóż plan')}</Link>
    </div>
  );
}

function Settings() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [name, setName] = useState(me?.displayName ?? '');
  const [rest, setRest] = useState(me?.defaultRestSeconds ?? 90);
  const [weight, setWeight] = useState(numToInput(me?.bodyweightKg));
  const kg = parseNum(weight);
  const weightOk = weight.trim() === '' || validBodyweight(kg);
  const weightChanged = kg !== (me?.bodyweightKg ?? null);
  const save = useMutation({
    mutationFn: () => api.updateMe({ displayName: name, defaultRestSeconds: rest, ...(weightChanged ? { bodyweightKg: kg } : {}) }),
    onSuccess: (u) => {
      if (weightChanged) ['workouts', 'workout', 'stats', 'records', 'exercise'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
      qc.setQueryData<Me>(['me'], (old) => ({ ...old, ...u }));
      toast(t('Zapisano ustawienia'));
    },
  });
  return (
    <form className="card stack" style={{ gap: 12 }} onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <h2>{t('Ustawienia')}</h2>
      <div className="field">
        <label htmlFor="s-name">{t('Nazwa wyświetlana')}</label>
        <input id="s-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
      </div>
      <div className="field">
        <label htmlFor="s-rest">{t('Domyślny czas przerwy')}</label>
        <select id="s-rest" className="input" value={rest} onChange={(e) => setRest(Number(e.target.value))}>
          {[0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300].map((s) => <option key={s} value={s}>{s ? fmtClock(s) : t('Wyłączony')}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="s-weight">{t('Waga ciała (kg)')}</label>
        <input id="s-weight" className="input" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} autoComplete="off" />
        <span className="tiny muted">{t('Doliczana do ciężaru w podciąganiu, dipach i wyprostach tułowia.')}</span>
      </div>
      {!weightOk && <p className="error" style={{ margin: 0 }}>{t('Wpisz wagę od 25 do 350 kg.')}</p>}
      {save.error && <p className="error">{save.error.message}</p>}
      <button className="btn block" disabled={save.isPending || !name.trim() || !weightOk}>{t('Zapisz ustawienia')}</button>
    </form>
  );
}

function Language() {
  return (
    <div className="card stack">
      <h2>{t('Język')}</h2>
      <JezykWybor />
    </div>
  );
}

/** device description from the server (opisUrzadzenia: "<system>, <browser>"); its Polish parts are translated by wzory */
const opisUrzadzenia = (u: string | null | undefined) => (u ? t(u) : t('Nieznane urządzenie'));

const fmtWhen = (v: string | number) => {
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString(locale, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

/** failed login attempts / logins from new devices since the user last looked (from /api/auth/me) */
function SecurityNotice({ me }: { me: Me }) {
  const qc = useQueryClient();
  const seen = useMutation({
    mutationFn: api.securitySeen,
    onSuccess: () => {
      qc.setQueryData<Me>(['me'], (old) => (old ? { ...old, bezpieczenstwo: { nieudaneProby: 0, noweUrzadzenia: [] } } : old));
    },
  });
  const b = me.bezpieczenstwo;
  const tries = b?.nieudaneProby ?? 0;
  const devices = b?.noweUrzadzenia ?? [];
  if (!tries && !devices.length) return null;
  return (
    <div className="notice warn small" role="alert">
      {tries > 0 && (
        <div>
          <b>{t('{n} {proby} logowania', { n: tries, proby: plural(tries, 'nieudana próba', 'nieudane próby', 'nieudanych prób') })}</b> {t('na Twoje konto od ostatniego razu.')}
        </div>
      )}
      {devices.length > 0 && (
        <>
          <div style={{ marginTop: tries > 0 ? 6 : 0 }}><b>{t('Logowanie z nowego urządzenia:')}</b></div>
          <ul>
            {devices.map((d, i) => <li key={i}>{opisUrzadzenia(d.urzadzenie)}{fmtWhen(d.kiedy) && ` · ${fmtWhen(d.kiedy)}`}</li>)}
          </ul>
        </>
      )}
      <div className="muted" style={{ marginTop: 6 }}>{t('Jeśli to nie Ty — zmień hasło i wyloguj inne urządzenia w sekcji Bezpieczeństwo poniżej.')}</div>
      {seen.error && <div className="error" style={{ marginTop: 6 }}>{seen.error.message}</div>}
      <button className="btn sm" style={{ marginTop: 8 }} onClick={() => seen.mutate()} disabled={seen.isPending}>
        {t('Rozumiem — schowaj')}
      </button>
    </div>
  );
}

function Security() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const sessions = useQuery({ queryKey: ['sesje'], queryFn: api.sessions });
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmOthers, setConfirmOthers] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const change = useMutation({
    mutationFn: () => api.changePassword(current, next),
    onSuccess: (r) => {
      setCurrent('');
      setNext('');
      qc.invalidateQueries({ queryKey: ['sesje'] });
      toast(r?.usuniete ? t('Hasło zmienione. Wylogowano inne urządzenia ({n}).', { n: r.usuniete }) : t('Hasło zmienione'));
    },
  });
  const others = useMutation({
    mutationFn: api.logoutOthers,
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['sesje'] });
      toast(r.usuniete ? t('Wylogowano {n} {urzadzenia}', { n: r.usuniete, urzadzenia: plural(r.usuniete, 'urządzenie', 'urządzenia', 'urządzeń') }) : t('Nie było innych zalogowanych urządzeń'));
    },
  });
  const drop = useMutation({
    mutationFn: (s: Sesja) => api.deleteSession(s.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sesje'] });
      toast(t('Urządzenie wylogowane'));
    },
  });

  const onChange = (e: FormEvent) => {
    e.preventDefault();
    const err = next === current ? t('Nowe hasło musi być inne niż obecne.') : bladHasla(next, me?.email);
    setFormError(err);
    if (!err) change.mutate();
  };

  const list = sessions.data ?? [];
  const hasOthers = list.some((s) => !s.biezaca);

  return (
    <div className="card stack" style={{ gap: 12 }}>
      <h2>{t('Bezpieczeństwo')}</h2>

      <form className="stack" style={{ gap: 12 }} onSubmit={onChange}>
        <h3 className="small" style={{ margin: 0 }}>{t('Zmień hasło')}</h3>
        {/* lets password managers tie the new password to the account */}
        <input type="email" value={me?.email ?? ''} autoComplete="username" readOnly hidden />
        <div className="field">
          <label htmlFor="p-current">{t('Obecne hasło')}</label>
          <input id="p-current" className="input" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required maxLength={200} autoComplete="current-password" />
        </div>
        <div className="field">
          <label htmlFor="p-new">{t('Nowe hasło')}</label>
          <input id="p-new" className="input" type="password" value={next} onChange={(e) => setNext(e.target.value)} required maxLength={200} autoComplete="new-password" />
          <span className="tiny muted">{PODPOWIEDZ_HASLA} {t('Po zmianie inne urządzenia zostaną wylogowane.')}</span>
        </div>
        {(formError ?? change.error?.message) && <p className="error" role="alert" style={{ margin: 0 }}>{formError ?? change.error?.message}</p>}
        <button className="btn block" disabled={change.isPending || !current || !next}>{change.isPending ? t('Zmieniam…') : t('Zmień hasło')}</button>
      </form>

      <div className="divider" />

      <h3 className="small" style={{ margin: 0 }}>{t('Zalogowane urządzenia')}</h3>
      {sessions.isLoading && <p className="small muted" style={{ margin: 0 }}>{t('Ładowanie…')}</p>}
      {sessions.error && <p className="error" style={{ margin: 0 }}>{sessions.error.message}</p>}
      {list.length > 0 && (
        <div className="card tight">
          {list.map((s) => (
            <div key={s.id} className="list-item">
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="small ellipsis">
                  {opisUrzadzenia(s.urzadzenie)} {s.biezaca && <span className="badge">{t('To urządzenie')}</span>}
                </div>
                <div className="tiny muted">
                  {fmtWhen(s.ostatnio) ? t('Ostatnio: {kiedy}', { kiedy: fmtWhen(s.ostatnio) }) : ''}
                  {fmtWhen(s.utworzona) ? ` · ${t('zalogowano {kiedy}', { kiedy: fmtWhen(s.utworzona) })}` : ''}
                </div>
              </div>
              {!s.biezaca && (
                <button className="btn sm" onClick={() => drop.mutate(s)} disabled={drop.isPending && drop.variables?.id === s.id}>{t('Wyloguj')}</button>
              )}
            </div>
          ))}
        </div>
      )}
      {drop.error && <p className="error" style={{ margin: 0 }}>{drop.error.message}</p>}
      {others.error && <p className="error" style={{ margin: 0 }}>{others.error.message}</p>}
      <button className="btn block" onClick={() => setConfirmOthers(true)} disabled={others.isPending || (sessions.isSuccess && !hasOthers)}>
        {t('Wyloguj inne urządzenia')}
      </button>

      <div className="divider" />

      <button className="btn danger block" onClick={() => setDeleting(true)}>{t('Usuń konto')}</button>

      {confirmOthers && (
        <Confirm
          title={t('Wylogować inne urządzenia?')}
          message={t('Wszystkie inne telefony i komputery zostaną wylogowane z Twojego konta. To urządzenie zostaje zalogowane.')}
          confirmLabel={t('Wyloguj inne')}
          onConfirm={() => others.mutate()}
          onClose={() => setConfirmOthers(false)}
        />
      )}
      {deleting && <DeleteAccount onClose={() => setDeleting(false)} />}
    </div>
  );
}

function DeleteAccount({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const [password, setPassword] = useState('');
  const del = useMutation({
    mutationFn: () => api.deleteAccount(password),
    onSuccess: () => poUsunieciuKonta(qc),
  });
  return (
    <Sheet title={t('Usunąć konto?')} onClose={onClose}>
      <form className="stack" style={{ gap: 12 }} onSubmit={(e) => { e.preventDefault(); del.mutate(); }}>
        <p className="muted" style={{ margin: 0 }}>
          {t('Konto i')} <b>{t('wszystkie dane')}</b> {t('— treningi, rutyny, własne ćwiczenia i rekordy — zostaną usunięte na zawsze. Tej operacji nie można cofnąć.')}
        </p>
        <input type="email" value={me?.email ?? ''} autoComplete="username" readOnly hidden />
        <div className="field">
          <label htmlFor="d-password">{t('Wpisz hasło, żeby potwierdzić')}</label>
          <input id="d-password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required maxLength={200} autoComplete="current-password" autoFocus />
        </div>
        {del.error && <p className="error" role="alert" style={{ margin: 0 }}>{del.error.message}</p>}
        <button className="btn block danger-fill" disabled={del.isPending || del.isSuccess || !password}>{del.isPending ? t('Usuwanie…') : t('Usuń konto na zawsze')}</button>
        <button type="button" className="btn block" onClick={onClose}>{t('Anuluj')}</button>
      </form>
    </Sheet>
  );
}
