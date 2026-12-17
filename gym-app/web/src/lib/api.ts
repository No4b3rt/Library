export type ExerciseType = 'weight_reps' | 'reps_only' | 'weighted_bodyweight' | 'duration' | 'distance_duration';
export type SetType = 'normal' | 'warmup' | 'drop' | 'failure';
export type RecordKind = 'weight' | 'e1rm' | 'set_volume' | 'reps' | 'duration' | 'distance';

export interface User {
  id: string;
  email: string;
  displayName: string;
  defaultRestSeconds: number;
  createdAt: string;
  profile: TrainingProfile | null;
}

export type Goal = 'strength' | 'muscle' | 'fat_loss' | 'general';
export type Experience = 'beginner' | 'intermediate' | 'advanced';
export type Equipment = 'gym' | 'dumbbells' | 'bodyweight';
export type Limitation = 'knees' | 'lower_back' | 'shoulders';
export type Priority = 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'glutes' | 'abs';

export interface ProfileAnswers {
  goal: Goal;
  experience: Experience;
  daysPerWeek: number;
  sessionMinutes: number;
  equipment: Equipment;
  pullupBar: boolean;
  limitations: Limitation[];
  priorities: Priority[];
}

export interface TrainingProfile extends ProfileAnswers {
  completedAt: string;
  skipped?: boolean;
}

export interface PlannedRoutine {
  key: string;
  name: string;
  notes: string;
  estimatedMinutes: number;
  exercises: { slug: string; name: string; restSeconds: number; sets: SetValues[] }[];
}

export interface Program {
  name: string;
  summary: string;
  routines: PlannedRoutine[];
}

export interface ExerciseContent {
  steps: string[];
  mistakes: string[];
  tips: string[];
}

/** what thumbnails and muscle maps need */
export interface ExerciseLook {
  slug?: string | null;
  muscleGroup: string;
  secondaryMuscles: string[];
  equipment: string;
}

export interface Exercise {
  id: string;
  slug: string | null;
  name: string;
  muscleGroup: string;
  secondaryMuscles: string[];
  equipment: string;
  type: ExerciseType;
  custom: boolean;
  timesPerformed?: number;
  lastPerformedAt?: string | null;
}

export interface ExerciseDetail extends Exercise {
  content: ExerciseContent | null;
  description: string;
}

export interface SetValues {
  type: SetType;
  weightKg: number | null;
  reps: number | null;
  /** upper end of a rep range in templates ("8–12") */
  repsMax?: number | null;
  durationS: number | null;
  distanceM: number | null;
}

export interface RoutineExercise {
  exerciseId: string;
  slug: string | null;
  name: string;
  muscleGroup: string;
  secondaryMuscles: string[];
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
  program: string | null;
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
    slug: string | null;
    name: string;
    muscleGroup: string;
    secondaryMuscles: string[];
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
  exercise: ExerciseDetail;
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

export type ExerciseInput = Pick<ExerciseDetail, 'name' | 'muscleGroup' | 'equipment' | 'type' | 'secondaryMuscles' | 'description'>;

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
  createExercise: (e: ExerciseInput) => request<ExerciseDetail>('POST', '/exercises', e),
  updateExercise: (id: string, e: ExerciseInput) => request<ExerciseDetail>('PUT', `/exercises/${id}`, e),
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

  onboardingPreview: (a: ProfileAnswers) => request<Program>('POST', '/onboarding/preview', a),
  onboardingApply: (a: ProfileAnswers, replacePrevious = true) => request<{ user: User; routines: Routine[] }>('POST', '/onboarding/apply', { ...a, replacePrevious }),
  onboardingSkip: () => request<User>('POST', '/onboarding/skip'),

  stats: (weeks = 12) => request<Stats>('GET', `/stats?weeks=${weeks}&tzOffset=${new Date().getTimezoneOffset()}`),
};
