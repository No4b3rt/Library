import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bodyLoad as serwer, recordValues as wartosci, setVolume } from '../src/lib/records.js';
import { bodyLoad, bodyweightOutdated } from '../../web/src/lib/bodyweight.ts';
import { recordValues } from '../../web/src/lib/liveRecords.ts';
import { loadForReps } from '../../web/src/lib/progression.ts';
import { Client, newApp } from './pomocnik.js';

test('masa ciała: te same liczby w apce i na serwerze', () => {
  for (const typ of ['weight_reps', 'reps_only', 'weighted_bodyweight'] as const) {
    for (const slug of ['pull-up', 'back-extension', null]) {
      for (const kg of [82.4, null]) {
        const bodyKg = bodyLoad(typ, slug, kg);
        assert.equal(bodyKg, serwer(typ, slug, kg));
        for (const weightKg of [10, 0, null]) {
          const s = { type: 'normal' as const, weightKg, reps: 8, durationS: null, distanceM: null };
          assert.deepEqual(recordValues(typ, s, bodyKg), wartosci({ exerciseType: typ, bodyKg, ...s }));
        }
      }
    }
  }
  assert.equal(serwer('weighted_bodyweight', 'pull-up', 82.4), 82.4);
  assert.equal(serwer('weighted_bodyweight', 'back-extension', 80), 53.6);
  assert.equal(setVolume({ exerciseType: 'weighted_bodyweight', bodyKg: 80, weightKg: 10, reps: 8, type: 'normal' }), 720);
  assert.equal(setVolume({ exerciseType: 'weight_reps', bodyKg: 80, weightKg: 10, reps: 8, type: 'normal' }), 80);
});

test('masa ciała: podpowiedź zejścia z ciężaru liczy całość, zdejmuje tylko dołożone', () => {
  assert.equal(loadForReps(20, 3, 5, 80), 14); // 100 kg × 3 → ok. 94,3 kg na 5 powtórzeń
  assert.equal(loadForReps(2.5, 1, 8, 80), 0);
  assert.equal(loadForReps(50, 6, 8), 47);
});

test('masa ciała: pytanie wraca po dwóch tygodniach', () => {
  const teraz = Date.parse('2026-12-20T12:00:00Z');
  assert.equal(bodyweightOutdated({}, teraz), true);
  assert.equal(bodyweightOutdated({ bodyweightKg: 80, bodyweightAt: '2026-12-10T12:00:00Z' }, teraz), false);
  assert.equal(bodyweightOutdated({ bodyweightKg: 80, bodyweightAt: '2026-12-01T12:00:00Z' }, teraz), true);
});

test('masa ciała: objętość, 1RM i rekordy treningu z podciąganiem', async () => {
  const { app } = await newApp();
  const c = new Client(app);
  assert.equal((await c.register({ email: 'masa@example.com', password: 'Zielony-rower-jedzie-7', displayName: 'Masa' })).status, 200);
  const lista = (await c.call('GET', '/api/exercises')).body as { id: string; slug: string }[];
  const pull = lista.find((e) => e.slug === 'pull-up')!.id;
  const trening = (dzien: number, sety: object[], reszta: object = {}) => ({
    name: 'Pull', startedAt: new Date(Date.UTC(2026, 10, dzien, 17)), endedAt: new Date(Date.UTC(2026, 10, dzien, 18)),
    exercises: [{ exerciseId: pull, sets: sety }], ...reszta,
  });

  // waga nieznana: liczy się tylko dołożony ciężar
  const a = (await c.call('POST', '/api/workouts', trening(1, [{ weightKg: 10, reps: 8 }]))).body;
  assert.equal(a.volumeKg, 80);
  assert.equal(a.bodyweightKg, null);

  for (const zla of [10, 900, 'x']) assert.equal((await c.call('PATCH', '/api/me', { bodyweightKg: zla })).status, 400);
  const me = (await c.call('PATCH', '/api/me', { bodyweightKg: 80 })).body;
  assert.equal(me.bodyweightKg, 80);
  assert.ok(me.bodyweightAt);

  // wcześniejszy trening dostaje tę samą wagę, więc porównanie jest uczciwe
  assert.equal((await c.call('GET', `/api/workouts/${a.id}`)).body.volumeKg, 720);
  const b = (await c.call('POST', '/api/workouts', trening(3, [{ weightKg: 10, reps: 8 }, { type: 'warmup', weightKg: 0, reps: 5 }, { weightKg: null, reps: 5 }]))).body;
  assert.equal(b.volumeKg, 720 + 400);
  assert.equal(b.prCount, 0);

  // waga podana w trakcie treningu (bez internetu) trafia też do profilu, starych treningów nie rusza
  const d = (await c.call('POST', '/api/workouts', trening(5, [{ weightKg: 12.5, reps: 8 }], { bodyweightKg: 82.4 }))).body;
  assert.equal(d.volumeKg, 759.2);
  assert.deepEqual(d.exercises[0].sets[0].records.sort(), ['e1rm', 'set_volume', 'weight']);
  assert.equal((await c.call('GET', '/api/auth/me')).body.bodyweightKg, 82.4);
  assert.equal((await c.call('GET', `/api/workouts/${a.id}`)).body.volumeKg, 720);

  // poprawka starego treningu nie zmienia ani jego wagi, ani wagi w profilu
  assert.equal((await c.call('PUT', `/api/workouts/${a.id}`, trening(1, [{ weightKg: 10, reps: 5 }]))).body.volumeKg, 450);
  assert.equal((await c.call('PUT', `/api/workouts/${a.id}`, trening(1, [{ weightKg: 10, reps: 5 }], { bodyweightKg: 79 }))).body.volumeKg, 445);
  assert.equal((await c.call('GET', '/api/auth/me')).body.bodyweightKg, 82.4);

  const h = (await c.call('GET', `/api/exercises/${pull}`)).body;
  assert.equal(h.records.weight.value, 12.5); // najcięższy ciężar to nadal ten dołożony
  assert.ok(Math.abs(h.records.e1rm.value - 94.9 * (1 + 8 / 30)) < 0.01);
  assert.equal((await c.call('GET', '/api/stats')).body.totals.volumeKg, Math.round(445 + 1120 + 759.2));
  assert.ok((await c.call('GET', `/api/exercises/records?ids=${pull}`)).body[pull].set_volume > 759);

  assert.equal((await c.call('PATCH', '/api/me', { bodyweightKg: null })).body.bodyweightKg, null);
  assert.equal((await c.call('PATCH', '/api/me', { displayName: 'Inna' })).body.displayName, 'Inna');
});
