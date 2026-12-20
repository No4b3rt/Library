import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Me, type Routine, type SetType, type SetValues } from '../lib/api';
import {
  getActiveWorkout, setHasData, toSetValues, toWorkoutInput, useActiveWorkout, workoutActions,
  type ActiveExercise, type ActiveSet, type ActiveWorkout as AW,
} from '../lib/activeWorkout';
import { clockToInput, fmtClock, fmtDuration, fmtSet, fmtVolume, numToInput, parseNum } from '../lib/format';
import { toast, useMe, useNow } from '../lib/hooks';
import { bodyLoad, bodyweightOutdated } from '../lib/bodyweight';
import { BodyweightSheet } from '../components/BodyweightSheet';
import { columnsFor, setLabels } from '../components/SetsTable';
import { ActionSheet, Confirm, Sheet } from '../components/Sheet';
import { ExercisePicker } from '../components/ExercisePicker';
import { RestTimerBar } from '../components/RestTimer';
import { IconArrowDown, IconArrowUp, IconBack, IconCheck, IconDots, IconLink, IconNote, IconPlus, IconSwap, IconTimer, IconTrash, IconTrophy } from '../components/Icons';
import { ExerciseThumb } from '../components/ExerciseThumb';
import { BodyMap } from '../lib/figure/BodyMap';
import { adviseSets, alignPrevious, fillFor, type SetAdvice } from '../lib/progression';
import { routineChanges, updatedRoutine, type RoutineChange, type SessionExercise } from '../lib/routineChanges';
import { newRecords, todaysRecords, type BestValues, type NewRecord } from '../lib/liveRecords';
import { fmtRecord, recordLabels, shortRecord } from '../lib/labels';
import { t } from '../lib/i18n';
import { nextAfterFinished, supersetColor, supersetInfo } from '../lib/superset';
import type { CSSProperties } from 'react';

const REST_OPTIONS = [0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300];
let justSaved = false;

/** Brings an exercise card right under the sticky header; the pause lets the tick show and the keyboard close. */
function scrollToExercise(key: string) {
  setTimeout(() => {
    const card = document.getElementById(`ex-${key}`);
    if (!card) return;
    const header = document.querySelector('.workout-top')?.getBoundingClientRect().height ?? 0;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: card.getBoundingClientRect().top + window.scrollY - header - 12, behavior: calm ? 'auto' : 'smooth' });
  }, 400);
}

/** `bodyweightKg` counts as lifted in pull-ups, dips… */
export function liveTotals(w: AW, bodyweightKg: number | null) {
  let volume = 0;
  let sets = 0;
  for (const e of w.exercises) {
    const body = bodyLoad(e.type, e.slug, bodyweightKg) ?? 0;
    for (const s of e.sets) {
      if (!s.completed) continue;
      sets++;
      const v = toSetValues(e.type, s);
      if (s.type !== 'warmup' && (e.type === 'weight_reps' || e.type === 'weighted_bodyweight')) volume += ((v.weightKg ?? 0) + body) * (v.reps ?? 0);
    }
  }
  return { volume, sets };
}

export function ActiveWorkout() {
  const workout = useActiveWorkout();
  const { data: me } = useMe();
  const now = useNow(1000);
  const [picker, setPicker] = useState<null | { replaceKey?: string }>(null);
  const [finishing, setFinishing] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [askWeight, setAskWeight] = useState<null | 'chip' | 'auto'>(null);
  const qc = useQueryClient();
  const ids = useMemo(() => [...new Set(workout?.exercises.map((e) => e.exerciseId) ?? [])].sort(), [workout?.exercises]);
  const previous = useQuery({ queryKey: ['previous', ids], queryFn: () => api.previous(ids), enabled: ids.length > 0, staleTime: Infinity });

  // best results so far: a set that beats them is announced the moment it is ticked (a saved workout already has its records)
  const best = useQuery({ queryKey: ['records', ids], queryFn: () => api.bestValues(ids), enabled: ids.length > 0 && !workout?.editingWorkoutId, staleTime: Infinity, placeholderData: keepPreviousData });
  const [record, setRecord] = useState<RecordNews | null>(null);
  // loaded up front, so that finishing can tell at once whether the plan was changed on the way
  const routineId = workout?.fromRoutine && !workout.editingWorkoutId ? workout.routineId : null;
  const routine = useQuery({ queryKey: ['routine', routineId], queryFn: () => api.routine(routineId!), enabled: Boolean(routineId) });

  if (!workout) return justSaved ? null : <Navigate to="/" replace />;
  justSaved = false;
  const defaultRest = me?.defaultRestSeconds ?? 90;
  const editing = Boolean(workout.editingWorkoutId);
  const elapsed = editing
    ? (new Date(workout.editingEndedAt!).getTime() - new Date(workout.startedAt).getTime()) / 1000
    : (now - new Date(workout.startedAt).getTime()) / 1000;
  // a saved workout shows the weight it was saved with; a running one the weight given today or the last known one
  const bodyweight = workout.bodyweightKg ?? me?.bodyweightKg ?? null;
  const totals = liveTotals(workout, bodyweight);
  const wantsWeight = !editing && !workout.bodyweightKg && !workout.bodyweightSkipped && me !== undefined && bodyweightOutdated(me);

  const saveWeight = (kg: number) => {
    setAskWeight(null);
    workoutActions.setBodyweight(kg);
    if (editing) return;
    // without a connection the weight reaches the profile together with the workout
    api.updateMe({ bodyweightKg: kg }).then(async (u) => {
      // past workouts may have just got this weight: take the new bests before comparing today's sets with them
      await qc.invalidateQueries({ queryKey: ['records'] });
      qc.setQueryData<Me>(['me'], (old) => (old ? { ...old, ...u } : old));
      ['workouts', 'workout', 'stats', 'exercise'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    }, () => {});
  };

  return (
    <div style={{ paddingBottom: 90 }}>
      <div className="workout-top">
        <div className="row between">
          <Link to="/" className="icon-btn" aria-label={t('Wróć (trening trwa dalej)')}><IconBack /></Link>
          <input className="input plain grow" style={{ fontWeight: 700, fontSize: '1.1rem' }} value={workout.name} onChange={(e) => workoutActions.rename(e.target.value)} aria-label={t('Nazwa treningu')} />
          <button className="btn primary sm" onClick={() => setFinishing(true)}>{editing ? t('Zapisz') : t('Zakończ')}</button>
        </div>
        <div className="metrics">
          <div className="stat"><div className="label">{t('Czas')}</div><div className="value">{fmtClock(elapsed)}</div></div>
          <div className="stat"><div className="label">{t('Objętość')}</div><div className="value">{fmtVolume(totals.volume)}</div></div>
          <div className="stat"><div className="label">{t('Serie')}</div><div className="value">{totals.sets}</div></div>
          <WorkoutMuscles workout={workout} />
        </div>
      </div>

      <div className="page" style={{ paddingTop: 12 }}>
        {workout.exercises.length === 0 && (
          <div className="empty">
            <h2 style={{ color: 'var(--text-primary)' }}>{t('Zacznij trening')}</h2>
            <p>{t('Dodaj pierwsze ćwiczenie, aby zapisywać serie.')}</p>
          </div>
        )}
        {workout.exercises.map((ex, i) => (
          <ExerciseCard
            key={ex.key}
            ex={ex}
            superset={supersetInfo(workout.exercises, i)}
            first={i === 0}
            last={i === workout.exercises.length - 1}
            previous={previous.data?.[ex.exerciseId] ?? []}
            defaultRest={defaultRest}
            editing={editing}
            best={editing ? undefined : best.data?.[ex.exerciseId]}
            onRecord={setRecord}
            bodyweight={bodyweight}
            // until the server knows the weight, its best results are without it
            recordsWithBody={Boolean(me?.bodyweightKg)}
            onBodyweight={() => setAskWeight('chip')}
            onBodySetDone={() => wantsWeight && setAskWeight('auto')}
            onReplace={() => setPicker({ replaceKey: ex.key })}
          />
        ))}
        <button className="btn primary block" onClick={() => setPicker({})}><IconPlus width={18} height={18} /> {t('Dodaj ćwiczenie')}</button>
        <button className="btn danger block" onClick={() => setDiscarding(true)}>{editing ? t('Anuluj edycję') : t('Odrzuć trening')}</button>
      </div>

      {record && <RecordBanner key={record.setId} news={record} onClose={() => setRecord(null)} />}
      <RestTimerBar />

      {picker && (
        <ExercisePicker
          single={Boolean(picker.replaceKey)}
          title={picker.replaceKey ? t('Zamień ćwiczenie') : t('Dodaj ćwiczenia')}
          onClose={() => setPicker(null)}
          onPick={(list) => {
            if (picker.replaceKey) workoutActions.replaceExercise(picker.replaceKey, list[0]);
            else workoutActions.addExercises(list, defaultRest);
            setPicker(null);
          }}
        />
      )}
      {discarding && (
        <Confirm
          title={editing ? t('Anulować edycję?') : t('Odrzucić trening?')}
          message={editing ? t('Zmiany nie zostaną zapisane.') : t('Wszystkie wpisane serie zostaną usunięte.')}
          confirmLabel={editing ? t('Anuluj edycję') : t('Odrzuć trening')}
          danger
          onConfirm={workoutActions.discard}
          onClose={() => setDiscarding(false)}
        />
      )}
      {askWeight && (
        <BodyweightSheet
          current={bodyweight}
          onSave={saveWeight}
          onSkip={askWeight === 'auto' ? () => { workoutActions.skipBodyweight(); setAskWeight(null); } : undefined}
          onClose={() => { if (askWeight === 'auto') workoutActions.skipBodyweight(); setAskWeight(null); }}
        />
      )}
      {finishing && <FinishSheet workout={workout} bodyweight={bodyweight} routine={routineId ? routine.data : undefined} defaultRest={defaultRest} onClose={() => setFinishing(false)} />}
    </div>
  );
}

/** Body map of what this session trains (like the little figure in the workout header). */
function WorkoutMuscles({ workout }: { workout: AW }) {
  const { primary, secondary } = useMemo(() => {
    const count = new Map<string, number>();
    const sec = new Set<string>();
    for (const e of workout.exercises) {
      count.set(e.muscleGroup, (count.get(e.muscleGroup) ?? 0) + 1);
      e.secondaryMuscles?.forEach((m) => sec.add(m));
    }
    return { primary: [...count.keys()], secondary: [...sec].filter((m) => !count.has(m)) };
  }, [workout.exercises]);
  if (primary.length === 0) return null;
  return (
    <div className="workout-muscles" aria-label={t('Pracujące mięśnie')}>
      <BodyMap primary={primary} secondary={secondary} className="mini" />
    </div>
  );
}

interface RecordNews {
  setId: string;
  exercise: string;
  records: NewRecord[];
}

/** "New record!" right after the set that broke it; goes away on its own or on tap. */
function RecordBanner({ news, onClose }: { news: RecordNews; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 6000);
    return () => clearTimeout(timer);
    // the parent re-renders every second (clock): only a new record may restart the countdown
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [top, ...others] = news.records;
  return (
    <button className="record-banner" role="status" onClick={onClose}>
      <IconTrophy width={30} height={30} />
      <span className="grow">
        <b className="record-title">{t('Nowy rekord!')}</b>
        <span className="small muted ellipsis">{news.exercise}</span>
        <span>{recordLabels[top.kind]}: <b>{fmtRecord(top.kind, top.value)}</b> <span className="small muted nowrap">({t('było {n}', { n: fmtRecord(top.kind, top.before) })})</span></span>
        {others.length > 0 && <span className="small muted">{t('Także: {lista}', { lista: others.map((r) => `${shortRecord[r.kind]} ${fmtRecord(r.kind, r.value)}`).join(', ') })}</span>}
      </span>
    </button>
  );
}

/** Arrow beside the weight or the reps of a set: which way to go compared with last time. */
function AdviceArrow({ advice, column, typedWeight }: { advice: SetAdvice | null; column: string; typedWeight: number | null }) {
  if (!advice) return null;
  const dir = column === 'weight' ? advice.weight : column === 'reps' ? advice.reps : 'same';
  if (dir === 'same') return null;
  // already followed: the weight typed in went the suggested way
  const from = advice.from.weightKg ?? 0;
  if (column === 'weight' && typedWeight !== null && (dir === 'up' ? typedWeight > from : typedWeight < from)) return null;
  const label = column === 'weight'
    ? dir === 'up' ? t('Dołóż ciężaru') : t('Zejdź z ciężaru')
    : dir === 'up' ? t('Zrób więcej powtórzeń') : t('Powtórzeń może być mniej');
  // reps going down only follow from the heavier load, so that arrow stays in the background
  const tone = column === 'weight' ? dir : dir === 'up' ? 'up' : 'muted';
  const Icon = dir === 'up' ? IconArrowUp : IconArrowDown;
  return <span className={`set-arrow ${tone}`} role="img" aria-label={label} title={label}><Icon width={14} height={14} strokeWidth={3} /></span>;
}

const kg = (n: number | null) => `${numToInput(n)} kg`;

/** One sentence per set: what it is based on and what to do now. */
function adviceText(a: SetAdvice): string {
  const base = `${a.today ? t('dziś') : t('ostatnio')} ${a.from.weightKg ? `${kg(a.from.weightKg)} × ` : ''}${a.from.reps}`;
  const todo =
    a.weight === 'up' ? t('dołóż ciężaru, celuj w {n} powt.', { n: a.goal })
    : a.weight === 'down' ? a.weightHint ? t('zejdź do ok. {kg}, celuj w {n} powt.', { kg: kg(a.weightHint), n: a.goal }) : t('zejdź z ciężaru, celuj w {n} powt.', { n: a.goal })
    : a.from.weightKg ? t('ten sam ciężar, celuj w {n} powt.', { n: a.goal }) : t('celuj w {n} powt.', { n: a.goal });
  return `${base} → ${todo}`;
}

/** Headline above the sets: weight changes first, extra reps when the weight stays. */
function adviceSummary(advice: (SetAdvice | null)[], labels: string[]): { kind: 'up' | 'down' | 'reps'; title: string } | null {
  const all = advice.filter((a) => a !== null).length;
  if (!all) return null;
  const which = (dir: SetAdvice['weight']) => labels.filter((_, i) => advice[i]?.weight === dir);
  const up = which('up');
  const down = which('down');
  const parts = [
    up.length === all ? t('Czas dołożyć ciężaru') : up.length ? t('Dołóż ciężaru: seria {n}', { n: up.join(', ') }) : '',
    down.length === all ? t('Zejdź z ciężaru') : down.length ? t('Zejdź z ciężaru: seria {n}', { n: down.join(', ') }) : '',
  ].filter(Boolean);
  if (!parts.length) return { kind: 'reps', title: t('Ten sam ciężar, więcej powtórzeń') };
  return { kind: up.length ? 'up' : 'down', title: parts.join(' · ') };
}

function ExerciseCard({ ex, superset, first, last, previous: lastSets, defaultRest, editing, best, onRecord, bodyweight, recordsWithBody, onBodyweight, onBodySetDone, onReplace }: { ex: ActiveExercise; superset: ReturnType<typeof supersetInfo>; first: boolean; last: boolean; previous: SetValues[]; defaultRest: number; editing: boolean; best: BestValues | undefined; onRecord: (r: RecordNews) => void; bodyweight: number | null; recordsWithBody: boolean; onBodyweight: () => void; onBodySetDone: () => void; onReplace: () => void }) {
  const [menu, setMenu] = useState(false);
  const [restMenu, setRestMenu] = useState(false);
  const [setOptions, setSetOptions] = useState<ActiveSet | null>(null);
  const [showNotes, setShowNotes] = useState(ex.notes !== '');
  const cols = columnsFor(ex.type);
  const labels = setLabels(ex.sets.map((s) => s.type));
  const rest = ex.restSeconds ?? defaultRest;

  const bodyKg = bodyLoad(ex.type, ex.slug, bodyweight);
  const recordBody = recordsWithBody ? bodyKg : null;
  const previous = alignPrevious(ex.sets.map((s) => s.type), lastSets);
  const advice = editing ? ex.sets.map(() => null) : adviseSets(ex.type, ex.sets.map((s) => {
    const v = toSetValues(ex.type, s);
    return { type: s.type, target: s.target, weightKg: v.weightKg, done: s.completed ? v : null };
  }), lastSets, bodyKg ?? 0);
  const hint = adviceSummary(advice, labels);
  const [hintOpen, setHintOpen] = useState(false);
  /** What to show greyed-out (and fill on tick): last time's weight and the routine's rep target. */
  const placeholderFor = (s: ActiveSet, i: number): SetValues | null => fillFor(s.target, previous[i], parseNum(s.weight));
  const placeholderText = (p: SetValues | null, key: string, target?: SetValues | null) => {
    if (!p) return '';
    if (key === 'weight') return numToInput(p.weightKg);
    if (key === 'reps') return target?.repsMax && target.reps !== null && target.repsMax > target.reps ? `${target.reps}-${target.repsMax}` : numToInput(p.reps);
    if (key === 'duration') return clockToInput(p.durationS);
    return p.distanceM === null ? '' : numToInput(p.distanceM / 1000);
  };

  // the same exercise can be in the workout twice: its sets compete with each other
  const doneToday = (w: AW | null) => (w?.exercises ?? []).filter((e) => e.exerciseId === ex.exerciseId).flatMap((e) => e.sets.filter((s) => s.completed && setHasData(e.type, s)).map((s) => ({ id: s.id, values: toSetValues(e.type, s) })));
  const records = todaysRecords(ex.type, doneToday(getActiveWorkout()), best, recordBody);

  const onCheck = (s: ActiveSet, i: number) => {
    const p = placeholderFor(s, i);
    if (!s.completed) {
      const merged = { ...s };
      if (p) {
        merged.weight ||= numToInput(p.weightKg);
        merged.reps ||= numToInput(p.reps); // the same weight fills last time's reps, a heavier one the bottom of the range
        merged.duration ||= clockToInput(p.durationS);
        merged.distance ||= p.distanceM === null ? '' : numToInput(p.distanceM / 1000);
      }
      if (!setHasData(ex.type, merged)) {
        toast(ex.type === 'duration' ? t('Wpisz czas serii') : ex.type === 'distance_duration' ? t('Wpisz dystans lub czas') : t('Wpisz liczbę powtórzeń'));
        return;
      }
    }
    const completed = workoutActions.toggleSet(ex.key, s.id, p);
    if (completed) {
      const done = doneToday(getActiveWorkout());
      const broken = newRecords(ex.type, done.find((d) => d.id === s.id)!.values, done.filter((d) => d.id !== s.id).map((d) => d.values), best, recordBody);
      if (broken.length) onRecord({ setId: s.id, exercise: ex.name, records: broken });
      if (ex.type === 'weighted_bodyweight') onBodySetDone();
      navigator.vibrate?.(broken.length ? [60, 50, 160] : 30);
      // in a superset the exercises go back to back: the rest comes only after the last one
      if (superset && !superset.last) toast(t('Superseria: przejdź do następnego ćwiczenia'));
      else workoutActions.startRest(rest);
      // the last set done: move on to the next exercise (not when correcting a saved workout)
      const w = getActiveWorkout();
      const next = w && !w.editingWorkoutId ? nextAfterFinished(w.exercises, ex.key) : null;
      if (next) scrollToExercise(next);
    }
  };

  return (
    <div id={`ex-${ex.key}`} className={`exercise-card${superset ? ' superset' : ''}`} style={superset ? ({ '--ss': supersetColor(superset.group) } as CSSProperties) : undefined}>
      {superset && <div className="superset-tag">{t('Superseria {n}', { n: superset.group })} · {superset.index + 1}/{superset.size}</div>}
      <div className="row between" style={{ gap: 10 }}>
        <Link to={`/exercises/${ex.exerciseId}`} className="row grow" style={{ gap: 10, minWidth: 0 }}>
          <ExerciseThumb ex={ex} size={40} />
          <span className="ex-name ellipsis">{ex.name}</span>
          {hint?.kind === 'up' && <span className="up-badge" title={t('Czas dołożyć ciężaru')} aria-label={t('Czas dołożyć ciężaru')}><IconArrowUp width={14} height={14} /></span>}
        </Link>
        <button className="icon-btn" onClick={() => setMenu(true)} aria-label={t('Opcje ćwiczenia')}><IconDots /></button>
      </div>
      <div className="chip-wrap" style={{ marginTop: 8 }}>
        <button className="chip" onClick={() => setRestMenu(true)}><IconTimer width={14} height={14} /> {t('Przerwa')} {rest ? fmtClock(rest) : t('wył.')}</button>
        <button className={`chip${showNotes ? ' active' : ''}`} onClick={() => setShowNotes(!showNotes)}><IconNote width={14} height={14} /> {t('Notatka')}</button>
        {ex.type === 'weighted_bodyweight' && (
          <button className={`chip${bodyweight ? '' : ' active'}`} onClick={onBodyweight}>{bodyweight ? t('Twoja waga: {kg}', { kg: kg(bodyweight) }) : t('Podaj swoją wagę')}</button>
        )}
      </div>
      {showNotes && (
        <textarea className="input" style={{ minHeight: 44, marginTop: 8 }} placeholder={t('Notatka do ćwiczenia…')} value={ex.notes} onChange={(e) => workoutActions.setExerciseNotes(ex.key, e.target.value)} />
      )}
      {hint && (
        <button className={`progress-hint ${hint.kind}${hintOpen ? ' open' : ''}`} onClick={() => setHintOpen(!hintOpen)} aria-expanded={hintOpen}>
          <span className="row" style={{ gap: 6 }}>{hint.kind === 'down' ? <IconArrowDown width={16} height={16} /> : <IconArrowUp width={16} height={16} />} {hint.title}</span>
          {hintOpen && (
            <span className="progress-hint-more">
              {advice.map((a, i) => a && <span key={ex.sets[i].id}>{t('Seria {n}', { n: labels[i] })}: {adviceText(a)}</span>)}
              {advice.some((a) => a?.weight === 'up') && <span>{t('Dołóż najmniejszy krok, jaki masz. Jeśli następny ciężar jest dużo większy, zostań przy obecnym i najpierw zrób kilka powtórzeń ponad zakres.')}</span>}
            </span>
          )}
        </button>
      )}

      <table className="sets-table">
        <thead>
          <tr>
            <th style={{ width: 48 }}>{t('Seria')}</th>
            <th>{t('Poprz.')}</th>
            {cols.map((c) => <th key={c.key}>{c.label}</th>)}
            <th style={{ width: 52 }} aria-label={t('Zaliczona')}><IconCheck width={14} height={14} /></th>
          </tr>
        </thead>
        <tbody>
          {ex.sets.map((s, i) => {
            const prev = previous[i];
            const ph = placeholderFor(s, i);
            return (
              <Fragment key={s.id}>
              <tr className={s.completed ? 'done' : ''}>
                <td><button className={`set-type ${s.type}`} onClick={() => setSetOptions(s)} aria-label={t('Seria {n} – opcje', { n: labels[i] })}>{labels[i]}</button></td>
                <td>
                  {prev ? (
                    <span className="prev clickable" title={t('Wpisz wartości z poprzedniego treningu')} onClick={() => workoutActions.updateSet(ex.key, s.id, {
                      weight: numToInput(prev.weightKg), reps: numToInput(prev.reps), duration: clockToInput(prev.durationS), distance: prev.distanceM === null ? '' : numToInput(prev.distanceM / 1000),
                    })}>{fmtSet(ex.type, prev)}</span>
                  ) : <span className="prev">—</span>}
                </td>
                {cols.map((c) => (
                  <td key={c.key}>
                    <span className="set-cell">
                    <input
                      className="set-input"
                      inputMode={c.inputMode}
                      value={s[c.key]}
                      placeholder={placeholderText(ph, c.key, s.target) || c.placeholder || '0'}
                      onChange={(e) => workoutActions.updateSet(ex.key, s.id, { [c.key]: e.target.value })}
                      onFocus={(e) => e.target.select()}
                      aria-label={c.label}
                    />
                    <AdviceArrow advice={advice[i]} column={c.key} typedWeight={parseNum(s.weight)} />
                    </span>
                  </td>
                ))}
                <td><button className={`check${s.completed ? ' on' : ''}`} onClick={() => onCheck(s, i)} aria-label={s.completed ? t('Odznacz serię') : t('Zalicz serię')}><IconCheck width={18} height={18} /></button></td>
              </tr>
              {records.has(s.id) && (
                <tr className="records-row"><td colSpan={cols.length + 3}>
                  {records.get(s.id)!.map((r) => <span key={r} className="badge pr" title={recordLabels[r]}><IconTrophy width={12} height={12} />{shortRecord[r]}</span>)}
                </td></tr>
              )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
      <button className="btn block sm" style={{ marginTop: 6 }} onClick={() => workoutActions.addSet(ex.key)}><IconPlus width={16} height={16} /> {t('Dodaj serię')}</button>

      {menu && (
        <ActionSheet
          title={ex.name}
          onClose={() => setMenu(false)}
          actions={[
            { label: showNotes ? t('Ukryj notatkę') : t('Dodaj notatkę'), icon: <IconNote />, onClick: () => setShowNotes(!showNotes) },
            { label: t('Zamień ćwiczenie'), icon: <IconSwap />, onClick: onReplace },
            ...(!last && !(superset && !superset.last) ? [{ label: t('Połącz z następnym w superserię'), icon: <IconLink />, onClick: () => workoutActions.linkSuperset(ex.key) }] : []),
            ...(superset ? [{ label: t('Odłącz od superserii'), icon: <IconLink />, onClick: () => workoutActions.unlinkSuperset(ex.key) }] : []),
            ...(!first ? [{ label: t('Przesuń w górę'), icon: <IconArrowUp />, onClick: () => workoutActions.moveExercise(ex.key, -1) }] : []),
            ...(!last ? [{ label: t('Przesuń w dół'), icon: <IconArrowDown />, onClick: () => workoutActions.moveExercise(ex.key, 1) }] : []),
            { label: t('Usuń ćwiczenie'), icon: <IconTrash />, danger: true, onClick: () => workoutActions.removeExercise(ex.key) },
          ]}
        />
      )}
      {restMenu && (
        <ActionSheet
          title={t('Czas przerwy')}
          onClose={() => setRestMenu(false)}
          actions={REST_OPTIONS.map((sec) => ({ label: sec ? fmtClock(sec) : t('Wyłączona'), onClick: () => workoutActions.setRestSeconds(ex.key, sec) }))}
        />
      )}
      {setOptions && (
        <ActionSheet
          title={t('Typ serii')}
          onClose={() => setSetOptions(null)}
          actions={[
            ...([['normal', t('Zwykła')], ['warmup', t('Rozgrzewkowa (W)')], ['drop', t('Drop set (D)')], ['failure', t('Do upadku (F)')]] as [SetType, string][]).map(([typ, l]) => ({
              label: `${setOptions.type === typ ? '✓ ' : ''}${l}`,
              onClick: () => workoutActions.updateSet(ex.key, setOptions.id, { type: typ }),
            })),
            { label: t('Usuń serię'), icon: <IconTrash />, danger: true, onClick: () => workoutActions.removeSet(ex.key, setOptions.id) },
          ]}
        />
      )}
    </div>
  );
}

const toLocalInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

const toSession = (w: AW): SessionExercise[] =>
  w.exercises.map((e) => ({ ...e, sets: e.sets.map((s) => ({ type: s.type, target: s.target, weightKg: toSetValues(e.type, s).weightKg })) }));

function changeText(c: RoutineChange): string {
  switch (c.kind) {
    case 'added': return t('Dodane: {nazwa}', { nazwa: c.name });
    case 'removed': return t('Usunięte: {nazwa}', { nazwa: c.name });
    case 'replaced': return t('Zamienione: {a} → {b}', { a: c.from, b: c.to });
    case 'sets': return t('{nazwa}: serie {a} → {b}', { nazwa: c.name, a: c.from, b: c.to });
    case 'setTypes': return t('{nazwa}: inny rodzaj serii', { nazwa: c.name });
    case 'rest': return t('{nazwa}: przerwa {a} → {b}', { nazwa: c.name, a: c.from ? fmtClock(c.from) : t('wył.'), b: c.to ? fmtClock(c.to) : t('wył.') });
    case 'order': return t('Zmieniona kolejność ćwiczeń');
    case 'supersets': return t('Zmienione superserie');
  }
}

function FinishSheet({ workout, bodyweight, routine, defaultRest, onClose }: { workout: AW; bodyweight: number | null; routine?: Routine; defaultRest: number; onClose: () => void }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const editing = workout.editingWorkoutId;
  const initialEnd = editing ? new Date(workout.editingEndedAt!) : new Date();
  const [start, setStart] = useState(toLocalInput(new Date(workout.startedAt)));
  const [minutes, setMinutes] = useState(String(Math.max(1, Math.round((initialEnd.getTime() - new Date(workout.startedAt).getTime()) / 60000))));

  const input = useMemo(() => {
    const startedAt = new Date(start);
    const w = { ...workout, startedAt: startedAt.toISOString() };
    return toWorkoutInput(w, new Date(startedAt.getTime() + Math.max(1, Number(minutes) || 1) * 60000));
  }, [workout, start, minutes]);

  const skipped = workout.exercises.reduce((n, e) => n + e.sets.filter((s) => !s.completed && setHasData(e.type, s)).length, 0);
  const totals = liveTotals(workout, bodyweight);

  const changes = useMemo(() => (routine ? routineChanges(toSession(workout), routine.exercises, defaultRest) : []), [workout, routine, defaultRest]);
  const [asking, setAsking] = useState(false);

  /** In the background, after the workout itself is safely saved. */
  const updateRoutine = (r: Routine) =>
    api.updateRoutine(r.id, updatedRoutine(toSession(workout), r, defaultRest)).then(
      (fresh) => {
        qc.setQueryData(['routine', r.id], fresh);
        qc.invalidateQueries({ queryKey: ['routines'] });
        toast(t('Rutyna zaktualizowana'));
      },
      () => toast(t('Trening zapisany, ale rutyny nie udało się zaktualizować')),
    );

  const save = useMutation({
    mutationFn: (_: { withRoutine: boolean }) => (editing ? api.updateWorkout(editing, input) : api.createWorkout(input)),
    onSuccess: (saved, { withRoutine }) => {
      if (withRoutine && routine) void updateRoutine(routine);
      ['workouts', 'stats', 'exercises', 'previous', 'records', 'exercise', ...(input.bodyweightKg ? ['me'] : [])].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
      qc.setQueryData(['workout', saved.id], saved);
      // the router navigates in a transition, so this screen may still render once with no workout:
      // the flag stops it from redirecting to the start page in the meantime
      justSaved = true;
      navigate(`/workouts/${saved.id}${editing ? '' : '?done=1'}`, { replace: true });
      workoutActions.discard();
    },
  });

  const saveError = save.error && <p className="error" style={{ margin: 0 }}>{save.error.message}{save.error.message.includes(t('Brak połączenia z serwerem')) ? t(' — trening jest zachowany na telefonie, spróbuj ponownie.') : ''}</p>;

  if (asking && routine) {
    return (
      <Sheet title={t('Zapisać zmiany w rutynie?')} onClose={() => setAsking(false)}>
        <div className="stack" style={{ gap: 12 }}>
          <p style={{ margin: 0 }}>{t('Ten trening różni się od rutyny „{nazwa}”. Chcesz, żeby tak było też następnym razem?', { nazwa: routine.name })}</p>
          <ul className="routine-changes">{changes.map((c, i) => <li key={i}>{changeText(c)}</li>)}</ul>
          {saveError}
          <button className="btn primary block" disabled={save.isPending} onClick={() => save.mutate({ withRoutine: true })}>{t('Tak, zaktualizuj rutynę')}</button>
          <button className="btn block" disabled={save.isPending} onClick={() => save.mutate({ withRoutine: false })}>{t('Nie, tylko ten trening')}</button>
          <p className="small muted center" style={{ margin: 0 }}>{t('Trening zapisze się w obu przypadkach.')}</p>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet title={editing ? t('Zapisz zmiany') : t('Zakończ trening')} onClose={onClose}>
      <form className="stack" style={{ gap: 14 }} onSubmit={(e) => { e.preventDefault(); if (changes.length) setAsking(true); else save.mutate({ withRoutine: false }); }}>
        <div className="stats-row">
          <div className="stat"><div className="label">{t('Czas')}</div><div className="value">{fmtDuration(Number(minutes) * 60)}</div></div>
          <div className="stat"><div className="label">{t('Objętość')}</div><div className="value">{fmtVolume(totals.volume)}</div></div>
          <div className="stat"><div className="label">{t('Serie')}</div><div className="value">{totals.sets}</div></div>
        </div>
        <div className="field">
          <label htmlFor="w-name">{t('Nazwa treningu')}</label>
          <input id="w-name" className="input" value={workout.name} onChange={(e) => workoutActions.rename(e.target.value)} />
        </div>
        <div className="row">
          <div className="field grow">
            <label htmlFor="w-start">{t('Początek')}</label>
            <input id="w-start" className="input" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
          </div>
          <div className="field" style={{ width: 110 }}>
            <label htmlFor="w-min">{t('Czas (min)')}</label>
            <input id="w-min" className="input" inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/\D/g, ''))} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="w-notes">{t('Opis / notatki')}</label>
          <textarea id="w-notes" className="input" placeholder={t('Jak poszło?')} value={workout.notes} onChange={(e) => workoutActions.setNotes(e.target.value)} />
        </div>
        {skipped > 0 && <p className="small" style={{ color: 'var(--warn)', margin: 0 }}><span aria-hidden>⚠ </span>{t('{n} niezaliczonych serii z wpisanymi wartościami zostanie pominiętych.', { n: skipped })}</p>}
        {input.exercises.length === 0 && <p className="error" style={{ margin: 0 }}>{t('Zalicz co najmniej jedną serię (✓), aby zapisać trening.')}</p>}
        {saveError}
        <button className="btn primary block" disabled={save.isPending || input.exercises.length === 0}>{save.isPending ? t('Zapisywanie…') : editing ? t('Zapisz zmiany') : t('Zapisz trening')}</button>
      </form>
    </Sheet>
  );
}
