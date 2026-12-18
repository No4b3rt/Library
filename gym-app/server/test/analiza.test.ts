import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analizuj, poranekPo, poranekPrzed, wniosek, wynikiSilowe, type Dzien, type Poranek, type TreningCzas } from '../src/lib/integracje/analiza.js';
import type { HistorySet } from '../src/lib/queries.js';

const H = 3600_000;
const D = 24 * H;
/** 7:00 UTC, dzień 0 */
const T0 = Date.UTC(2026, 8, 1, 7);
const ranek = (dzien: number, regeneracja: number, sen = 7.5): Poranek => ({ cykl: 100 + dzien, kiedy: T0 + dzien * D, regeneracja, sen });
const trening = (dzien: number, name = 'Upper', minuty = 60): TreningCzas => ({ id: `t${dzien}`, name, startedAt: new Date(T0 + dzien * D + 10 * H), endedAt: new Date(T0 + dzien * D + 10 * H + minuty * 60_000) });
const seria = (dzien: number, weightKg: number, o: Partial<HistorySet> = {}): HistorySet => ({
  id: `s${dzien}-${weightKg}`, workoutId: `t${dzien}`, workoutName: 'Upper', startedAt: new Date(T0 + dzien * D + 10 * H), exerciseId: 'bench', exerciseType: 'weight_reps',
  exercisePosition: 0, position: 0, type: 'normal', weightKg, reps: 1, durationS: null, distanceM: null, rpe: null, completed: true, ...o,
});

test('analiza: wynik siłowy względem 3 ostatnich treningów ćwiczenia', () => {
  const w = wynikiSilowe([
    seria(0, 100), seria(1, 110), seria(2, 120), seria(3, 130),
    seria(4, 999, { type: 'warmup' }), seria(4, 999, { completed: false }), seria(4, 120),
    seria(5, 50, { exerciseId: 'plank', exerciseType: 'reps_only' }),
  ]);
  assert.equal(w.has('t0'), false, 'pierwszy raz nie ma z czym porównać');
  assert.ok(Math.abs(w.get('t1')! - 110) < 1e-9);
  assert.ok(Math.abs(w.get('t4')! - 100) < 1e-9, '120 / średnia(110,120,130)');
  assert.equal(w.has('t5'), false);
});

test('analiza: poranek przed treningiem i po nim', () => {
  const p = [ranek(0, 70), ranek(1, 50), ranek(4, 60)];
  const t = trening(0);
  assert.equal(poranekPrzed(p, t.startedAt.getTime())!.regeneracja, 70);
  assert.equal(poranekPo(p, t.endedAt.getTime())!.regeneracja, 50);
  assert.equal(poranekPo(p, trening(1).endedAt.getTime()), null, 'dwa dni przerwy w noszeniu opaski');
  assert.equal(poranekPrzed(p, trening(2).startedAt.getTime()), null);
});

test('analiza: wniosek dopiero przy 8 pomiarach i wyraźnej różnicy', () => {
  assert.deepEqual(wniosek([1, 2, 3], [4, 5, 6]), { stan: 'malo', roznica: null });
  const a = [100, 102, 101, 103, 99, 101, 102, 100];
  assert.equal(wniosek(a, a.map((x) => x - 5)).stan, 'roznica');
  assert.equal(wniosek(a, a.map((x) => x - 5)).roznica, 5);
  assert.equal(wniosek(a, a.map((x) => x + 0.3)).stan, 'brak');
});

test('analiza: siła w zielone i czerwone dni, koszt treningu, dni bez treningu', () => {
  const poranki: Poranek[] = [];
  const treningi: TreningCzas[] = [];
  const sety: HistorySet[] = [];
  const dni: Dzien[] = [];
  // co drugi dzień trening; po treningu poranek 40, po wolnym 80
  for (let i = 0; i < 40; i++) {
    poranki.push(ranek(i, i % 2 ? 40 : 80, i % 2 ? 6.5 : 8));
    dni.push({ cykl: 100 + i, start: T0 + i * D - 8 * H, koniec: T0 + (i + 1) * D - 8 * H, strain: i % 2 ? 5 : 16 });
    if (i % 2 === 0) {
      treningi.push(trening(i));
      sety.push(seria(i, 100));
    }
  }
  treningi.push(trening(39, 'Przeklikany', 3));
  const a = analizuj(poranki, dni, treningi, sety, T0 + 39 * D + 12 * H);
  assert.equal(a.sila.n, 19);
  assert.deepEqual(a.sila.strefy, [{ klucz: 'zielona', n: 19, srednia: 100 }, { klucz: 'zolta', n: 0, srednia: null }, { klucz: 'czerwona', n: 0, srednia: null }]);
  assert.equal(a.sila.strefyWniosek.stan, 'malo');
  assert.deepEqual(a.koszt.treningi, [{ nazwa: 'Upper', n: 20, regeneracja: 40, zmiana: -40, sen: 6.5 }]);
  assert.deepEqual(a.koszt.bezTreningu, { n: 19, regeneracja: 80, sen: 8 });
  assert.deepEqual(a.koszt.obciazenie.map((g) => [g.klucz, g.n, g.srednia]), [['lekki', 19, 80], ['sredni', 0, null], ['ciezki', 20, 40]]);
  assert.deepEqual(a.koszt.obciazenieWniosek, { stan: 'roznica', roznica: -40 });
  assert.equal(a.lzej.sygnal, false);
});

test('analiza: sygnał do lżejszego tygodnia wymaga słabych poranków i spadku wyników', () => {
  const poranki = Array.from({ length: 20 }, (_, i) => ranek(i, i >= 17 ? 30 : 70));
  const treningi = [10, 12, 14, 16, 18].map((d) => trening(d));
  const teraz = T0 + 19 * D + 2 * H;
  const slabiej = [seria(10, 100), seria(12, 100), seria(14, 100), seria(16, 90), seria(18, 88)];
  assert.deepEqual(analizuj(poranki, [], treningi, slabiej, teraz).lzej, { sygnal: true, slabePoranki: 3 });
  assert.equal(analizuj(poranki, [], treningi, slabiej.map((s) => ({ ...s, weightKg: 100 })), teraz).lzej.sygnal, false, 'same słabe poranki');
  assert.equal(analizuj(poranki.slice(0, 17), [], treningi, slabiej, teraz).lzej.sygnal, false, 'brak świeżych poranków');
  assert.equal(analizuj([], [], [], [], teraz).lzej.sygnal, false);
});
