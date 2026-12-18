import { Link } from 'react-router';
import type { Workout } from '../lib/api';
import { fmtDate, fmtDuration, fmtSet, fmtTime, fmtVolume, plural } from '../lib/format';
import { IconTrophy } from './Icons';
import { t } from '../lib/i18n';

export function WorkoutStats({ w }: { w: Workout }) {
  return (
    <div className="stats-row">
      <div className="stat"><div className="label">{t('Czas')}</div><div className="value">{fmtDuration(w.durationS)}</div></div>
      <div className="stat"><div className="label">{t('Objętość')}</div><div className="value">{fmtVolume(w.volumeKg)}</div></div>
      <div className="stat"><div className="label">{t('Rekordy')}</div><div className="value row" style={{ gap: 4 }}>{w.prCount > 0 && <IconTrophy width={16} height={16} style={{ color: 'var(--pr)' }} />}{w.prCount}</div></div>
    </div>
  );
}

/** Best working set of an exercise, for the compact list. */
function bestSet(e: Workout['exercises'][number]) {
  const working = e.sets.filter((s) => s.type !== 'warmup');
  const pool = working.length ? working : e.sets;
  return pool.reduce((best, s) => ((s.weightKg ?? 0) * 1000 + (s.reps ?? 0) + (s.durationS ?? 0) + (s.distanceM ?? 0) > (best.weightKg ?? 0) * 1000 + (best.reps ?? 0) + (best.durationS ?? 0) + (best.distanceM ?? 0) ? s : best), pool[0]);
}

export function WorkoutCard({ w }: { w: Workout }) {
  const shown = w.exercises.slice(0, 4);
  return (
    <Link to={`/workouts/${w.id}`} className="card stack" style={{ display: 'flex' }}>
      <div>
        <h3>{w.name}</h3>
        <div className="small muted" style={{ textTransform: 'capitalize' }}>{fmtDate(w.startedAt)}, {fmtTime(w.startedAt)}</div>
      </div>
      <WorkoutStats w={w} />
      <div className="divider" />
      <div className="stack" style={{ gap: 4 }}>
        {shown.map((e, i) => {
          const b = bestSet(e);
          return (
            <div key={i} className="row between small">
              <span className="ellipsis grow">{e.sets.length} × {e.name}</span>
              {b && <span className="muted" style={{ whiteSpace: 'nowrap' }}>{fmtSet(e.type, b)}</span>}
            </div>
          );
        })}
        {w.exercises.length > shown.length && (
          <div className="small muted">{t('i jeszcze {n} {cwiczen}', { n: w.exercises.length - shown.length, cwiczen: plural(w.exercises.length - shown.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń') })}</div>
        )}
      </div>
    </Link>
  );
}
