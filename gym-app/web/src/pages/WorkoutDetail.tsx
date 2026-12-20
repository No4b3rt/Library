import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Workout } from '../lib/api';
import { useActiveWorkout, workoutActions } from '../lib/activeWorkout';
import { fmtDate, fmtKg, fmtSet, fmtTime } from '../lib/format';
import { recordLabels, shortRecord } from '../lib/labels';
import { toast } from '../lib/hooks';
import { t } from '../lib/i18n';
import { supersetColor, supersetInfo } from '../lib/superset';
import type { CSSProperties } from 'react';
import { setLabels } from '../components/SetsTable';
import { WorkoutStats } from '../components/WorkoutCard';
import { Udostepnij } from '../components/Udostepnij';
import { TreningIntegracje } from '../components/Integracje';
import { ActionSheet, Confirm } from '../components/Sheet';
import { IconBack, IconCopy, IconDots, IconEdit, IconList, IconShare, IconTrash, IconTrophy } from '../components/Icons';

const toTemplate = (w: Workout) =>
  w.exercises.map((e) => ({
    exerciseId: e.exerciseId, slug: e.slug, name: e.name, muscleGroup: e.muscleGroup, secondaryMuscles: e.secondaryMuscles, equipment: e.equipment, type: e.type,
    restSeconds: null, notes: e.notes, supersetGroup: e.supersetGroup,
    sets: e.sets.map(({ type, weightKg, reps, durationS, distanceM }) => ({ type, weightKg, reps, durationS, distanceM })),
  }));

export function WorkoutDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const active = useActiveWorkout();
  const [menu, setMenu] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [grafika, setGrafika] = useState(false);
  const { data: w, isLoading, error } = useQuery({ queryKey: ['workout', id], queryFn: () => api.workout(id!) });

  const del = useMutation({
    mutationFn: () => api.deleteWorkout(id!),
    onSuccess: () => {
      ['workouts', 'stats', 'exercises', 'previous', 'records', 'exercise'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
      navigate('/history', { replace: true });
    },
  });
  const saveAsRoutine = useMutation({
    mutationFn: () => api.createRoutine({ name: w!.name, notes: '', exercises: toTemplate(w!) }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['routines'] });
      toast(t('Zapisano jako rutynę'));
      navigate(`/routines/${r.id}`);
    },
  });

  if (isLoading) return <div className="page muted">{t('Ładowanie…')}</div>;
  if (error || !w) return <div className="page error">{error?.message ?? t('Nie znaleziono')}</div>;

  const needsFree = (fn: () => void) => () => (active ? toast(t('Najpierw zakończ lub odrzuć trwający trening')) : fn());
  const prs = w.exercises.flatMap((e) => e.sets.flatMap((s) => s.records.map((r) => ({ exercise: e.name, kind: r, text: fmtSet(e.type, s) }))));
  const done = params.get('done') === '1';

  return (
    <div className="page">
      <div className="page-header">
        <div className="title">
          <button className="icon-btn" onClick={() => (done ? navigate('/history') : navigate(-1))} aria-label={t('Wróć')}><IconBack /></button>
          <h2 className="ellipsis">{w.name}</h2>
        </div>
        <button className="icon-btn" onClick={() => setMenu(true)} aria-label={t('Opcje')}><IconDots /></button>
      </div>

      {done && (
        <div className="card center" style={{ borderColor: 'var(--accent)' }}>
          <div style={{ fontSize: '2rem' }}>💪</div>
          <h2>{t('Świetna robota!')}</h2>
          <p className="muted small" style={{ marginBottom: 0 }}>{t('Trening zapisany.')}{prs.length ? ' ' + t('Nowe rekordy: {n}.', { n: prs.length }) : ''}</p>
        </div>
      )}

      <div className="small muted" style={{ textTransform: 'capitalize' }}>{fmtDate(w.startedAt)}, {fmtTime(w.startedAt)}–{fmtTime(w.endedAt)}</div>
      <WorkoutStats w={w} />
      {w.bodyweightKg && w.exercises.some((e) => e.type === 'weighted_bodyweight') && <p className="tiny muted" style={{ margin: 0 }}>{t('Objętość razem z wagą ciała ({kg}).', { kg: fmtKg(w.bodyweightKg) })}</p>}
      <button className="btn block" onClick={() => setGrafika(true)}><IconShare width={18} height={18} /> {t('Udostępnij grafikę')}</button>
      {w.notes && <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{w.notes}</p>}
      <TreningIntegracje id={w.id} />

      {prs.length > 0 && (
        <div className="card stack">
          <h3 className="row"><IconTrophy width={18} height={18} style={{ color: 'var(--pr)' }} /> {t('Rekordy')}</h3>
          {prs.map((p, i) => (
            <div key={i} className="row between small" style={{ alignItems: 'flex-start' }}><span className="grow">{p.exercise} <span className="muted">· {recordLabels[p.kind]}</span></span><b style={{ whiteSpace: 'nowrap' }}>{p.text}</b></div>
          ))}
        </div>
      )}

      {w.exercises.map((e, i) => {
        const labels = setLabels(e.sets.map((s) => s.type));
        const ss = supersetInfo(w.exercises, i);
        return (
          <div key={i} className={`card stack${ss ? ' superset' : ''}`} style={{ gap: 6, ...(ss ? { '--ss': supersetColor(ss.group) } : {}) } as CSSProperties}>
            {ss && <div className="superset-tag" style={{ marginBottom: 0 }}>{t('Superseria {n}', { n: ss.group })}</div>}
            <Link to={`/exercises/${e.exerciseId}`} className="ex-name" style={{ color: 'var(--accent-text)', fontWeight: 650 }}>{e.name}</Link>
            {e.notes && <p className="small muted" style={{ margin: 0 }}>{e.notes}</p>}
            {e.sets.map((s, j) => (
              <div key={s.id} className="row between small" style={{ alignItems: 'flex-start', gap: 8 }}>
                <span className="row" style={{ gap: 12, flex: 'none' }}>
                  <span className={`set-type ${s.type}`} style={{ width: 26, height: 26, display: 'inline-grid', placeItems: 'center', fontSize: '.8rem' }}>{labels[j]}</span>
                  <span style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{fmtSet(e.type, s)}</span>
                </span>
                <span className="row" style={{ gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end', minWidth: 0 }}>{s.records.map((r) => <span key={r} className="badge pr" title={recordLabels[r]}><IconTrophy width={12} height={12} />{shortRecord[r]}</span>)}</span>
              </div>
            ))}
          </div>
        );
      })}

      {menu && (
        <ActionSheet title={w.name} onClose={() => setMenu(false)} actions={[
          { label: t('Powtórz ten trening'), icon: <IconCopy />, onClick: needsFree(() => { workoutActions.startFromTemplate(w.name, w.routineId, toTemplate(w)); navigate('/workout'); }) },
          { label: t('Edytuj trening'), icon: <IconEdit />, onClick: needsFree(() => { workoutActions.startEdit(w); navigate('/workout'); }) },
          { label: t('Zapisz jako rutynę'), icon: <IconList />, onClick: () => saveAsRoutine.mutate() },
          { label: t('Usuń trening'), icon: <IconTrash />, danger: true, onClick: () => setDeleting(true) },
        ]} />
      )}
      {grafika && <Udostepnij w={w} onClose={() => setGrafika(false)} />}
      {deleting && <Confirm title={t('Usunąć trening?')} message={t('Tej operacji nie można cofnąć.')} confirmLabel={t('Usuń')} danger onConfirm={() => del.mutate()} onClose={() => setDeleting(false)} />}
    </div>
  );
}

