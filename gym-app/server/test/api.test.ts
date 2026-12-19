import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { seedExercises } from '../src/app.js';
import { computeRecords, estimate1RM, type SetLike } from '../src/lib/records.js';
import { Client, newApp } from './pomocnik.js';

let ctx: Awaited<ReturnType<typeof newApp>>;
let client: Client;

before(async () => {
  ctx = await newApp();
  await seedExercises(ctx.db); // idempotent
  client = new Client(ctx.app);
});
after(async () => {
  await ctx.app.close();
  await ctx.handle.close();
});

const call = (method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH', url: string, payload?: unknown) => client.call(method, url, payload);

test('records: first session sets no record, later improvements do', () => {
  const s = (id: string, workoutId: string, weightKg: number, reps: number, type: SetLike['type'] = 'normal'): SetLike => ({
    id, workoutId, exerciseId: 'bench', exerciseType: 'weight_reps', type, weightKg, reps, durationS: null, distanceM: null, completed: true,
  });
  const recs = computeRecords([
    s('a1', 'w1', 60, 10), s('a2', 'w1', 70, 5),
    s('b0', 'w2', 100, 1, 'warmup'), s('b1', 'w2', 72.5, 5), s('b2', 'w2', 75, 3),
    s('c1', 'w3', 60, 12),
  ]);
  assert.equal(recs.get('a1'), undefined);
  assert.equal(recs.get('a2'), undefined);
  assert.equal(recs.get('b0'), undefined, 'warm-up never counts');
  assert.deepEqual(recs.get('b1'), ['e1rm']); // 72.5×5 → e1RM 84.6 beats 75×3 (82.5)
  assert.deepEqual(recs.get('b2'), ['weight']);
  assert.deepEqual(recs.get('c1')?.sort(), ['reps', 'set_volume']);
  assert.ok(Math.abs(estimate1RM(100, 5) - 116.67) < 0.01);
});

test('auth: register, me, login, wrong password', async () => {
  assert.equal((await call('GET', '/api/workouts')).status, 401);
  const reg = await client.register({ email: 'Ala@Example.com', password: 'tajnehaslo', displayName: 'Ala' });
  assert.equal(reg.status, 200, JSON.stringify(reg.body));
  assert.equal(reg.body.email, 'ala@example.com');
  const me = await call('GET', '/api/auth/me');
  assert.equal(me.body.displayName, 'Ala');
  assert.deepEqual(Object.keys(me.body.bezpieczenstwo).sort(), ['nieudaneProby', 'noweUrzadzenia']);
  const myCookie = client.cookie;
  const dup = await new Client(ctx.app).register({ email: 'ala@example.com', password: 'tajnehaslo', displayName: 'X' });
  assert.equal(dup.status, 400);
  assert.equal(dup.body.error, 'Nie można utworzyć konta z tymi danymi');
  const wrong = await new Client(ctx.app).login('ala@example.com', 'zlehaslo1');
  assert.equal(wrong.status, 401);
  assert.equal(wrong.body.error, 'Nieprawidłowy login lub hasło');
  assert.equal((await client.login('ala@example.com', 'tajnehaslo')).status, 200);
  assert.notEqual(client.cookie, myCookie, 'nowa sesja przy każdym logowaniu');
  assert.equal((await call('GET', '/api/auth/me')).status, 200);
});

test('routines, workouts, previous sets, history and stats', async () => {
  const exercises = (await call('GET', '/api/exercises')).body as { id: string; name: string }[];
  assert.ok(exercises.length > 70);
  const bench = exercises.find((e) => e.name === 'Wyciskanie sztangi leżąc')!;
  const squat = exercises.find((e) => e.name === 'Przysiad ze sztangą')!;

  const custom = await call('POST', '/api/exercises', { name: 'Moje ćwiczenie', muscleGroup: 'chest', equipment: 'machine' });
  assert.equal(custom.status, 200);
  assert.equal(custom.body.custom, true);

  const routine = await call('POST', '/api/routines', {
    name: 'Push A',
    exercises: [{ exerciseId: bench.id, restSeconds: 120, sets: [{ weightKg: 60, reps: 8 }, { weightKg: 60, reps: 8 }] }],
  });
  assert.equal(routine.status, 200);
  assert.equal(routine.body.exercises[0].sets.length, 2);
  const updated = await call('PUT', `/api/routines/${routine.body.id}`, { ...routine.body, name: 'Push B', exercises: [{ exerciseId: squat.id, sets: [] }] });
  assert.equal(updated.body.name, 'Push B');
  assert.equal(updated.body.exercises[0].name, 'Przysiad ze sztangą');

  const day = (n: number) => new Date(Date.UTC(2026, 11, 1 + n, 17)).toISOString();
  const end = (n: number) => new Date(Date.UTC(2026, 11, 1 + n, 18)).toISOString();
  const w1 = await call('POST', '/api/workouts', {
    name: 'Klatka', startedAt: day(0), endedAt: end(0),
    exercises: [{ exerciseId: bench.id, sets: [{ type: 'warmup', weightKg: 40, reps: 10 }, { weightKg: 60, reps: 8 }, { weightKg: 60, reps: 8 }] }],
  });
  assert.equal(w1.status, 200, JSON.stringify(w1.body));
  assert.equal(w1.body.volumeKg, 960);
  assert.equal(w1.body.prCount, 0);
  assert.equal(w1.body.durationS, 3600);

  const w2 = await call('POST', '/api/workouts', {
    name: 'Klatka 2', startedAt: day(3), endedAt: end(3),
    exercises: [{ exerciseId: bench.id, sets: [{ weightKg: 65, reps: 8 }] }, { exerciseId: squat.id, sets: [{ weightKg: 100, reps: 5 }] }],
  });
  assert.equal(w2.body.prCount, 3); // weight, e1rm, set_volume on bench; squat is first time

  const prev = await call('GET', `/api/exercises/previous?ids=${bench.id},${squat.id}`);
  assert.equal(prev.body[bench.id][0].weightKg, 65);
  assert.equal(prev.body[squat.id][0].reps, 5);

  const best = await call('GET', `/api/exercises/records?ids=${bench.id},${custom.body.id},zle-id`);
  assert.deepEqual(Object.keys(best.body), [bench.id]); // never done → no entry
  assert.equal(best.body[bench.id].weight, 65);
  assert.equal(best.body[bench.id].reps, 8); // the warm-up's 10 reps do not count
  assert.deepEqual((await call('GET', '/api/exercises/records')).body, {});

  const hist = await call('GET', `/api/exercises/${bench.id}`);
  assert.equal(hist.body.sessions.length, 2);
  assert.equal(hist.body.records.weight.value, 65);
  assert.equal(hist.body.records.session_volume.value, 960);

  const list = await call('GET', '/api/workouts?limit=1');
  assert.equal(list.body.items.length, 1);
  assert.equal(list.body.items[0].name, 'Klatka 2');
  assert.ok(list.body.nextBefore);
  const page2 = await call('GET', `/api/workouts?limit=1&before=${encodeURIComponent(list.body.nextBefore)}`);
  assert.equal(page2.body.items[0].name, 'Klatka');
  assert.equal(page2.body.nextBefore, null);

  const edited = await call('PUT', `/api/workouts/${w1.body.id}`, { ...w1.body, name: 'Klatka (edyt.)', exercises: [{ exerciseId: bench.id, sets: [{ weightKg: 70, reps: 8 }] }] });
  assert.equal(edited.body.name, 'Klatka (edyt.)');
  assert.equal((await call('GET', `/api/workouts/${w2.body.id}`)).body.prCount, 0, 'w2 no longer beats w1');

  const stats = await call('GET', '/api/stats?weeks=4&tzOffset=-60');
  assert.equal(stats.body.totals.workouts, 2);
  assert.equal(stats.body.days.length, 2);
  assert.ok(stats.body.muscles.length >= 0);

  // another user cannot see or touch these
  const me = client;
  client = new Client(ctx.app);
  assert.equal((await client.register({ email: 'ola@example.com', password: 'tajnehaslo', displayName: 'Ola' })).status, 200);
  assert.equal((await call('GET', `/api/workouts/${w1.body.id}`)).status, 404);
  assert.equal((await call('DELETE', `/api/routines/${routine.body.id}`)).status, 404);
  assert.equal((await call('POST', '/api/workouts', { name: 'x', startedAt: day(0), endedAt: end(0), exercises: [{ exerciseId: custom.body.id, sets: [] }] })).status, 400);
  assert.equal((await call('GET', '/api/workouts')).body.items.length, 0);
  client = me;

  assert.equal((await call('DELETE', `/api/workouts/${w1.body.id}`)).status, 200);

  // exercise detail carries the how-to text
  assert.ok((await call('GET', `/api/exercises/${bench.id}`)).body.exercise.content.steps.length >= 4);

  // onboarding: preview, apply (creates a plan), re-apply replaces only generated routines
  const answers = { goal: 'muscle', experience: 'beginner', daysPerWeek: 3, sessionMinutes: 45, equipment: 'dumbbells', limitations: ['knees'] };
  const preview = await call('POST', '/api/onboarding/preview', answers);
  assert.equal(preview.status, 200);
  assert.equal(preview.body.routines.length, 3);
  const applied = await call('POST', '/api/onboarding/apply', answers);
  assert.equal(applied.status, 200, JSON.stringify(applied.body));
  assert.equal(applied.body.user.profile.daysPerWeek, 3);
  assert.equal(applied.body.routines.filter((r: { program: string | null }) => r.program).length, 3);
  const handMade = applied.body.routines.filter((r: { program: string | null }) => !r.program).length;
  const again = await call('POST', '/api/onboarding/apply', { ...answers, daysPerWeek: 2 });
  assert.equal(again.body.routines.filter((r: { program: string | null }) => r.program).length, 2);
  assert.equal(again.body.routines.filter((r: { program: string | null }) => !r.program).length, handMade);
  const gen = again.body.routines.find((r: { program: string | null }) => r.program);
  assert.ok(gen.exercises.every((e: { sets: { reps: number | null; repsMax?: number | null }[] }) => e.sets.every((s) => s.durationS != null || (s.reps! < s.repsMax!))));

  // plan language: English texts on request, Polish unchanged by default, language never stored in the profile
  const plDefault = (await call('POST', '/api/onboarding/preview', { ...answers, daysPerWeek: 4 })).body;
  const plExplicit = (await call('POST', '/api/onboarding/preview', { ...answers, daysPerWeek: 4, jezyk: 'pl' })).body;
  assert.deepEqual(plExplicit, plDefault);
  assert.deepEqual(plDefault.routines.map((r: { name: string }) => r.name), ['Góra A', 'Dół A', 'Góra B', 'Dół B']);
  assert.equal(plDefault.summary, 'Cel: budowa mięśni. Góra / Dół 4× w tygodniu, ok. 45 min na trening.');
  const en = (await call('POST', '/api/onboarding/preview', { ...answers, daysPerWeek: 4, jezyk: 'en' })).body;
  assert.deepEqual(en.routines.map((r: { name: string }) => r.name), ['Upper A', 'Lower A', 'Upper B', 'Lower B']);
  assert.equal(en.name, 'Upper / Lower 4× a week · 45 min');
  assert.equal(en.summary, 'Goal: muscle gain. Upper / Lower 4× a week, about 45 min per workout.');
  assert.match(en.routines[0].notes, /^Warm-up:/);
  assert.deepEqual(en.routines.map((r: { exercises: { slug: string }[] }) => r.exercises.map((e) => e.slug)), plDefault.routines.map((r: { exercises: { slug: string }[] }) => r.exercises.map((e) => e.slug)));
  assert.equal((await call('POST', '/api/onboarding/preview', { ...answers, jezyk: 'de' })).status, 400);
  const enApplied = await call('POST', '/api/onboarding/apply', { ...answers, daysPerWeek: 2, jezyk: 'en' });
  assert.equal(enApplied.status, 200, JSON.stringify(enApplied.body));
  assert.ok(!('jezyk' in enApplied.body.user.profile), 'język nie trafia do profilu');
  assert.deepEqual(enApplied.body.routines.filter((r: { program: string | null }) => r.program).map((r: { name: string }) => r.name), ['Full Body A', 'Full Body B']);
  assert.equal((await call('POST', '/api/auth/logout')).status, 200);
  assert.equal(client.cookie, '', 'ciasteczko usunięte');
  assert.equal((await call('GET', '/api/workouts')).status, 401);
});
