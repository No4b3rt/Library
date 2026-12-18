import { NavLink, Navigate, Route, Routes, useLocation, Link } from 'react-router';
import { ApiError } from './lib/api';
import { useActiveWorkout, workoutActions } from './lib/activeWorkout';
import { useMe, useNow, useToast } from './lib/hooks';
import { useLinkStartowy } from './lib/linki';
import { fmtClock } from './lib/format';
import { t } from './lib/i18n';
import { RestTimerWatcher } from './components/RestTimer';
import { IconClose, IconDumbbell, IconHistory, IconList, IconUser } from './components/Icons';
import { Confirm } from './components/Sheet';
import { Login } from './pages/Login';
import { WorkoutHome } from './pages/WorkoutHome';
import { ActiveWorkout } from './pages/ActiveWorkout';
import { RoutineEditor } from './pages/RoutineEditor';
import { History } from './pages/History';
import { WorkoutDetail } from './pages/WorkoutDetail';
import { Exercises } from './pages/Exercises';
import { ExerciseDetail } from './pages/ExerciseDetail';
import { Profile } from './pages/Profile';
import { Onboarding } from './pages/Onboarding';
import { lazy, Suspense, useEffect, useState } from 'react';

const FigureGallery = import.meta.env.DEV ? lazy(() => import('./dev/FigureGallery')) : null;

function BottomNav() {
  const tabs = [
    { to: '/', label: t('Trening'), icon: <IconDumbbell />, end: true },
    { to: '/history', label: t('Historia'), icon: <IconHistory /> },
    { to: '/exercises', label: t('Ćwiczenia'), icon: <IconList /> },
    { to: '/profile', label: t('Profil'), icon: <IconUser /> },
  ];
  return (
    <nav className="bottom-nav">
      <div className="inner">
        {tabs.map((x) => (
          <NavLink key={x.to} to={x.to} end={x.end} className={({ isActive }) => (isActive ? 'active' : '')}>
            {x.icon}
            {x.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

function ResumeBanner() {
  const w = useActiveWorkout();
  const now = useNow(1000);
  const [odrzucanie, setOdrzucanie] = useState(false);
  if (!w) return null;
  const edycja = !!w.editingWorkoutId;
  return (
    <>
    <div className="resume">
      <div className="inner">
        <Link to="/workout">
          <span className="ellipsis">{edycja ? t('Edycja: ') : ''}{w.name}</span>
          <span>{edycja ? t('Wróć') : fmtClock((now - new Date(w.startedAt).getTime()) / 1000)} ›</span>
        </Link>
        <button className="resume-odrzuc" aria-label={edycja ? t('Anuluj edycję') : t('Odrzuć trening')} title={edycja ? t('Anuluj edycję') : t('Odrzuć trening')} onClick={() => setOdrzucanie(true)}>
          <IconClose width={20} height={20} />
        </button>
      </div>
    </div>
      {odrzucanie && (
        <Confirm
          title={edycja ? t('Anulować edycję?') : t('Odrzucić trening?')}
          message={edycja ? t('Zmiany nie zostaną zapisane.') : t('Wszystkie wpisane serie zostaną usunięte.')}
          confirmLabel={edycja ? t('Anuluj edycję') : t('Odrzuć trening')}
          danger
          onConfirm={() => { setOdrzucanie(false); workoutActions.discard(); }}
          onClose={() => setOdrzucanie(false)}
        />
      )}
    </>
  );
}

function Toast() {
  const msg = useToast();
  return msg ? <div className="toast" role="status">{msg}</div> : null;
}

export function App() {
  const me = useMe();
  const link = useLinkStartowy();
  const location = useLocation();
  // a new screen starts at the top (the router keeps the previous scroll position otherwise)
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);
  if (FigureGallery && location.pathname === '/dev/figures') return <Suspense><FigureGallery /></Suspense>;

  // an invite / password-reset link from the admin opens its form even when someone is signed in here
  if (link) return <><Login key={`${link.typ}:${link.token}`} link={link} /><Toast /></>;

  if (me.isLoading) return <div className="auth center muted">{t('Ładowanie…')}</div>;
  if (me.error) {
    if (me.error instanceof ApiError && me.error.status === 401) return <><Login /><Toast /></>;
    return (
      <div className="auth center">
        <p className="error">{me.error.message}</p>
        <button className="btn" onClick={() => me.refetch()}>{t('Spróbuj ponownie')}</button>
      </div>
    );
  }

  // first login: the questionnaire picks a plan (it can be skipped; profile is then marked as such)
  if (!me.data!.profile || location.pathname === '/plan') {
    if (location.pathname !== '/plan') return <Navigate to="/plan" replace />;
    return <><Onboarding /><Toast /></>;
  }

  const inWorkout = location.pathname === '/workout';
  return (
    <div className="app" style={inWorkout ? { paddingBottom: 0 } : undefined}>
      <Routes>
        <Route path="/" element={<WorkoutHome />} />
        <Route path="/workout" element={<ActiveWorkout />} />
        <Route path="/routines/:id" element={<RoutineEditor />} />
        <Route path="/history" element={<History />} />
        <Route path="/workouts/:id" element={<WorkoutDetail />} />
        <Route path="/exercises" element={<Exercises />} />
        <Route path="/exercises/:id" element={<ExerciseDetail />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {!inWorkout && <div style={{ height: 64 }} />}
      {!inWorkout && <ResumeBanner />}
      {!inWorkout && <BottomNav />}
      <RestTimerWatcher />
      <Toast />
    </div>
  );
}
