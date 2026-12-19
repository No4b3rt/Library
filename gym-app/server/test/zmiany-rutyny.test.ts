import { test } from 'node:test';
import assert from 'node:assert/strict';
import { routineChanges, updatedRoutine, type SessionExercise } from '../../web/src/lib/routineChanges.ts';

type Rutyna = Parameters<typeof updatedRoutine>[1];
type Cwiczenie = Rutyna['exercises'][number];
type Seria = Cwiczenie['sets'][number];
const cel = (o: Partial<Seria> = {}): Seria => ({ type: 'normal', weightKg: 20, reps: 8, repsMax: 12, durationS: null, distanceM: null, ...o });
const cw = (id: string, o: Partial<Cwiczenie> = {}): Cwiczenie => ({
  exerciseId: id, slug: null, name: id.toUpperCase(), muscleGroup: 'chest', secondaryMuscles: [], equipment: 'barbell', type: 'weight_reps',
  restSeconds: null, notes: `notatka ${id}`, supersetGroup: null, sets: [cel(), cel(), cel()], ...o,
});
const rutyna = (...exercises: Cwiczenie[]): Rutyna => ({ name: 'Push', notes: 'opis', exercises });
/** trening tak, jak startuje z rutyny */
const start = (r: Rutyna): SessionExercise[] => r.exercises.map((e) => ({
  exerciseId: e.exerciseId, plannedId: e.exerciseId, name: e.name, type: e.type, restSeconds: e.restSeconds, supersetGroup: e.supersetGroup,
  sets: (e.sets.length ? e.sets : [null]).map((target) => ({ type: target?.type ?? 'normal', target, weightKg: null })),
}));
const nowe = (id: string, o: Partial<SessionExercise> = {}): SessionExercise => ({ exerciseId: id, name: id.toUpperCase(), type: 'weight_reps', restSeconds: 90, supersetGroup: null, sets: [{ type: 'normal', target: null, weightKg: 15 }], ...o });
const zamien = (e: SessionExercise, id: string): SessionExercise => ({ ...e, exerciseId: id, name: id.toUpperCase(), sets: e.sets.map((s) => ({ ...s, target: null, weightKg: 30 })) });

test('zmiany rutyny: sam trening (ciężary, seria do upadku, domyślna przerwa) to nie zmiana', () => {
  const r = rutyna(cw('a'), cw('b', { sets: [] }), cw('c', { supersetGroup: 5 }), cw('d', { supersetGroup: 5 }));
  const s = start(r);
  s[0].sets[2] = { ...s[0].sets[2], type: 'failure', weightKg: 55 };
  s[0].restSeconds = 90;
  assert.deepEqual(routineChanges(s, r.exercises, 90), []);
});

test('zmiany rutyny: dodane, usunięte, zamienione, serie, przerwa', () => {
  const r = rutyna(cw('a'), cw('b'), cw('c'));
  const [a, b] = start(r);
  a.sets.push({ ...a.sets[2] });
  a.restSeconds = 120;
  assert.deepEqual(routineChanges([a, zamien(b, 'x'), nowe('n')], r.exercises, 90), [
    { kind: 'sets', name: 'A', from: 3, to: 4 },
    { kind: 'rest', name: 'A', from: 90, to: 120 },
    { kind: 'replaced', from: 'B', to: 'X' },
    { kind: 'added', name: 'N' },
    { kind: 'removed', name: 'C' },
  ]);
});

test('zmiany rutyny: kolejność, superserie i rodzaj serii', () => {
  const r = rutyna(cw('a'), cw('b'), cw('c'));
  const [a, b, c] = start(r);
  assert.deepEqual(routineChanges([b, a, c], r.exercises, 90), [{ kind: 'order' }]);
  assert.deepEqual(routineChanges([{ ...a, supersetGroup: 1 }, { ...b, supersetGroup: 1 }, c], r.exercises, 90), [{ kind: 'supersets' }]);
  assert.deepEqual(routineChanges([{ ...a, sets: a.sets.map((s, i) => (i ? s : { ...s, type: 'warmup' as const })) }, b, c], r.exercises, 90), [{ kind: 'setTypes', name: 'A' }]);
});

test('zmiany rutyny: zamiana na ćwiczenie, które jest już dalej w rutynie', () => {
  const r = rutyna(cw('a'), cw('b'));
  const [a, b] = start(r);
  assert.deepEqual(routineChanges([zamien(a, 'b'), b], r.exercises, 90), [{ kind: 'replaced', from: 'A', to: 'B' }]);
});

test('zapis do rutyny: zakresy powtórzeń i notatki zostają, po zapisie nie ma już różnic', () => {
  const r = rutyna(cw('a', { restSeconds: 60 }), cw('b'), cw('c'));
  const [a, b] = start(r);
  a.sets.push({ ...a.sets[2] });
  const sesja = [a, zamien(b, 'x'), nowe('n')];
  const nowa = updatedRoutine(sesja, r, 90);
  assert.equal(nowa.name, 'Push');
  assert.equal(nowa.notes, 'opis');
  assert.deepEqual(nowa.exercises.map((e) => [e.exerciseId, e.restSeconds, e.notes, e.sets.length]), [['a', 60, 'notatka a', 4], ['x', null, '', 3], ['n', null, '', 1]]);
  assert.deepEqual(nowa.exercises[0].sets[3], cel());
  assert.deepEqual(nowa.exercises[1].sets[0], cel({ weightKg: 30 })); // zakres po starym ćwiczeniu, ciężar z dziś
  assert.deepEqual(nowa.exercises[2].sets[0], cel({ weightKg: 15, reps: null, repsMax: null }));
  const zapisana = nowa.exercises.map((e) => cw(e.exerciseId, e));
  assert.deepEqual(routineChanges(sesja.map((e) => ({ ...e, plannedId: e.exerciseId })), zapisana, 90), []);
});
