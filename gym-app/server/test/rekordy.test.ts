import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeRecords, recordValues as serwer, type SetLike } from '../src/lib/records.js';
import { newRecords, recordValues, todaysRecords, type BestValues } from '../../web/src/lib/liveRecords.ts';

type Seria = Parameters<typeof recordValues>[1];
const s = (weightKg: number | null, reps: number | null, type: Seria['type'] = 'normal'): Seria => ({ type, weightKg, reps, durationS: null, distanceM: null });
const naj = (sety: Seria[]): BestValues => {
  const b: BestValues = {};
  for (const x of sety) for (const [k, v] of Object.entries(recordValues('weight_reps', x)) as [keyof BestValues, number][]) if (v > 0) b[k] = Math.max(b[k] ?? 0, v);
  return b;
};

test('rekordy na żywo: te same wartości co na serwerze', () => {
  for (const exerciseType of ['weight_reps', 'weighted_bodyweight', 'reps_only', 'duration', 'distance_duration'] as const) {
    for (const x of [s(60, 8), s(100, 1), s(20, 25), s(0, 12), s(50, 0), { ...s(null, null), durationS: 90, distanceM: 1200 }]) {
      assert.deepEqual(recordValues(exerciseType, x), serwer({ exerciseType, ...x }));
    }
  }
});

test('rekordy na żywo: oznaczenia takie, jakie serwer da po zapisaniu treningu', () => {
  const kiedys = [s(60, 8), s(50, 12)];
  const dzis = [s(90, 3, 'warmup'), s(62.5, 8), s(65, 6), s(65, 6), s(40, 15)];
  const row = (workoutId: string) => (x: Seria, i: number): SetLike => ({ id: `${workoutId}${i}`, workoutId, exerciseId: 'e', exerciseType: 'weight_reps', completed: true, ...x });
  const oczekiwane = computeRecords([...kiedys.map(row('a')), ...dzis.map(row('b'))]);
  const zywe = todaysRecords('weight_reps', dzis.map((values, i) => ({ id: `b${i}`, values })), naj(kiedys));
  const posortowane = (m: Map<string, string[]>) => [...m].map(([k, v]) => [k, [...v].sort()]).sort();
  assert.deepEqual(posortowane(zywe), posortowane(oczekiwane));
  assert.ok(zywe.get('b2')?.includes('weight'));
});

test('rekordy na żywo: powiadomienie po serii', () => {
  const best = naj([s(60, 8)]);
  assert.deepEqual(newRecords('weight_reps', s(62.5, 6), [], best), [{ kind: 'weight', value: 62.5, before: 60 }]);
  assert.deepEqual(newRecords('weight_reps', s(62.5, 6), [s(62.5, 6)], best), []); // drugi raz to samo
  assert.deepEqual(newRecords('weight_reps', s(65, 5), [s(62.5, 6)], best).map((r) => [r.kind, r.before]), [['weight', 62.5]]);
  assert.deepEqual(newRecords('weight_reps', s(80, 3, 'warmup'), [], best), []);
  assert.deepEqual(newRecords('weight_reps', s(62.5, 6), [], undefined), []); // pierwszy raz w życiu
});
