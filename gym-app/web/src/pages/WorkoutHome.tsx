import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type Routine } from '../lib/api';
import { useActiveWorkout, workoutActions } from '../lib/activeWorkout';
import { useRoutines } from '../lib/hooks';
import { plural } from '../lib/format';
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
      <h1>Trening</h1>
      <div className="stack">
        <h2 className="small muted" style={{ fontWeight: 600 }}>Szybki start</h2>
        <button className="btn primary block" onClick={() => start(workoutActions.startEmpty)}><IconPlus width={18} height={18} /> Rozpocznij pusty trening</button>
      </div>

      <div className="stack">
        <div className="row between">
          <h2>Rutyny</h2>
          <Link to="/routines/new" className="btn ghost"><IconPlus width={18} height={18} /> Nowa rutyna</Link>
        </div>
        <Link to="/plan" className="btn block"><IconSpark width={18} height={18} /> {routines?.some((r) => r.program) ? 'Dopasuj plan ponownie' : 'Ułóż plan dopasowany do mnie'}</Link>
        {isLoading && <p className="muted">Ładowanie…</p>}
        {error && <p className="error">{error.message}</p>}
        {routines?.length === 0 && (
          <div className="card empty">
            <p style={{ marginTop: 0 }}>Nie masz jeszcze rutyn. Rutyna to gotowy plan treningu (np. „Push”, „Nogi”), który uruchamiasz jednym kliknięciem.</p>
            <Link to="/routines/new" className="btn primary">Utwórz pierwszą rutynę</Link>
          </div>
        )}
        {routines?.map((r) => <RoutineCard key={r.id} routine={r} onStart={() => start(() => workoutActions.startFromRoutine(r))} />)}
      </div>

      {confirmReplace && (
        <Confirm
          title="Trening w toku"
          message={`Masz rozpoczęty trening „${active?.name}”. Rozpoczęcie nowego odrzuci obecny.`}
          confirmLabel="Odrzuć i zacznij nowy"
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
    mutationFn: () => api.createRoutine({ name: `${routine.name} (kopia)`, notes: routine.notes, exercises: routine.exercises }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['routines'] }),
  });
  const summary = routine.exercises.map((e) => e.name).join(', ');
  return (
    <div className="card stack">
      <div className="row between">
        <Link to={`/routines/${routine.id}`} className="grow" style={{ minWidth: 0 }}>
          <h3 className="ellipsis">{routine.name}</h3>
          {routine.program && <span className="tiny muted ellipsis" style={{ display: 'block' }}>Plan: {routine.program}</span>}
        </Link>
        <button className="icon-btn" onClick={() => setMenu(true)} aria-label="Opcje rutyny"><IconDots /></button>
      </div>
      {routine.exercises.length > 0 && (
        <div className="thumbs" aria-hidden>
          {routine.exercises.slice(0, 6).map((e, i) => <ExerciseThumb key={i} ex={e} size={36} />)}
        </div>
      )}
      <p className="small muted" style={{ margin: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        {summary || 'Brak ćwiczeń'}
      </p>
      <button className="btn primary block" onClick={onStart} disabled={routine.exercises.length === 0}>
        Rozpocznij rutynę · {routine.exercises.length} {plural(routine.exercises.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')}
      </button>
      {menu && (
        <ActionSheet
          title={routine.name}
          onClose={() => setMenu(false)}
          actions={[
            { label: 'Edytuj rutynę', icon: <IconEdit />, onClick: () => navigate(`/routines/${routine.id}`) },
            { label: 'Duplikuj', icon: <IconCopy />, onClick: () => duplicate.mutate() },
            { label: 'Usuń rutynę', icon: <IconTrash />, danger: true, onClick: () => setDeleting(true) },
          ]}
        />
      )}
      {deleting && <Confirm title="Usunąć rutynę?" message="Zapisane treningi z tej rutyny zostaną zachowane." confirmLabel="Usuń" danger onConfirm={() => del.mutate()} onClose={() => setDeleting(false)} />}
    </div>
  );
}
