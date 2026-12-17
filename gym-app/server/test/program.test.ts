import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateProgram, isAvailable, type ProfileAnswers } from '../src/lib/program.js';
import { exerciseLibrary } from '../src/db/exercise-library.js';

const base: ProfileAnswers = { goal: 'muscle', experience: 'intermediate', daysPerWeek: 4, sessionMinutes: 60, equipment: 'gym', pullupBar: false, limitations: [], priorities: [] };
const bySlug = new Map(exerciseLibrary.map((e) => [e.slug, e]));

test('every combination yields a usable plan that respects equipment, limitations and time', () => {
  for (const equipment of ['gym', 'dumbbells', 'bodyweight'] as const)
    for (const days of [2, 3, 4, 5, 6])
      for (const minutes of [30, 45, 60, 90])
        for (const limitations of [[], ['knees'], ['lower_back', 'shoulders'], ['knees', 'lower_back', 'shoulders']] as ProfileAnswers['limitations'][])
          for (const goal of ['strength', 'muscle', 'fat_loss', 'general'] as const) {
            const a = { ...base, equipment, daysPerWeek: days, sessionMinutes: minutes, limitations, goal };
            const p = generateProgram(a);
            assert.equal(p.routines.length, days);
            for (const r of p.routines) {
              assert.ok(r.exercises.length >= 3, `${equipment}/${days}/${minutes}/${limitations} ${r.name}: ${r.exercises.length} exercises`);
              assert.equal(new Set(r.exercises.map((e) => e.slug)).size, r.exercises.length, 'no duplicates in a session');
              for (const e of r.exercises) {
                assert.ok(bySlug.has(e.slug));
                assert.ok(isAvailable(e.slug, a), `${e.slug} not allowed for ${equipment} ${limitations}`);
                for (const s of e.sets) assert.ok(s.reps !== null || s.durationS !== null);
              }
              // only the 3-exercise minimum may exceed the time budget
              if (r.exercises.length > 3) assert.ok(r.estimatedMinutes <= minutes + 1, `${r.name} ${r.estimatedMinutes} > ${minutes}`);
            }
          }
});

test('dose follows the goal; priorities add volume; splits follow days', () => {
  const strength = generateProgram({ ...base, goal: 'strength', daysPerWeek: 3 });
  assert.match(strength.name, /FBW/);
  const first = strength.routines[0].exercises[0];
  assert.deepEqual([first.sets[0].reps, first.sets[0].repsMax, first.restSeconds], [4, 6, 180]);
  assert.match(generateProgram({ ...base, daysPerWeek: 6 }).name, /Push \/ Pull/);
  assert.match(generateProgram({ ...base, daysPerWeek: 3, experience: 'advanced' }).name, /Push \/ Pull/);

  const plain = generateProgram({ ...base, sessionMinutes: 90 });
  const armsFocus = generateProgram({ ...base, sessionMinutes: 90, priorities: ['arms'] });
  const sets = (p: ReturnType<typeof generateProgram>, slug: string) => p.routines[0].exercises.find((e) => e.slug === slug)?.sets.length ?? 0;
  assert.equal(sets(armsFocus, 'bicep-curl-dumbbell'), sets(plain, 'bicep-curl-dumbbell') + 1);
  // more time → more exercises
  assert.ok(generateProgram({ ...base, sessionMinutes: 30 }).routines[0].exercises.length < plain.routines[0].exercises.length);
});

test('home without equipment still gets pulling work when a pull-up bar is available', () => {
  const p = generateProgram({ ...base, equipment: 'bodyweight', pullupBar: true, daysPerWeek: 2 });
  const slugs = p.routines.flatMap((r) => r.exercises.map((e) => e.slug));
  assert.ok(slugs.includes('pull-up') || slugs.includes('inverted-row'), slugs.join(','));
  assert.ok(!slugs.some((s) => bySlug.get(s)!.equipment !== 'bodyweight' && bySlug.get(s)!.equipment !== 'none'));
});
