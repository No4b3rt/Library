import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type Exercise, type ExerciseDetail, type ExerciseType } from '../lib/api';
import { equipmentLabels, exerciseTypeLabels, muscleLabels } from '../lib/labels';
import { Sheet } from './Sheet';
import { t } from '../lib/i18n';

export function ExerciseForm({ initial, onClose, onSaved }: { initial?: ExerciseDetail; onClose: () => void; onSaved?: (e: Exercise) => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(initial?.name ?? '');
  const [muscleGroup, setMuscle] = useState(initial?.muscleGroup ?? 'chest');
  const [equipment, setEquipment] = useState(initial?.equipment ?? 'barbell');
  const [type, setType] = useState<ExerciseType>(initial?.type ?? 'weight_reps');
  const [secondary, setSecondary] = useState<string[]>(initial?.secondaryMuscles ?? []);
  const [description, setDescription] = useState(initial?.description ?? '');
  const save = useMutation({
    mutationFn: () => {
      const body = { name, muscleGroup, equipment, type, secondaryMuscles: secondary.filter((m) => m !== muscleGroup), description };
      return initial ? api.updateExercise(initial.id, body) : api.createExercise(body);
    },
    onSuccess: (e) => {
      qc.invalidateQueries({ queryKey: ['exercises'] });
      onSaved?.(e);
      onClose();
    },
  });
  return (
    <Sheet title={initial ? t('Edytuj ćwiczenie') : t('Nowe ćwiczenie')} onClose={onClose}>
      <form className="stack" style={{ gap: 14 }} onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <div className="field">
          <label htmlFor="ex-name">{t('Nazwa')}</label>
          <input id="ex-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} autoFocus />
        </div>
        <div className="field">
          <label htmlFor="ex-muscle">{t('Główna partia')}</label>
          <select id="ex-muscle" className="input" value={muscleGroup} onChange={(e) => setMuscle(e.target.value)}>
            {Object.entries(muscleLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="field">
          <span className="label">{t('Partie pomocnicze')}</span>
          <div className="chip-wrap">
            {Object.entries(muscleLabels).filter(([k]) => k !== muscleGroup && k !== 'full_body' && k !== 'cardio').map(([k, v]) => {
              const on = secondary.includes(k);
              return (
                <button type="button" key={k} className={`chip${on ? ' active' : ''}`} aria-pressed={on}
                  onClick={() => setSecondary((s) => (on ? s.filter((x) => x !== k) : [...s, k]))}>{v}</button>
              );
            })}
          </div>
        </div>
        <div className="field">
          <label htmlFor="ex-eq">{t('Sprzęt')}</label>
          <select id="ex-eq" className="input" value={equipment} onChange={(e) => setEquipment(e.target.value)}>
            {Object.entries(equipmentLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="ex-type">{t('Rodzaj zapisu')}</label>
          <select id="ex-type" className="input" value={type} onChange={(e) => setType(e.target.value as ExerciseType)}>
            {Object.entries(exerciseTypeLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="ex-desc">{t('Opis / jak wykonać (opcjonalnie)')}</label>
          <textarea id="ex-desc" className="input" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={4000}
            placeholder={t('Np. ustawienie, zakres ruchu, na co uważać')} />
        </div>
        {save.error && <p className="error">{save.error.message}</p>}
        <button className="btn primary block" disabled={save.isPending || !name.trim()}>{t('Zapisz')}</button>
      </form>
    </Sheet>
  );
}
