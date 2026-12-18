import { useMemo, useState } from 'react';
import type { Exercise } from '../lib/api';
import { useExercises } from '../lib/hooks';
import { equipment, equipmentLabels, muscle, muscleLabels } from '../lib/labels';
import { Sheet } from './Sheet';
import { plural } from '../lib/format';
import { t } from '../lib/i18n';
import { ExerciseForm } from './ExerciseForm';
import { IconInfo, IconPlus } from './Icons';
import { ExerciseThumb } from './ExerciseThumb';
import { ExercisePreview } from './ExercisePreview';

const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');

export function useFilteredExercises(query: string, muscleFilter: string | null, equipmentFilter: string | null) {
  const { data = [], ...rest } = useExercises();
  const list = useMemo(() => {
    const q = normalize(query.trim());
    return data
      .filter((e) => (!muscleFilter || e.muscleGroup === muscleFilter || e.secondaryMuscles.includes(muscleFilter)) && (!equipmentFilter || e.equipment === equipmentFilter))
      .filter((e) => !q || q.split(/\s+/).every((w) => normalize(`${e.name} ${muscle(e.muscleGroup)} ${equipment(e.equipment)}`).includes(w)));
  }, [data, query, muscleFilter, equipmentFilter]);
  return { list, all: data, ...rest };
}

export function ExerciseFilters({ query, setQuery, muscleFilter, setMuscle, equipmentFilter, setEquipment }: {
  query: string; setQuery: (s: string) => void; muscleFilter: string | null; setMuscle: (s: string | null) => void; equipmentFilter: string | null; setEquipment: (s: string | null) => void;
}) {
  return (
    <>
      <input className="input" placeholder={t('Szukaj ćwiczenia…')} value={query} onChange={(e) => setQuery(e.target.value)} type="search" />
      <div className="chips">
        <button className={`chip${!muscleFilter ? ' active' : ''}`} onClick={() => setMuscle(null)}>{t('Wszystkie partie')}</button>
        {Object.entries(muscleLabels).filter(([k]) => k !== 'other').map(([k, v]) => (
          <button key={k} className={`chip${muscleFilter === k ? ' active' : ''}`} onClick={() => setMuscle(muscleFilter === k ? null : k)}>{v}</button>
        ))}
      </div>
      <div className="chips">
        <button className={`chip${!equipmentFilter ? ' active' : ''}`} onClick={() => setEquipment(null)}>{t('Każdy sprzęt')}</button>
        {Object.entries(equipmentLabels).map(([k, v]) => (
          <button key={k} className={`chip${equipmentFilter === k ? ' active' : ''}`} onClick={() => setEquipment(equipmentFilter === k ? null : k)}>{v}</button>
        ))}
      </div>
    </>
  );
}

export function ExerciseRow({ e, right }: { e: Exercise; right?: React.ReactNode }) {
  return (
    <>
      <ExerciseThumb ex={e} />
      <div className="grow">
        <div className="ellipsis" style={{ fontWeight: 600 }}>{e.name}</div>
        <div className="small muted ellipsis">{muscle(e.muscleGroup)} · {equipment(e.equipment)}{e.custom ? ` · ${t('własne')}` : ''}</div>
      </div>
      {right}
    </>
  );
}

export function ExercisePicker({ title = t('Dodaj ćwiczenia'), single, onClose, onPick }: { title?: string; single?: boolean; onClose: () => void; onPick: (list: Exercise[]) => void }) {
  const [query, setQuery] = useState('');
  const [muscleFilter, setMuscle] = useState<string | null>(null);
  const [equipmentFilter, setEquipment] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [preview, setPreview] = useState<Exercise | null>(null);
  const { list, all, isLoading } = useFilteredExercises(query, muscleFilter, equipmentFilter);

  // recently used first when not searching
  const sorted = useMemo(() => {
    if (query || muscleFilter || equipmentFilter) return list;
    const recent = list.filter((e) => e.lastPerformedAt).sort((a, b) => (b.lastPerformedAt ?? '').localeCompare(a.lastPerformedAt ?? '')).slice(0, 8);
    const ids = new Set(recent.map((e) => e.id));
    return [...recent, ...list.filter((e) => !ids.has(e.id))];
  }, [list, query, muscleFilter, equipmentFilter]);

  const toggle = (e: Exercise) => {
    if (single) return onPick([e]);
    setSelected((s) => (s.includes(e.id) ? s.filter((x) => x !== e.id) : [...s, e.id]));
  };
  const confirm = () => onPick(selected.map((id) => all.find((e) => e.id === id)!).filter(Boolean));

  return (
    <Sheet full title={title} onClose={onClose} right={<button className="btn ghost" onClick={() => setCreating(true)}><IconPlus width={18} height={18} />{t('Własne')}</button>}>
      <div className="search">
        <ExerciseFilters {...{ query, setQuery, muscleFilter, setMuscle, equipmentFilter, setEquipment }} />
      </div>
      {isLoading && <p className="muted">{t('Ładowanie…')}</p>}
      {sorted.map((e) => (
        <div key={e.id} className="pick-row">
          <button className={`pick-item${selected.includes(e.id) ? ' selected' : ''}`} onClick={() => toggle(e)} aria-pressed={single ? undefined : selected.includes(e.id)}>
            <ExerciseRow e={e} right={selected.includes(e.id) ? <span className="badge">{selected.indexOf(e.id) + 1}</span> : null} />
          </button>
          <button className="icon-btn info-btn" aria-label={t('Jak wykonać: {nazwa}', { nazwa: e.name })} onClick={() => setPreview(e)}><IconInfo /></button>
        </div>
      ))}
      {!isLoading && sorted.length === 0 && <div className="empty">{t('Brak ćwiczeń. Dodaj własne przyciskiem „Własne”.')}</div>}
      {!single && selected.length > 0 && (
        <div style={{ position: 'sticky', bottom: 0, paddingTop: 12, background: 'var(--surface-1)' }}>
          <button className="btn primary block" onClick={confirm}>{t('Dodaj {n} {cwiczenia}', { n: selected.length, cwiczenia: plural(selected.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń') })}</button>
        </div>
      )}
      {preview && (
        <ExercisePreview e={preview} onClose={() => setPreview(null)}
          addLabel={single ? t('Wybierz') : selected.includes(preview.id) ? t('Wybrane ✓') : t('Zaznacz')}
          onAdd={() => { const p = preview; setPreview(null); if (single || !selected.includes(p.id)) toggle(p); }} />
      )}
      {creating && <ExerciseForm onClose={() => setCreating(false)} onSaved={(e) => (single ? onPick([e]) : setSelected((s) => [...s, e.id]))} />}
    </Sheet>
  );
}
