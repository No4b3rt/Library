import { useState } from 'react';
import { Link } from 'react-router';
import { ExerciseFilters, ExerciseRow, useFilteredExercises } from '../components/ExercisePicker';
import { ExerciseForm } from '../components/ExerciseForm';
import { IconPlus } from '../components/Icons';
import { t } from '../lib/i18n';

export function Exercises() {
  const [query, setQuery] = useState('');
  const [muscleFilter, setMuscle] = useState<string | null>(null);
  const [equipmentFilter, setEquipment] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const { list, isLoading, error } = useFilteredExercises(query, muscleFilter, equipmentFilter);
  return (
    <div className="page">
      <div className="page-header">
        <h1>{t('Ćwiczenia')}</h1>
        <button className="btn ghost" onClick={() => setCreating(true)}><IconPlus width={18} height={18} /> {t('Własne')}</button>
      </div>
      <div className="stack"><ExerciseFilters {...{ query, setQuery, muscleFilter, setMuscle, equipmentFilter, setEquipment }} /></div>
      {isLoading && <p className="muted">{t('Ładowanie…')}</p>}
      {error && <p className="error">{error.message}</p>}
      <div className="card tight">
        {list.map((e) => (
          <Link key={e.id} to={`/exercises/${e.id}`} className="list-item">
            <ExerciseRow e={e} right={e.timesPerformed ? <span className="tiny muted">{e.timesPerformed}×</span> : null} />
          </Link>
        ))}
        {!isLoading && list.length === 0 && <div className="empty">{t('Nic nie znaleziono')}</div>}
      </div>
      {creating && <ExerciseForm onClose={() => setCreating(false)} />}
    </div>
  );
}
