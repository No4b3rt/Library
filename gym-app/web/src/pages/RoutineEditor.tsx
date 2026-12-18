import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Exercise, type ExerciseType, type RoutineInput, type SetType } from '../lib/api';
import { toSetValues, emptySet, repsToInput, type ActiveSet } from '../lib/activeWorkout';
import { ExerciseThumb } from '../components/ExerciseThumb';
import { clockToInput, fmtClock, numToInput } from '../lib/format';
import { useMe } from '../lib/hooks';
import { t } from '../lib/i18n';
import { linkWithNext, normalizeSupersets, supersetColor, supersetInfo, unlink } from '../lib/superset';
import type { CSSProperties } from 'react';
import { columnsFor, setLabels } from '../components/SetsTable';
import { ExercisePicker } from '../components/ExercisePicker';
import { ActionSheet } from '../components/Sheet';
import { IconArrowDown, IconArrowUp, IconBack, IconClock, IconClose, IconDots, IconLink, IconPlus, IconSwap, IconTrash } from '../components/Icons';

interface DraftExercise {
  key: string;
  exerciseId: string;
  name: string;
  type: ExerciseType;
  look: { slug: string | null; muscleGroup: string; secondaryMuscles: string[]; equipment: string };
  restSeconds: number | null;
  notes: string;
  supersetGroup: number | null;
  sets: ActiveSet[];
}

const REST_OPTIONS = [0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300];
let keySeq = 0;

export function RoutineEditor() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: me } = useMe();
  const existing = useQuery({ queryKey: ['routine', id], queryFn: () => api.routine(id!), enabled: !isNew });
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [exercises, setExercises] = useState<DraftExercise[]>([]);
  const [picker, setPicker] = useState<null | { replaceKey?: string }>(null);
  const [menu, setMenu] = useState<DraftExercise | null>(null);
  const [restMenu, setRestMenu] = useState<DraftExercise | null>(null);
  const [setOptions, setSetOptions] = useState<{ ex: DraftExercise; set: ActiveSet } | null>(null);

  useEffect(() => {
    const r = existing.data;
    if (!r) return;
    setName(r.name);
    setNotes(r.notes);
    setExercises(r.exercises.map((e) => ({
      key: String(++keySeq),
      exerciseId: e.exerciseId,
      name: e.name,
      type: e.type,
      look: { slug: e.slug, muscleGroup: e.muscleGroup, secondaryMuscles: e.secondaryMuscles, equipment: e.equipment },
      restSeconds: e.restSeconds,
      notes: e.notes,
      supersetGroup: e.supersetGroup,
      sets: e.sets.map((s) => ({
        ...emptySet(null, s.type),
        weight: numToInput(s.weightKg),
        reps: repsToInput(s.reps, s.repsMax),
        duration: clockToInput(s.durationS),
        distance: s.distanceM === null ? '' : numToInput(s.distanceM / 1000),
      })),
    })));
  }, [existing.data]);

  const patchEx = (key: string, fn: (e: DraftExercise) => DraftExercise) => setExercises((list) => list.map((e) => (e.key === key ? fn(e) : e)));
  const patchSet = (key: string, setId: string, patch: Partial<ActiveSet>) =>
    patchEx(key, (e) => ({ ...e, sets: e.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)) }));
  const move = (key: string, d: number) => setExercises((list) => {
    const i = list.findIndex((e) => e.key === key);
    const j = i + d;
    if (j < 0 || j >= list.length) return list;
    const copy = [...list];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    return normalizeSupersets(copy);
  });

  const toDraft = (e: Exercise): DraftExercise => ({
    key: String(++keySeq), exerciseId: e.id, name: e.name, type: e.type, restSeconds: null, notes: '', supersetGroup: null,
    look: { slug: e.slug, muscleGroup: e.muscleGroup, secondaryMuscles: e.secondaryMuscles, equipment: e.equipment },
    sets: [emptySet(), emptySet(), emptySet()],
  });

  const save = useMutation({
    mutationFn: () => {
      const body: RoutineInput = {
        name: name.trim(),
        notes,
        exercises: exercises.map((e) => ({ exerciseId: e.exerciseId, restSeconds: e.restSeconds, notes: e.notes, supersetGroup: e.supersetGroup, sets: e.sets.map((s) => toSetValues(e.type, s)) })),
      };
      return isNew ? api.createRoutine(body) : api.updateRoutine(id!, body);
    },
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['routines'] });
      qc.setQueryData(['routine', r.id], r);
      navigate('/', { replace: true });
    },
  });

  if (!isNew && existing.isLoading) return <div className="page muted">{t('Ładowanie…')}</div>;
  if (existing.error) return <div className="page error">{existing.error.message}</div>;
  const defaultRest = me?.defaultRestSeconds ?? 90;

  return (
    <div className="page">
      <div className="page-header">
        <div className="title">
          <button className="icon-btn" onClick={() => navigate(-1)} aria-label={t('Wróć')}><IconBack /></button>
          <h2>{isNew ? t('Nowa rutyna') : t('Edytuj rutynę')}</h2>
        </div>
        <button className="btn primary sm" disabled={!name.trim() || save.isPending} onClick={() => save.mutate()}>{t('Zapisz')}</button>
      </div>
      {save.error && <p className="error">{save.error.message}</p>}
      <input className="input" placeholder={t('Nazwa rutyny, np. Push A')} value={name} onChange={(e) => setName(e.target.value)} autoFocus={isNew} />
      <textarea className="input" placeholder={t('Notatki (opcjonalnie)')} value={notes} onChange={(e) => setNotes(e.target.value)} style={{ minHeight: 50 }} />

      {exercises.map((ex, idx) => {
        const ss = supersetInfo(exercises, idx);
        const cols = columnsFor(ex.type);
        const labels = setLabels(ex.sets.map((s) => s.type));
        return (
          <div key={ex.key} className={`exercise-card${ss ? ' superset' : ''}`} style={ss ? ({ '--ss': supersetColor(ss.group) } as CSSProperties) : undefined}>
            {ss && <div className="superset-tag">{t('Superseria {n}', { n: ss.group })} · {ss.index + 1}/{ss.size}</div>}
            <div className="row between">
              <span className="row grow" style={{ gap: 10, minWidth: 0 }}><ExerciseThumb ex={ex.look} size={40} /><span className="ex-name ellipsis">{ex.name}</span></span>
              <button className="icon-btn" onClick={() => setMenu(ex)} aria-label={t('Opcje')}><IconDots /></button>
            </div>
            <div className="chip-wrap" style={{ margin: '8px 0 4px' }}>
              <button className="chip" onClick={() => setRestMenu(ex)}>
                <IconClock width={14} height={14} /> {t('Przerwa')} {(ex.restSeconds ?? defaultRest) ? fmtClock(ex.restSeconds ?? defaultRest) : t('wył.')}{ex.restSeconds === null ? ' ' + t('(domyślna)') : ''}
              </button>
            </div>
            <table className="sets-table">
              <thead><tr><th style={{ width: 40 }}>{t('Seria')}</th>{cols.map((c) => <th key={c.key}>{c.label}</th>)}<th style={{ width: 40 }} /></tr></thead>
              <tbody>
                {ex.sets.map((s, i) => (
                  <tr key={s.id}>
                    <td><button className={`set-type ${s.type}`} onClick={() => setSetOptions({ ex, set: s })}>{labels[i]}</button></td>
                    {cols.map((c) => (
                      <td key={c.key}>
                        <input className="set-input" inputMode={c.key === 'reps' ? 'text' : c.inputMode} value={s[c.key]} placeholder={c.key === 'reps' ? '8-12' : c.placeholder ?? '—'}
                          aria-label={c.key === 'reps' ? t('Powtórzenia lub zakres, np. 8-12') : c.label}
                          onChange={(e) => patchSet(ex.key, s.id, { [c.key]: e.target.value })} />
                      </td>
                    ))}
                    <td><button className="icon-btn" style={{ width: 32, height: 32 }} aria-label={t('Usuń serię')} onClick={() => patchEx(ex.key, (e) => ({ ...e, sets: e.sets.filter((x) => x.id !== s.id) }))}><IconClose width={16} height={16} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button className="btn block sm" style={{ marginTop: 6 }} onClick={() => patchEx(ex.key, (e) => {
              const last = e.sets.at(-1);
              return { ...e, sets: [...e.sets, last ? { ...last, id: emptySet().id, type: last.type === 'warmup' ? 'normal' : last.type } : emptySet()] };
            })}><IconPlus width={16} height={16} /> {t('Dodaj serię')}</button>
          </div>
        );
      })}
      {exercises.length === 0 && <div className="empty">{t('Dodaj ćwiczenia do rutyny. Ciężar i powtórzenia są opcjonalne — to cel, który zobaczysz podczas treningu. Powtórzenia możesz podać jako zakres, np. 8-12.')}</div>}
      <button className="btn primary block" onClick={() => setPicker({})}><IconPlus width={18} height={18} /> {t('Dodaj ćwiczenie')}</button>

      {picker && (
        <ExercisePicker
          single={Boolean(picker.replaceKey)}
          onClose={() => setPicker(null)}
          onPick={(list) => {
            if (picker.replaceKey) patchEx(picker.replaceKey, (e) => ({ ...e, exerciseId: list[0].id, name: list[0].name, type: list[0].type, look: toDraft(list[0]).look }));
            else setExercises((cur) => [...cur, ...list.map(toDraft)]);
            setPicker(null);
          }}
        />
      )}
      {menu && (
        <ActionSheet title={menu.name} onClose={() => setMenu(null)} actions={[
          { label: t('Zamień ćwiczenie'), icon: <IconSwap />, onClick: () => setPicker({ replaceKey: menu.key }) },
          ...(() => {
            const i = exercises.findIndex((e) => e.key === menu.key);
            const ss = supersetInfo(exercises, i);
            return [
              ...(i < exercises.length - 1 && !(ss && !ss.last) ? [{ label: t('Połącz z następnym w superserię'), icon: <IconLink />, onClick: () => setExercises((l) => linkWithNext(l, i)) }] : []),
              ...(ss ? [{ label: t('Odłącz od superserii'), icon: <IconLink />, onClick: () => setExercises((l) => unlink(l, i)) }] : []),
            ];
          })(),
          { label: t('Przesuń w górę'), icon: <IconArrowUp />, onClick: () => move(menu.key, -1) },
          { label: t('Przesuń w dół'), icon: <IconArrowDown />, onClick: () => move(menu.key, 1) },
          { label: t('Usuń z rutyny'), icon: <IconTrash />, danger: true, onClick: () => setExercises((l) => normalizeSupersets(l.filter((e) => e.key !== menu.key))) },
        ]} />
      )}
      {restMenu && (
        <ActionSheet title={t('Czas przerwy')} onClose={() => setRestMenu(null)} actions={[
          { label: t('Domyślna ({czas})', { czas: fmtClock(defaultRest) }), onClick: () => patchEx(restMenu.key, (e) => ({ ...e, restSeconds: null })) },
          ...REST_OPTIONS.map((sec) => ({ label: sec ? fmtClock(sec) : t('Wyłączona'), onClick: () => patchEx(restMenu.key, (e) => ({ ...e, restSeconds: sec })) })),
        ]} />
      )}
      {setOptions && (
        <ActionSheet title={t('Typ serii')} onClose={() => setSetOptions(null)} actions={([['normal', t('Zwykła')], ['warmup', t('Rozgrzewkowa (W)')], ['drop', t('Drop set (D)')], ['failure', t('Do upadku (F)')]] as [SetType, string][]).map(([typ, l]) => ({
          label: `${setOptions.set.type === typ ? '✓ ' : ''}${l}`,
          onClick: () => patchSet(setOptions.ex.key, setOptions.set.id, { type: typ }),
        }))} />
      )}
    </div>
  );
}
