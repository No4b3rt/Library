import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adviseSets, alignPrevious, fillFor, loadForReps, type PlannedSet } from '../../web/src/lib/progression.ts';

type Seria = Parameters<typeof alignPrevious>[1][number];
const s = (weightKg: number | null, reps: number | null, repsMax: number | null = null, type: Seria['type'] = 'normal'): Seria => ({ type, weightKg, reps, repsMax, durationS: null, distanceM: null });
/** serie rutyny z zakresem 8–12 */
const plan = (n: number, min = 8, max: number | null = 12): PlannedSet[] => Array.from({ length: n }, () => ({ type: 'normal', target: s(20, min, max) }));
const skrot = (a: ReturnType<typeof adviseSets>) => a.map((x) => x && `${x.weight}/${x.reps}/${x.goal}`);

test('progresja: każda seria oceniana osobno — góra zakresu, środek, poniżej', () => {
  assert.deepEqual(skrot(adviseSets('weight_reps', plan(3), [s(50, 12), s(50, 11), s(50, 7)])), ['up/down/8', 'same/up/12', 'down/up/8']);
});

test('progresja: 6 powtórzeń przy zakresie 8–12 → zejście o ok. 5 %', () => {
  const [a] = adviseSets('weight_reps', plan(1), [s(50, 6)]);
  assert.equal(a?.weight, 'down');
  assert.equal(a?.weightHint, 47);
  assert.equal(loadForReps(100, 6, 8), 94.5);
});

test('progresja: brak historii, rozgrzewka i drop set bez podpowiedzi; rozgrzewka nie przesuwa serii', () => {
  assert.deepEqual(skrot(adviseSets('weight_reps', plan(2), [])), [null, null]);
  const serie: PlannedSet[] = [{ type: 'warmup', target: s(20, 8, 12, 'warmup') }, ...plan(1), { type: 'drop', target: s(20, 8, 12, 'drop') }];
  assert.deepEqual(skrot(adviseSets('weight_reps', serie, [s(50, 12), s(40, 12)])), [null, 'up/down/8', null]);
  assert.equal(alignPrevious(['warmup', 'normal'], [s(20, 10, null, 'warmup'), s(50, 9)])[1]?.weightKg, 50);
});

test('progresja: dzisiejsza seria zmienia radę dla następnych', () => {
  const dzis = (w: number, r: number): PlannedSet[] => [{ ...plan(1)[0], done: s(w, r) }, ...plan(2)];
  const bylo = [s(50, 10), s(50, 10), s(50, 9)];
  assert.deepEqual(skrot(adviseSets('weight_reps', dzis(50, 6), bylo)), [null, 'down/up/8', 'down/up/8']);
  assert.equal(adviseSets('weight_reps', dzis(50, 6), bylo)[1]?.weightHint, 45); // środek zakresu: ok. −10 %
  assert.deepEqual(skrot(adviseSets('weight_reps', dzis(50, 14), bylo)), [null, 'up/down/8', 'up/down/8']);
  assert.deepEqual(skrot(adviseSets('weight_reps', dzis(50, 10), bylo)), [null, 'same/up/11', 'same/up/10']);
  // za ciężko po dołożeniu: kolejne serie zostają przy poprzednim ciężarze
  assert.deepEqual(skrot(adviseSets('weight_reps', dzis(55, 5), [s(50, 12), s(50, 12), s(50, 12)])), [null, 'same/up/13', 'same/up/13']);
});

test('progresja: stała liczba powtórzeń i ćwiczenia bez ciężaru', () => {
  assert.deepEqual(skrot(adviseSets('weight_reps', plan(2, 5, null), [s(100, 5), s(100, 4)])), ['up/down/5', 'down/up/5']);
  assert.deepEqual(skrot(adviseSets('reps_only', plan(2), [s(null, 9), s(null, 12)])), ['same/up/10', null]);
  assert.deepEqual(skrot(adviseSets('duration', plan(1), [s(null, 9)])), [null]);
  assert.deepEqual(skrot(adviseSets('weighted_bodyweight', plan(1), [s(null, 6)])), ['same/up/8']);
});

test('podpowiedź w polach: ciężar z ostatniego treningu, nie z rutyny', () => {
  const cel = s(11.3, 10, 15);
  assert.equal(fillFor(cel, s(9, 15))?.weightKg, 9);
  assert.equal(fillFor(cel, undefined)?.weightKg, 11.3);
  assert.equal(fillFor(cel, s(9, 15))?.reps, 15); // ten sam ciężar
  assert.equal(fillFor(cel, s(9, 15), 11.3)?.reps, 10); // dołożony ciężar
  assert.equal(fillFor(cel, s(9, 6), 8)?.reps, 10); // zdjęty ciężar
});
