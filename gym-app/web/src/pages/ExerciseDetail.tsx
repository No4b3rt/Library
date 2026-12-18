import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type ExerciseHistory, type ExerciseSession } from '../lib/api';
import { fmtClock, fmtDate, fmtDistance, fmtKg, fmtSet, fmtShortDate, fmtVolume, fmtNum } from '../lib/format';
import { equipment, exerciseTypeLabels, muscle, recordLabels } from '../lib/labels';
import { LineChart } from '../components/Charts';
import { setLabels } from '../components/SetsTable';
import { ExerciseForm } from '../components/ExerciseForm';
import { ActionSheet, Confirm } from '../components/Sheet';
import { ExerciseHero, MusclesSummary } from '../components/ExercisePreview';
import { HowTo } from '../components/HowTo';
import { t } from '../lib/i18n';
import { IconBack, IconDots, IconEdit, IconTrash, IconTrophy } from '../components/Icons';

type Metric = { key: keyof ExerciseSession; label: string; format: (v: number) => string };

function metricsFor(type: ExerciseHistory['exercise']['type']): Metric[] {
  switch (type) {
    case 'weight_reps':
    case 'weighted_bodyweight':
      return [
        { key: 'e1rm', label: t('Szac. 1RM'), format: (v) => fmtKg(Math.round(v * 10) / 10) },
        { key: 'maxWeight', label: t('Najcięższy ciężar'), format: fmtKg },
        { key: 'volume', label: t('Objętość'), format: fmtVolume },
        { key: 'totalReps', label: t('Powtórzenia'), format: (v) => fmtNum(v) },
      ];
    case 'reps_only':
      return [{ key: 'totalReps', label: t('Powtórzenia'), format: (v) => fmtNum(v) }];
    case 'duration':
      return [{ key: 'bestDuration', label: t('Najdłuższy czas'), format: fmtClock }];
    case 'distance_duration':
      return [
        { key: 'totalDistance', label: t('Dystans'), format: fmtDistance },
        { key: 'bestDuration', label: t('Czas'), format: fmtClock },
      ];
  }
}

const RANGES = [
  { label: t('3 mies.'), days: 92 },
  { label: t('Rok'), days: 366 },
  { label: t('Wszystko'), days: Infinity },
];

export function ExerciseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ['exercise', id], queryFn: () => api.exercise(id!) });
  const [tab, setTab] = useState<'summary' | 'history' | 'howto' | 'records'>('summary');
  const [metricIdx, setMetricIdx] = useState(0);
  const [range, setRange] = useState(2);
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const del = useMutation({
    mutationFn: () => api.deleteExercise(id!),
    onSuccess: () => {
      qc.invalidateQueries();
      navigate('/exercises', { replace: true });
    },
  });

  const metrics = data ? metricsFor(data.exercise.type) : [];
  const metric = metrics[Math.min(metricIdx, metrics.length - 1)];
  const points = useMemo(() => {
    if (!data || !metric) return [];
    const since = Date.now() - RANGES[range].days * 86400000;
    return [...data.sessions]
      .reverse()
      .filter((s) => new Date(s.startedAt).getTime() >= since && (s[metric.key] as number) > 0)
      .map((s) => ({ label: fmtShortDate(s.startedAt), value: s[metric.key] as number }));
  }, [data, metric, range]);

  if (isLoading) return <div className="page muted">{t('Ładowanie…')}</div>;
  if (error || !data) return <div className="page error">{error?.message ?? t('Nie znaleziono')}</div>;
  const { exercise: ex, records, sessions } = data;
  const recordEntries = Object.entries(records) as [keyof typeof recordLabels, NonNullable<(typeof records)[keyof typeof records]>][];

  return (
    <div className="page">
      <div className="page-header">
        <div className="title">
          <button className="icon-btn" onClick={() => navigate(-1)} aria-label={t('Wróć')}><IconBack /></button>
          <div style={{ minWidth: 0 }}>
            <h2 className="ellipsis">{ex.name}</h2>
            <div className="small muted">{muscle(ex.muscleGroup)} · {equipment(ex.equipment)}</div>
          </div>
        </div>
        {ex.custom && <button className="icon-btn" onClick={() => setMenu(true)} aria-label={t('Opcje')}><IconDots /></button>}
      </div>

      <div className="tabs" role="tablist">
        {([['summary', t('Podsumowanie')], ['history', t('Historia')], ['howto', t('Jak wykonać')], ['records', t('Rekordy')]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === 'summary' && (
        <div className="card stack" style={{ gap: 14 }}>
          <ExerciseHero e={ex} />
          <MusclesSummary primary={ex.muscleGroup} secondary={ex.secondaryMuscles} equipmentKey={ex.equipment} />
          {(ex.content || ex.description) && (
            <button className="btn" onClick={() => setTab('howto')}>{t('Jak wykonać — kroki i najczęstsze błędy')}</button>
          )}
        </div>
      )}

      {tab === 'howto' && (
        <div className="card"><HowTo content={ex.content} description={ex.description} /></div>
      )}

      {sessions.length === 0 && tab !== 'howto' && <div className="card empty">{t('Nie wykonano jeszcze tego ćwiczenia. Zapisz je w treningu, aby zobaczyć postępy.')}</div>}

      {tab === 'summary' && sessions.length > 0 && (
        <div className="card stack">
          <div className="chips">
            {metrics.map((m, i) => <button key={m.key} className={`chip${i === metricIdx ? ' active' : ''}`} onClick={() => setMetricIdx(i)}>{m.label}</button>)}
          </div>
          <div className="row between">
            <h3>{metric.label}</h3>
            <span className="small muted">{points.length ? metric.format(points.at(-1)!.value) : ''}</span>
          </div>
          <LineChart points={points} format={metric.format} table={{ label: metric.label }} />
          <div className="chips">
            {RANGES.map((r, i) => <button key={r.label} className={`chip${i === range ? ' active' : ''}`} onClick={() => setRange(i)}>{r.label}</button>)}
          </div>
          <p className="tiny muted" style={{ margin: 0 }}>{t('Rodzaj zapisu: {typ}. Szacowany 1RM wg wzoru Epleya, liczony z serii roboczych.', { typ: exerciseTypeLabels[ex.type] })}</p>
        </div>
      )}

      {tab === 'records' && recordEntries.length > 0 && (
        <div className="card tight">
          {recordEntries.map(([kind, r]) => (
            <Link key={kind} to={`/workouts/${r.workoutId}`} className="list-item">
              <IconTrophy width={20} height={20} style={{ color: 'var(--pr)', flex: 'none' }} />
              <div className="grow">
                <div style={{ fontWeight: 600 }}>{recordLabels[kind]}</div>
                <div className="small muted">{fmtDate(r.date)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 700 }}>{kind === 'e1rm' ? fmtKg(Math.round(r.value * 10) / 10) : kind === 'set_volume' || kind === 'session_volume' ? fmtVolume(r.value) : kind === 'duration' ? fmtClock(r.value) : kind === 'distance' ? fmtDistance(r.value) : kind === 'weight' ? fmtKg(r.value) : fmtNum(r.value)}</div>
                {r.reps !== null && kind !== 'session_volume' && <div className="tiny muted">{fmtSet(ex.type, r)}</div>}
              </div>
            </Link>
          ))}
        </div>
      )}

      {tab === 'history' && sessions.map((s) => {
        const labels = setLabels(s.sets.map((x) => x.type));
        return (
          <Link key={s.workoutId} to={`/workouts/${s.workoutId}`} className="card stack" style={{ gap: 6 }}>
            <div>
              <h3>{s.workoutName}</h3>
              <div className="small muted" style={{ textTransform: 'capitalize' }}>{fmtDate(s.startedAt)}</div>
            </div>
            {s.sets.map((set, i) => (
              <div key={set.id} className="row between small">
                <span><span className={`set-type ${set.type}`} style={{ background: 'none', width: 'auto', marginRight: 10 }}>{labels[i]}</span>{fmtSet(ex.type, set)}</span>
                {set.records.length > 0 && <span className="badge pr"><IconTrophy width={12} height={12} />PR</span>}
              </div>
            ))}
          </Link>
        );
      })}

      {menu && (
        <ActionSheet title={ex.name} onClose={() => setMenu(false)} actions={[
          { label: t('Edytuj ćwiczenie'), icon: <IconEdit />, onClick: () => setEditing(true) },
          { label: t('Usuń ćwiczenie'), icon: <IconTrash />, danger: true, onClick: () => setDeleting(true) },
        ]} />
      )}
      {editing && <ExerciseForm initial={ex} onClose={() => setEditing(false)} onSaved={() => qc.invalidateQueries({ queryKey: ['exercise', id] })} />}
      {deleting && <Confirm title={t('Usunąć ćwiczenie?')} message={t('Usunięte zostaną też wszystkie zapisane serie tego ćwiczenia w historii i w rutynach.')} confirmLabel={t('Usuń')} danger onConfirm={() => del.mutate()} onClose={() => setDeleting(false)} />}
    </div>
  );
}
