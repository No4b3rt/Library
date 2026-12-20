import { useSyncExternalStore } from 'react';
import type { Exercise, ExerciseType, Routine, RoutineExercise, SetType, SetValues, Workout, WorkoutInput } from './api';
import { clockToInput, numToInput, parseClock, parseNum } from './format';
import { t } from './i18n';
import { linkWithNext, normalizeSupersets, unlink } from './superset';

/** Inputs are kept as strings while editing ("62,5", "1:30"); parsed on save. */
export interface ActiveSet {
  id: string;
  type: SetType;
  weight: string;
  reps: string;
  duration: string;
  distance: string;
  completed: boolean;
  /** Target from the routine — shown as placeholder, used when the set is ticked with empty inputs. */
  target?: SetValues | null;
}

export interface ActiveExercise {
  key: string;
  exerciseId: string;
  /** exercise the routine planned here (stays when it is replaced); missing for exercises added during the workout */
  plannedId?: string;
  name: string;
  type: ExerciseType;
  muscleGroup: string;
  /** look of the thumbnail; optional because workouts stored by older versions lack them */
  slug?: string | null;
  secondaryMuscles?: string[];
  equipment?: string;
  restSeconds: number | null;
  notes: string;
  supersetGroup: number | null;
  sets: ActiveSet[];
}

export interface ActiveWorkout {
  name: string;
  notes: string;
  routineId: string | null;
  /** Started from the routine itself (not a repeated workout): changes can be saved back to it. */
  fromRoutine?: boolean;
  startedAt: string;
  /** Set when editing an already saved workout. */
  editingWorkoutId?: string;
  editingEndedAt?: string;
  /** Body weight given during this workout (or the one saved with the workout being edited). */
  bodyweightKg?: number;
  /** "Not now" was tapped: do not ask again today. */
  bodyweightSkipped?: boolean;
  exercises: ActiveExercise[];
}

export interface RestTimer {
  endsAt: number;
  totalS: number;
}

interface State {
  workout: ActiveWorkout | null;
  rest: RestTimer | null;
}

const KEY = 'tanq.active.v1';
const LEGACY_KEY = 'seria.active.v1';
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2));

function load(): State {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY);
    if (raw) {
      localStorage.removeItem(LEGACY_KEY);
      return JSON.parse(raw) as State;
    }
  } catch {
    /* corrupted storage → start clean */
  }
  return { workout: null, rest: null };
}

let state: State = load();
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}

window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    state = load();
    listeners.forEach((l) => l());
  }
});

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useActiveWorkout = () => useSyncExternalStore(subscribe, () => state.workout);
export const useRestTimer = () => useSyncExternalStore(subscribe, () => state.rest);
export const getActiveWorkout = () => state.workout;

function update(fn: (w: ActiveWorkout) => void) {
  if (!state.workout) return;
  const w = structuredClone(state.workout);
  fn(w);
  set({ ...state, workout: w });
}

export const emptySet = (target: SetValues | null = null, type: SetType = 'normal'): ActiveSet => ({
  id: uid(),
  type: target?.type ?? type,
  weight: '',
  reps: '',
  duration: '',
  distance: '',
  completed: false,
  target,
});

const lookOf = (e: { slug: string | null; muscleGroup: string; secondaryMuscles: string[]; equipment: string }) => ({
  slug: e.slug,
  muscleGroup: e.muscleGroup,
  secondaryMuscles: e.secondaryMuscles,
  equipment: e.equipment,
});

const fromExercise = (e: Exercise, restSeconds: number | null): ActiveExercise => ({
  key: uid(),
  exerciseId: e.id,
  name: e.name,
  type: e.type,
  ...lookOf(e),
  restSeconds,
  notes: '',
  supersetGroup: null,
  sets: [emptySet()],
});

export const workoutActions = {
  startEmpty() {
    const hour = new Date().getHours();
    const name = hour < 12 ? t('Poranny trening') : hour < 18 ? t('Popołudniowy trening') : t('Wieczorny trening');
    set({ rest: null, workout: { name, notes: '', routineId: null, startedAt: new Date().toISOString(), exercises: [] } });
  },

  startFromRoutine(r: Routine) {
    workoutActions.startFromTemplate(r.name, r.id, r.exercises, true);
  },

  /** Starts a workout pre-filled from a routine or a past workout ("repeat"). */
  startFromTemplate(name: string, routineId: string | null, exercises: RoutineExercise[], fromRoutine = false) {
    set({
      rest: null,
      workout: {
        name,
        notes: '',
        routineId,
        fromRoutine,
        startedAt: new Date().toISOString(),
        exercises: exercises.map((e) => ({
          key: uid(),
          exerciseId: e.exerciseId,
          plannedId: e.exerciseId,
          name: e.name,
          type: e.type,
          ...lookOf(e),
          restSeconds: e.restSeconds,
          notes: e.notes,
          supersetGroup: e.supersetGroup,
          sets: e.sets.length > 0 ? e.sets.map((s) => emptySet(s)) : [emptySet()],
        })),
      },
    });
  },

  /** Loads a saved workout for editing; all its sets are pre-filled and ticked. */
  startEdit(w: Workout) {
    set({
      rest: null,
      workout: {
        name: w.name,
        notes: w.notes,
        routineId: w.routineId,
        startedAt: w.startedAt,
        editingWorkoutId: w.id,
        editingEndedAt: w.endedAt,
        bodyweightKg: w.bodyweightKg ?? undefined,
        exercises: w.exercises.map((e) => ({
          key: uid(),
          exerciseId: e.exerciseId,
          name: e.name,
          type: e.type,
          ...lookOf(e),
          restSeconds: null,
          notes: e.notes,
          supersetGroup: e.supersetGroup,
          sets: e.sets.map((s) => ({
            id: uid(),
            type: s.type,
            weight: numToInput(s.weightKg),
            reps: numToInput(s.reps),
            duration: clockToInput(s.durationS),
            distance: s.distanceM === null ? '' : numToInput(s.distanceM / 1000),
            completed: s.completed,
            target: null,
          })),
        })),
      },
    });
  },

  discard() {
    set({ workout: null, rest: null });
  },

  rename: (name: string) => update((w) => void (w.name = name)),
  setNotes: (notes: string) => update((w) => void (w.notes = notes)),

  setBodyweight: (kg: number) => update((w) => void (w.bodyweightKg = kg)),
  skipBodyweight: () => update((w) => void (w.bodyweightSkipped = true)),

  addExercises(list: Exercise[], defaultRest: number) {
    update((w) => {
      w.exercises.push(...list.map((e) => fromExercise(e, e.type === 'distance_duration' ? 0 : defaultRest)));
    });
  },

  replaceExercise(key: string, e: Exercise) {
    update((w) => {
      const ex = w.exercises.find((x) => x.key === key);
      if (!ex) return;
      Object.assign(ex, { exerciseId: e.id, name: e.name, type: e.type, ...lookOf(e) });
      ex.sets = ex.sets.map((s) => ({ ...s, target: null }));
    });
  },

  removeExercise: (key: string) => update((w) => void (w.exercises = normalizeSupersets(w.exercises.filter((x) => x.key !== key)))),

  /** Joins the exercise with the next one into a superset (done back to back, rest after the last one). */
  linkSuperset: (key: string) => update((w) => void (w.exercises = linkWithNext(w.exercises, w.exercises.findIndex((x) => x.key === key)))),
  unlinkSuperset: (key: string) => update((w) => void (w.exercises = unlink(w.exercises, w.exercises.findIndex((x) => x.key === key)))),

  moveExercise(key: string, delta: -1 | 1) {
    update((w) => {
      const i = w.exercises.findIndex((x) => x.key === key);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= w.exercises.length) return;
      [w.exercises[i], w.exercises[j]] = [w.exercises[j], w.exercises[i]];
      w.exercises = normalizeSupersets(w.exercises);
    });
  },

  setExerciseNotes: (key: string, notes: string) => update((w) => void (w.exercises.find((x) => x.key === key)!.notes = notes)),
  setRestSeconds: (key: string, s: number | null) => update((w) => void (w.exercises.find((x) => x.key === key)!.restSeconds = s)),

  addSet(key: string) {
    update((w) => {
      const ex = w.exercises.find((x) => x.key === key);
      if (!ex) return;
      const last = ex.sets.at(-1);
      // new set inherits the last set's values, like writing the same weight again
      ex.sets.push(
        last
          ? { ...last, id: uid(), completed: false, type: last.type === 'warmup' ? 'normal' : last.type }
          : emptySet(),
      );
    });
  },

  removeSet: (key: string, setId: string) =>
    update((w) => {
      const ex = w.exercises.find((x) => x.key === key);
      if (ex) ex.sets = ex.sets.filter((s) => s.id !== setId);
    }),

  updateSet: (key: string, setId: string, patch: Partial<ActiveSet>) =>
    update((w) => {
      const s = w.exercises.find((x) => x.key === key)?.sets.find((x) => x.id === setId);
      if (s) Object.assign(s, patch);
    }),

  cycleSetType: (key: string, setId: string) =>
    update((w) => {
      const s = w.exercises.find((x) => x.key === key)?.sets.find((x) => x.id === setId);
      if (!s) return;
      const order: SetType[] = ['normal', 'warmup', 'drop', 'failure'];
      s.type = order[(order.indexOf(s.type) + 1) % order.length];
    }),

  /**
   * Ticks / unticks a set. Empty inputs are filled from the placeholder (routine target or last session),
   * so the common case — "same as last time" — is a single tap. Returns true when the set became completed.
   */
  toggleSet(key: string, setId: string, placeholder: SetValues | null): boolean {
    let completed = false;
    update((w) => {
      const s = w.exercises.find((x) => x.key === key)?.sets.find((x) => x.id === setId);
      if (!s) return;
      if (!s.completed && placeholder) {
        if (s.weight === '' && placeholder.weightKg !== null) s.weight = numToInput(placeholder.weightKg);
        if (s.reps === '' && placeholder.reps !== null) s.reps = numToInput(placeholder.reps);
        if (s.duration === '' && placeholder.durationS !== null) s.duration = clockToInput(placeholder.durationS);
        if (s.distance === '' && placeholder.distanceM !== null) s.distance = numToInput(placeholder.distanceM / 1000);
      }
      s.completed = !s.completed;
      completed = s.completed;
    });
    return completed;
  },

  startRest(totalS: number) {
    if (totalS <= 0) return;
    set({ ...state, rest: { endsAt: Date.now() + totalS * 1000, totalS } });
  },
  adjustRest(deltaS: number) {
    if (!state.rest) return;
    const endsAt = state.rest.endsAt + deltaS * 1000;
    if (endsAt <= Date.now()) return set({ ...state, rest: null });
    set({ ...state, rest: { endsAt, totalS: Math.max(1, state.rest.totalS + deltaS) } });
  },
  skipRest: () => set({ ...state, rest: null }),
};

/** Whether a set has enough data to be saved for its exercise type. */
export function setHasData(type: ExerciseType, s: ActiveSet): boolean {
  switch (type) {
    case 'weight_reps':
    case 'weighted_bodyweight':
    case 'reps_only':
      return (parseNum(s.reps) ?? 0) > 0;
    case 'duration':
      return (parseClock(s.duration) ?? 0) > 0;
    case 'distance_duration':
      return (parseNum(s.distance) ?? 0) > 0 || (parseClock(s.duration) ?? 0) > 0;
  }
}

/** "10" → 10; "8-12" / "8–12" → a rep range (templates only). */
export function parseReps(input: string): { reps: number | null; repsMax: number | null } {
  const m = input.trim().match(/^(\d+)\s*[-–—]\s*(\d+)$/);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])].sort((x, y) => x - y);
    return a === b ? { reps: a, repsMax: null } : { reps: a, repsMax: b };
  }
  return { reps: parseNum(input), repsMax: null };
}

export const repsToInput = (reps: number | null, repsMax?: number | null) =>
  reps !== null && repsMax && repsMax > reps ? `${reps}-${repsMax}` : numToInput(reps);

export function toSetValues(type: ExerciseType, s: ActiveSet): SetValues {
  const range = parseReps(s.reps);
  const weightKg = type === 'reps_only' || type === 'duration' || type === 'distance_duration' ? null : parseNum(s.weight);
  const km = parseNum(s.distance);
  return {
    type: s.type,
    weightKg,
    reps: type === 'duration' || type === 'distance_duration' ? null : range.reps,
    ...(range.repsMax !== null && type !== 'duration' && type !== 'distance_duration' ? { repsMax: range.repsMax } : {}),
    durationS: type === 'duration' || type === 'distance_duration' ? parseClock(s.duration) : null,
    distanceM: type === 'distance_duration' && km !== null ? Math.round(km * 1000) : null,
  };
}

/** Only completed sets with data are saved; exercises left without any are dropped. */
export function toWorkoutInput(w: ActiveWorkout, endedAt: Date): WorkoutInput {
  return {
    name: w.name.trim() || t('Trening'),
    notes: w.notes,
    routineId: w.routineId,
    startedAt: w.startedAt,
    endedAt: endedAt.toISOString(),
    ...(w.bodyweightKg ? { bodyweightKg: w.bodyweightKg } : {}),
    exercises: w.exercises
      .map((e) => ({
        exerciseId: e.exerciseId,
        notes: e.notes,
        supersetGroup: e.supersetGroup,
        sets: e.sets.filter((s) => s.completed && setHasData(e.type, s)).map((s) => ({ ...toSetValues(e.type, s), rpe: null, completed: true })),
      }))
      .filter((e) => e.sets.length > 0),
  };
}
