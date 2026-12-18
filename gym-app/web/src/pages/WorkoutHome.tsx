import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type Routine } from '../lib/api';
import { useActiveWorkout, workoutActions } from '../lib/activeWorkout';
import { useRoutines } from '../lib/hooks';
import { plural } from '../lib/format';
import { t } from '../lib/i18n';
import { ActionSheet, Confirm } from '../components/Sheet';
import { IconCopy, IconDots, IconEdit, IconPlus, IconSpark, IconTrash } from '../components/Icons';
import { ExerciseThumb } from '../components/ExerciseThumb';

function askNotifications() {
  if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
}

export function WorkoutHome() {
  const navigate = useNavigate();
  const active = useActiveWorkout();
  const { data: routines, isLoading, error } = useRoutines();
  const [confirmReplace, setConfirmReplace] = useState<null | (() => void)>(null);

  const start = (fn: () => void) => {
    const go = () => {
      askNotifications();
      fn();
      navigate('/workout');
    };
    if (active) setConfirmReplace(() => go);
    else go();
  };

  return (
    <div className="page">
      <h1>{t('Trening')}</h1>
      <div className="stack">
        <h2 className="small muted" style={{ fontWeight: 600 }}>{t('Szybki start')}</h2>
        <button className="btn primary block" onClick={() => start(workoutActions.startEmpty)}><IconPlus width={18} height={18} /> {t('Rozpocznij pusty trening')}</button>
      </div>

      <div className="stack">
        <div className="row between">
          <h2>{t('Rutyny')}</h2>
          <Link to="/routines/new" className="btn ghost"><IconPlus width={18} height={18} /> {t('Nowa rutyna')}</Link>
        </div>
        <Link to="/plan" className="btn block"><IconSpark width={18} height={18} /> {routines?.some((r) => r.program) ? t('Dopasuj plan ponownie') : t('Ułóż plan dopasowany do mnie')}</Link>
        {isLoading && <p className="muted">{t('Ładowanie…')}</p>}
        {error && <p className="error">{error.message}</p>}
        {routines?.length === 0 && (
          <div className="card empty">
            <p style={{ marginTop: 0 }}>{t('Nie masz jeszcze rutyn. Rutyna to gotowy plan treningu (np. „Push”, „Nogi”), który uruchamiasz jednym kliknięciem.')}</p>
            <Link to="/routines/new" className="btn primary">{t('Utwórz pierwszą rutynę')}</Link>
          </div>
        )}
        {routines?.map((r) => <RoutineCard key={r.id} routine={r} onStart={() => start(() => workoutActions.startFromRoutine(r))} />)}
      </div>

      {confirmReplace && (
        <Confirm
          title={t('Trening w toku')}
          message={t('Masz rozpoczęty trening „{nazwa}”. Rozpoczęcie nowego odrzuci obecny.', { nazwa: active?.name ?? '' })}
          confirmLabel={t('Odrzuć i zacznij nowy')}
          danger
          onConfirm={confirmReplace}
          onClose={() => setConfirmReplace(null)}
        />
      )}
    </div>
  );
}

function RoutineCard({ routine, onStart }: { routine: Routine; onStart: () => void }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [menu, setMenu] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const del = useMutation({ mutationFn: () => api.deleteRoutine(routine.id), onSuccess: () => qc.invalidateQueries({ queryKey: ['routines'] }) });
  const duplicate = useMutation({
    mutationFn: () => api.createRoutine({ name: t('{nazwa} (kopia)', { nazwa: routine.name }), notes: routine.notes, exercises: routine.exercises }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['routines'] }),
  });
  const summary = routine.exercises.map((e) => e.name).join(', ');
  return (
    <div className="card stack">
      <div className="row between">
        <Link to={`/routines/${routine.id}`} className="grow" style={{ minWidth: 0 }}>
          <h3 className="ellipsis">{routine.name}</h3>
          {routine.program && <span className="tiny muted ellipsis" style={{ display: 'block' }}>{t('Plan: {nazwa}', { nazwa: routine.program })}</span>}
        </Link>
        <button className="icon-btn" onClick={() => setMenu(true)} aria-label={t('Opcje rutyny')}><IconDots /></button>
      </div>
      {routine.exercises.length > 0 && (
        <div className="thumbs" aria-hidden>
          {routine.exercises.slice(0, 6).map((e, i) => <ExerciseThumb key={i} ex={e} size={36} />)}
        </div>
      )}
      <p className="small muted" style={{ margin: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        {summary || t('Brak ćwiczeń')}
      </p>
      <button className="btn primary block" onClick={onStart} disabled={routine.exercises.length === 0}>
        {t('Rozpocznij rutynę')} · {routine.exercises.length} {plural(routine.exercises.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')}
      </button>
      {menu && (
        <ActionSheet
          title={routine.name}
          onClose={() => setMenu(false)}
          actions={[
            { label: t('Edytuj rutynę'), icon: <IconEdit />, onClick: () => navigate(`/routines/${routine.id}`) },
            { label: t('Duplikuj'), icon: <IconCopy />, onClick: () => duplicate.mutate() },
            { label: t('Usuń rutynę'), icon: <IconTrash />, danger: true, onClick: () => setDeleting(true) },
          ]}
        />
      )}
      {deleting && <Confirm title={t('Usunąć rutynę?')} message={t('Zapisane treningi z tej rutyny zostaną zachowane.')} confirmLabel={t('Usuń')} danger onConfirm={() => del.mutate()} onClose={() => setDeleting(false)} />}
    </div>
  );
}
