import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Stats } from '../lib/api';
import { fmtClock, fmtDuration, fmtNum, fmtShortDate, fmtVolume, plural } from '../lib/format';
import { muscle } from '../lib/labels';
import { toast, useMe } from '../lib/hooks';
import { BarChart } from '../components/Charts';
import { IconBack, IconSpark } from '../components/Icons';
import { Link } from 'react-router';

const WEEK_METRICS: { key: keyof Stats['weekly'][number]; label: string; format: (v: number) => string }[] = [
  { key: 'workouts', label: 'Treningi', format: (v) => fmtNum(v) },
  { key: 'durationS', label: 'Czas', format: fmtDuration },
  { key: 'volumeKg', label: 'Objętość', format: fmtVolume },
  { key: 'sets', label: 'Serie', format: (v) => fmtNum(v) },
];

export function Profile() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const stats = useQuery({ queryKey: ['stats'], queryFn: () => api.stats(12) });
  const [metric, setMetric] = useState(0);
  const logout = useMutation({ mutationFn: api.logout, onSuccess: () => qc.clear() });
  if (!me) return null;
  const s = stats.data;
  const m = WEEK_METRICS[metric];

  return (
    <div className="page">
      <div className="row" style={{ gap: 14 }}>
        <div className="avatar" style={{ width: 56, height: 56, fontSize: '1.2rem' }}>{me.displayName.slice(0, 2).toUpperCase()}</div>
        <div className="grow">
          <h1 className="ellipsis">{me.displayName}</h1>
          <div className="small muted ellipsis">{me.email}</div>
        </div>
      </div>

      {stats.isLoading && <p className="muted">Ładowanie statystyk…</p>}
      {stats.error && <p className="error">{stats.error.message}</p>}
      {s && (
        <>
          <div className="card">
            <div className="stats-row">
              <div className="stat"><div className="label">Treningi</div><div className="value">{s.totals.workouts}</div></div>
              <div className="stat"><div className="label">Łączny czas</div><div className="value">{fmtDuration(s.totals.durationS)}</div></div>
              <div className="stat"><div className="label">Objętość</div><div className="value">{fmtVolume(s.totals.volumeKg)}</div></div>
            </div>
            <div className="divider" style={{ margin: '12px 0' }} />
            <div className="small">
              🔥 Seria: <b>{s.streakWeeks} {plural(s.streakWeeks, 'tydzień', 'tygodnie', 'tygodni')}</b> <span className="muted">z rzędu z co najmniej jednym treningiem</span>
            </div>
          </div>

          <div className="card stack">
            <div className="row between"><h2>Ostatnie 12 tygodni</h2></div>
            <div className="chips">
              {WEEK_METRICS.map((x, i) => <button key={x.key} className={`chip${i === metric ? ' active' : ''}`} onClick={() => setMetric(i)}>{x.label}</button>)}
            </div>
            <BarChart
              bars={s.weekly.map((w) => ({ label: fmtShortDate(w.weekStart), tip: `Tydzień od ${fmtShortDate(w.weekStart)}`, value: w[m.key] as number }))}
              format={m.format}
              table={{ label: m.label }}
            />
          </div>

          <div className="card stack">
            <h2>Partie mięśniowe</h2>
            <p className="small muted" style={{ margin: 0 }}>Serie robocze w ostatnich 30 dniach (wg głównej partii ćwiczenia)</p>
            {s.muscles.length === 0 && <p className="muted small">Brak danych</p>}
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

      <PlanCard />
      <Settings />
      <button className="btn danger block" onClick={() => logout.mutate()}>Wyloguj się</button>
      <p className="tiny muted center">Seria · wersja 0.1</p>
    </div>
  );
}

function Calendar({ days }: { days: string[] }) {
  const [offset, setOffset] = useState(0);
  const set = useMemo(() => new Set(days), [days]);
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
        <button className="icon-btn" onClick={() => setOffset(offset - 1)} aria-label="Poprzedni miesiąc"><IconBack /></button>
        <div className="center">
          <h2 style={{ textTransform: 'capitalize' }}>{month.toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' })}</h2>
          <div className="small muted">{inMonth} {plural(inMonth, 'trening', 'treningi', 'treningów')}</div>
        </div>
        <button className="icon-btn" onClick={() => setOffset(offset + 1)} disabled={offset >= 0} aria-label="Następny miesiąc" style={{ transform: 'rotate(180deg)' }}><IconBack /></button>
      </div>
      <div className="calendar">
        {['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'].map((d) => <div key={d} className="dow">{d}</div>)}
        {Array.from({ length: first }, (_, i) => <div key={`e${i}`} />)}
        {Array.from({ length: count }, (_, i) => {
          const d = iso(i + 1);
          return <div key={d} className={`day${set.has(d) ? ' on' : ''}${d === todayIso ? ' today' : ''}`} aria-label={set.has(d) ? `${i + 1} – trening` : undefined}>{i + 1}</div>;
        })}
      </div>
    </div>
  );
}

const GOAL_LABEL = { strength: 'Siła', muscle: 'Budowa mięśni', fat_loss: 'Redukcja i kondycja', general: 'Ogólna sprawność' } as const;
const EQUIPMENT_LABEL = { gym: 'Siłownia', dumbbells: 'Dom: hantle', bodyweight: 'Dom: bez sprzętu' } as const;

function PlanCard() {
  const { data: me } = useMe();
  const p = me?.profile;
  return (
    <div className="card stack">
      <h2>Twój plan</h2>
      {p && !p.skipped ? (
        <p className="small muted" style={{ margin: 0 }}>
          {GOAL_LABEL[p.goal]} · {p.daysPerWeek} {plural(p.daysPerWeek, 'dzień', 'dni', 'dni')} w tygodniu · {p.sessionMinutes} min · {EQUIPMENT_LABEL[p.equipment]}
        </p>
      ) : (
        <p className="small muted" style={{ margin: 0 }}>Odpowiedz na kilka pytań, a ułożę rutyny dopasowane do Twojego celu, czasu i sprzętu.</p>
      )}
      <Link to="/plan" className="btn"><IconSpark width={18} height={18} /> {p && !p.skipped ? 'Dopasuj plan ponownie' : 'Ułóż plan'}</Link>
    </div>
  );
}

function Settings() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [name, setName] = useState(me?.displayName ?? '');
  const [rest, setRest] = useState(me?.defaultRestSeconds ?? 90);
  const save = useMutation({
    mutationFn: () => api.updateMe({ displayName: name, defaultRestSeconds: rest }),
    onSuccess: (u) => {
      qc.setQueryData(['me'], u);
      toast('Zapisano ustawienia');
    },
  });
  return (
    <form className="card stack" style={{ gap: 12 }} onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <h2>Ustawienia</h2>
      <div className="field">
        <label htmlFor="s-name">Nazwa wyświetlana</label>
        <input id="s-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
      </div>
      <div className="field">
        <label htmlFor="s-rest">Domyślny czas przerwy</label>
        <select id="s-rest" className="input" value={rest} onChange={(e) => setRest(Number(e.target.value))}>
          {[0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300].map((s) => <option key={s} value={s}>{s ? fmtClock(s) : 'Wyłączony'}</option>)}
        </select>
      </div>
      {save.error && <p className="error">{save.error.message}</p>}
      <button className="btn block" disabled={save.isPending || !name.trim()}>Zapisz ustawienia</button>
    </form>
  );
}
