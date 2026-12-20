import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  real,
  boolean,
  jsonb,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

import type { ExerciseContent } from './content/types.js';

export type ExerciseType = 'weight_reps' | 'reps_only' | 'weighted_bodyweight' | 'duration' | 'distance_duration';
export type SetType = 'normal' | 'warmup' | 'drop' | 'failure';

export interface TrainingProfile {
  goal: 'strength' | 'muscle' | 'fat_loss' | 'general';
  experience: 'beginner' | 'intermediate' | 'advanced';
  daysPerWeek: number;
  sessionMinutes: number;
  equipment: 'gym' | 'dumbbells' | 'bodyweight';
  pullupBar: boolean;
  limitations: ('knees' | 'lower_back' | 'shoulders')[];
  priorities: string[];
  /** set when the user finished or skipped onboarding */
  completedAt: string;
  skipped?: boolean;
}

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    displayName: text('display_name').notNull(),
    defaultRestSeconds: integer('default_rest_seconds').notNull().default(90),
    /** Current body weight: part of the load in pull-ups, dips… (null = not given yet) */
    bodyweightKg: real('bodyweight_kg'),
    bodyweightAt: timestamp('bodyweight_at', { withTimezone: true }),
    /** Answers from the onboarding questionnaire; null until completed or skipped. */
    profile: jsonb('profile').$type<TrainingProfile>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    /** błędne hasła z rzędu (zerowane po udanym logowaniu) */
    failedLogins: integer('failed_logins').notNull().default(0),
    /** konto zablokowane do tej chwili (null = nie) */
    lockUntil: timestamp('lock_until', { withTimezone: true }),
    /** ile blokad z rzędu — każda kolejna 2× dłuższa */
    lockCount: integer('lock_count').notNull().default(0),
  },
  (t) => [uniqueIndex('users_email_idx').on(t.email)],
);

/** Klucz publiczny urządzenia (ECDSA P-256) przypięty do sesji. */
export interface DeviceKey {
  kty: 'EC';
  crv: 'P-256';
  x: string;
  y: string;
}

export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(), // sha256 hash of the cookie token
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    /** JWK klucza urządzenia; sesja bez klucza nie przechodzi kontroli podpisu */
    deviceKey: jsonb('device_key').$type<DeviceKey>(),
    /** User-Agent (≤ 120 znaków) */
    userAgent: text('user_agent'),
    lastSeen: timestamp('last_seen', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('sessions_user_idx').on(t.userId), index('sessions_expires_idx').on(t.expiresAt)],
);

/** Zaproszenia od admina (w bazie tylko SHA-256 tokenu). */
export const invites = pgTable('invites', {
  hash: text('hash').primaryKey(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  note: text('note').notNull().default(''),
});

/** Jednorazowe linki do ustawienia nowego hasła (w bazie tylko SHA-256 tokenu). */
export const passwordResets = pgTable(
  'password_resets',
  {
    hash: text('hash').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
  },
  (t) => [index('password_resets_user_idx').on(t.userId)],
);

/** Dziennik zdarzeń bezpieczeństwa — bez haseł, tokenów i adresów IP; czyszczony po 365 dniach. */
export const dziennik = pgTable(
  'dziennik',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    kiedy: timestamp('kiedy', { withTimezone: true }).notNull().defaultNow(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    akcja: text('akcja').notNull(),
    szczegoly: text('szczegoly').notNull().default(''),
  },
  (t) => [index('dziennik_kiedy_idx').on(t.kiedy), index('dziennik_user_idx').on(t.userId)],
);

/** userId = null → built-in exercise visible to everyone. */
export const exercises = pgTable(
  'exercises',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    slug: text('slug'),
    name: text('name').notNull(),
    muscleGroup: text('muscle_group').notNull(),
    secondaryMuscles: jsonb('secondary_muscles').$type<string[]>().notNull().default([]),
    equipment: text('equipment').notNull(),
    type: text('type').$type<ExerciseType>().notNull().default('weight_reps'),
    /** How-to for built-in exercises: steps, common mistakes, tips. */
    content: jsonb('content').$type<ExerciseContent>(),
    /** Free-text description for custom exercises. */
    description: text('description').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('exercises_user_idx').on(t.userId), uniqueIndex('exercises_slug_idx').on(t.slug)],
);

export interface RoutineSet {
  type: SetType;
  weightKg: number | null;
  reps: number | null;
  /** upper end of a rep range ("8–12"); null for a single target */
  repsMax?: number | null;
  durationS: number | null;
  distanceM: number | null;
}

export const routines = pgTable(
  'routines',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    notes: text('notes').notNull().default(''),
    /** Name of the generated plan this routine belongs to (null for hand-made routines). */
    program: text('program'),
    position: integer('position').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('routines_user_idx').on(t.userId)],
);

export const routineExercises = pgTable(
  'routine_exercises',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    routineId: uuid('routine_id')
      .notNull()
      .references(() => routines.id, { onDelete: 'cascade' }),
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    restSeconds: integer('rest_seconds'),
    notes: text('notes').notNull().default(''),
    supersetGroup: integer('superset_group'),
    sets: jsonb('sets').$type<RoutineSet[]>().notNull().default([]),
  },
  (t) => [index('routine_exercises_routine_idx').on(t.routineId)],
);

export const workouts = pgTable(
  'workouts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    routineId: uuid('routine_id').references(() => routines.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    notes: text('notes').notNull().default(''),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    endedAt: timestamp('ended_at', { withTimezone: true }).notNull(),
    /** Body weight on that day, so that later changes do not rewrite old results. */
    bodyweightKg: real('bodyweight_kg'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('workouts_user_started_idx').on(t.userId, t.startedAt)],
);

export const workoutExercises = pgTable(
  'workout_exercises',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workoutId: uuid('workout_id')
      .notNull()
      .references(() => workouts.id, { onDelete: 'cascade' }),
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    notes: text('notes').notNull().default(''),
    supersetGroup: integer('superset_group'),
  },
  (t) => [index('workout_exercises_workout_idx').on(t.workoutId), index('workout_exercises_exercise_idx').on(t.exerciseId)],
);

export const workoutSets = pgTable(
  'workout_sets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workoutExerciseId: uuid('workout_exercise_id')
      .notNull()
      .references(() => workoutExercises.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    type: text('type').$type<SetType>().notNull().default('normal'),
    weightKg: real('weight_kg'),
    reps: integer('reps'),
    durationS: integer('duration_s'),
    distanceM: real('distance_m'),
    rpe: real('rpe'),
    completed: boolean('completed').notNull().default(true),
  },
  (t) => [index('workout_sets_we_idx').on(t.workoutExerciseId)],
);

export type Provider = 'strava' | 'whoop' | 'dropbox';

export interface IntegrationSettings {
  /** Strava: wysyłaj każdy zakończony trening */
  autoUpload?: boolean;
  /** strefa czasowa urządzenia (IANA), do lokalnej godziny startu aktywności w Stravie */
  timeZone?: string;
}

/** Połączone konta zewnętrzne (OAuth). Tokeny zaszyfrowane (AES-256-GCM, klucz z PASSWORD_PEPPER). */
export const integrations = pgTable(
  'integrations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: text('provider').$type<Provider>().notNull(),
    externalId: text('external_id').notNull().default(''),
    scope: text('scope').notNull().default(''),
    accessToken: text('access_token').notNull(),
    refreshToken: text('refresh_token').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    settings: jsonb('settings').$type<IntegrationSettings>().notNull().default({}),
    lastError: text('last_error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('integrations_user_provider_idx').on(t.userId, t.provider)],
);

/** Jednorazowe parametry state OAuth (w bazie tylko SHA-256), ważne 10 minut. */
export const oauthStates = pgTable(
  'oauth_states',
  {
    hash: text('hash').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: text('provider').$type<Provider>().notNull(),
    settings: jsonb('settings').$type<IntegrationSettings>().notNull().default({}),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('oauth_states_expires_idx').on(t.expiresAt)],
);

/** Trening wysłany do zewnętrznej usługi (np. aktywność w Stravie). */
export const workoutExports = pgTable(
  'workout_exports',
  {
    workoutId: uuid('workout_id')
      .notNull()
      .references(() => workouts.id, { onDelete: 'cascade' }),
    provider: text('provider').$type<Provider>().notNull(),
    status: text('status').$type<'pending' | 'ok' | 'error'>().notNull(),
    externalId: text('external_id'),
    error: text('error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('workout_exports_workout_provider_idx').on(t.workoutId, t.provider)],
);
