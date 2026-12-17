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
    /** Answers from the onboarding questionnaire; null until completed or skipped. */
    profile: jsonb('profile').$type<TrainingProfile>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('users_email_idx').on(t.email)],
);

export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(), // sha256 hash of the cookie token
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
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
