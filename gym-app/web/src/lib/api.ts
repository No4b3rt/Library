export type ExerciseType = 'weight_reps' | 'reps_only' | 'weighted_bodyweight' | 'duration' | 'distance_duration';
export type SetType = 'normal' | 'warmup' | 'drop' | 'failure';
export type RecordKind = 'weight' | 'e1rm' | 'set_volume' | 'reps' | 'duration' | 'distance';

export interface User {
  id: string;
  email: string;
  displayName: string;
  defaultRestSeconds: number;
  createdAt: string;
}

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: string;
  secondaryMuscles: string[];
  equipment: string;
  type: ExerciseType;
  custom: boolean;
  timesPerformed?: number;
  lastPerformedAt?: string | null;
}

export interface SetValues {
  type: SetType;
  weightKg: number | null;
  reps: number | null;
  durationS: number | null;
  distanceM: number | null;
}

export interface RoutineExercise {
  exerciseId: string;
  name: string;
  muscleGroup: string;
  equipment: string;
  type: ExerciseType;
  restSeconds: number | null;
  notes: string;
  supersetGroup: number | null;
  sets: SetValues[];
}

export interface Routine {
  id: string;
  name: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  exercises: RoutineExercise[];
}

export interface WorkoutSet extends SetValues {
  id: string;
  rpe: number | null;
  completed: boolean;
  records: RecordKind[];
}

export interface Workout {
  id: string;
  name: string;
  notes: string;
  routineId: string | null;
  startedAt: string;
  endedAt: string;
  durationS: number;
  volumeKg: number;
  setCount: number;
  prCount: number;
  exercises: {
    exerciseId: string;
    name: string;
    muscleGroup: string;
    equipment: string;
    type: ExerciseType;
    notes: string;
    supersetGroup: number | null;
    sets: WorkoutSet[];
  }[];
}

export interface WorkoutInput {
  name: string;
  notes: string;
  routineId: string | null;
  startedAt: string;
  endedAt: string;
  exercises: { exerciseId: string; notes: string; supersetGroup: number | null; sets: (SetValues & { rpe: number | null; completed: boolean })[] }[];
}

export interface RoutineInput {
  name: string;
  notes: string;
  exercises: { exerciseId: string; restSeconds: number | null; notes: string; supersetGroup: number | null; sets: SetValues[] }[];
}

export interface RecordEntry {
  value: number;
  workoutId: string;
  date: string;
  weightKg: number | null;
  reps: number | null;
  durationS: number | null;
  distanceM: number | null;
}

export interface ExerciseSession {
  workoutId: string;
  workoutName: string;
  startedAt: string;
  sets: (SetValues & { id: string; rpe: number | null; records: RecordKind[] })[];
  maxWeight: number;
  e1rm: number;
  volume: number;
  totalReps: number;
  bestDuration: number;
  totalDistance: number;
}

export interface ExerciseHistory {
  exercise: Exercise;
  records: Partial<Record<RecordKind | 'session_volume', RecordEntry>>;
  sessions: ExerciseSession[];
}

export interface Stats {
  totals: { workouts: number; durationS: number; volumeKg: number; sets: number };
  weekly: { weekStart: string; workouts: number; durationS: number; volumeKg: number; sets: number }[];
  muscles: { muscle: string; sets: number }[];
  days: string[];
  streakWeeks: number;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${url}`, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Brak połączenia z serwerem');
  }
  const data = res.headers.get('content-type')?.includes('application/json') ? await res.json() : null;
  if (!res.ok) throw new ApiError(res.status, data?.error ?? `Błąd ${res.status}`);
  return data as T;
}

export const api = {
  me: () => request<User>('GET', '/auth/me'),
  login: (email: string, password: string) => request<User>('POST', '/auth/login', { email, password }),
  register: (email: string, password: string, displayName: string) => request<User>('POST', '/auth/register', { email, password, displayName }),
  logout: () => request<{ ok: true }>('POST', '/auth/logout'),
  updateMe: (patch: Partial<Pick<User, 'displayName' | 'defaultRestSeconds'>>) => request<User>('PATCH', '/me', patch),

  exercises: () => request<Exercise[]>('GET', '/exercises'),
  exercise: (id: string) => request<ExerciseHistory>('GET', `/exercises/${id}`),
  createExercise: (e: Pick<Exercise, 'name' | 'muscleGroup' | 'equipment' | 'type'>) => request<Exercise>('POST', '/exercises', e),
  updateExercise: (id: string, e: Pick<Exercise, 'name' | 'muscleGroup' | 'equipment' | 'type'>) => request<Exercise>('PUT', `/exercises/${id}`, e),
  deleteExercise: (id: string) => request<{ ok: true }>('DELETE', `/exercises/${id}`),
  previous: (ids: string[]) => request<Record<string, SetValues[]>>('GET', `/exercises/previous?ids=${ids.join(',')}`),

  routines: () => request<Routine[]>('GET', '/routines'),
  routine: (id: string) => request<Routine>('GET', `/routines/${id}`),
  createRoutine: (r: RoutineInput) => request<Routine>('POST', '/routines', r),
  updateRoutine: (id: string, r: RoutineInput) => request<Routine>('PUT', `/routines/${id}`, r),
  deleteRoutine: (id: string) => request<{ ok: true }>('DELETE', `/routines/${id}`),

  workouts: (before?: string) => request<{ items: Workout[]; nextBefore: string | null }>('GET', `/workouts${before ? `?before=${encodeURIComponent(before)}` : ''}`),
  workout: (id: string) => request<Workout>('GET', `/workouts/${id}`),
  createWorkout: (w: WorkoutInput) => request<Workout>('POST', '/workouts', w),
  updateWorkout: (id: string, w: WorkoutInput) => request<Workout>('PUT', `/workouts/${id}`, w),
  deleteWorkout: (id: string) => request<{ ok: true }>('DELETE', `/workouts/${id}`),

  stats: (weeks = 12) => request<Stats>('GET', `/stats?weeks=${weeks}&tzOffset=${new Date().getTimezoneOffset()}`),
};
