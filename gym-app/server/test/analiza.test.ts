import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analizuj, poranekPo, poranekPrzed, wniosek, wynikiSilowe, type Dzien, type Poranek, type TreningCzas } from '../src/lib/integracje/analiza.js';
import { aktywnosc, bezDubli, type Aktywnosc } from '../src/lib/integracje/aktywnosci.js';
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
  assert.deepEqual(a.koszt.treningi, [{ nazwa: 'Upper', czesci: [{ zrodlo: 'tanq', nazwa: 'Upper' }], n: 20, regeneracja: 40, zmiana: -40, sen: 6.5 }]);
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

const akt = (sport: string, start: number, minuty: number, o: Partial<Aktywnosc> = {}): Aktywnosc => ({
  id: `${sport}-${start}`, sport, start, koniec: start + minuty * 60_000, strain: 8, avgHr: 140, maxHr: 170, kcal: 400, dystansM: null, lekka: false, ...o,
});

test('aktywności: wpis WHOOP, zabiegi regeneracyjne pominięte, spacer lekki', () => {
  const r = (sport_name: string, o = {}) => ({ id: 'a', sport_name, start: '2026-12-01T10:00:00Z', end: '2026-12-01T10:40:00Z', score_state: 'SCORED', score: { strain: 10.26, average_heart_rate: 150, max_heart_rate: 180, kilojoule: 2092, distance_meter: 7012.4 }, ...o });
  const b = aktywnosc(r('running'))!;
  assert.deepEqual([b.sport, b.strain, b.kcal, b.dystansM, b.lekka], ['running', 10.3, 500, 7012, false]);
  for (const s of ['Ice Bath', 'ice-bath', 'sauna', 'massage_therapy', 'Percussive Massage']) assert.equal(aktywnosc(r(s)), null, s);
  for (const s of ['walking', 'dog-walking', 'Yard Work']) assert.equal(aktywnosc(r(s))!.lekka, true, s);
  assert.equal(aktywnosc(r('cycling', { score_state: 'PENDING_SCORE', score: undefined }))!.strain, null);
  assert.equal(aktywnosc(r('running', { end: 'x' })), null);
});

test('aktywności: trening z TANQ, który wrócił przez Stravę do WHOOP, się nie dubluje', () => {
  const t = trening(0); // 17:00–18:00
  const s = t.startedAt.getTime();
  const M = 60_000;
  const bez = (...a: Aktywnosc[]) => bezDubli(a, [t]).map((x) => x.sport);
  assert.deepEqual(bez(akt('weightlifting', s, 60)), [], 'import ze Stravy: ten sam czas');
  assert.deepEqual(bez(akt('activity', s + 5 * M, 50)), [], 'wykryte przez opaskę bez nazwy');
  assert.deepEqual(bez(akt('weightlifting', s + 120 * M, 60)), [], 'siłownia, a w TANQ wpisana wcześniej');
  assert.deepEqual(bez(akt('weightlifting', s + 2 * D, 60)), ['weightlifting'], 'inny dzień zostaje');
  assert.deepEqual(bez(akt('running', s + 60 * M, 30)), ['running'], 'bieg zaraz po siłowni zostaje');
  assert.deepEqual(bez(akt('running', s - 40 * M, 35)), ['running']);
});

test('aktywności: trening wpisany w TANQ z przybliżoną godziną zabiera jedną siłownię z tego dnia', () => {
  const t = trening(0); // 17:00–18:00
  const s = t.startedAt.getTime();
  const M = 60_000;
  const bez = (a: Aktywnosc[], tanq = [t]) => bezDubli(a, tanq).map((x) => x.start - s);
  const rano = akt('weightlifting', s - 287 * M, 80); // przeniesiony z Hevy: w TANQ 18:00, naprawdę 13:13
  assert.deepEqual(bez([rano]), []);
  assert.deepEqual(bez([rano, akt('activity', s - 286 * M, 78)]), [], 'ta sama siłownia dwa razy w WHOOP');
  assert.deepEqual(bez([rano, akt('weightlifting', s, 60)]), [-287 * M], 'trening z TANQ ma już swoją parę — drugi tego dnia zostaje');
  assert.deepEqual(bez([akt('weightlifting', s - 400 * M, 60), rano]), [-400 * M], 'zabiera najbliższą');
  assert.deepEqual(bez([akt('running', s - 287 * M, 60)]), [-287 * M], 'bieg zostaje');
  assert.deepEqual(bez([akt('weightlifting', s - 11 * H, 60)]), [-11 * H]);
});

test('aktywności: jeden bieg zapisany w WHOOP dwa razy', () => {
  const s = T0 + 30 * D;
  const w = bezDubli([akt('activity', s, 42, { strain: 11, dystansM: null }), akt('running', s + 60_000, 40, { strain: 10, dystansM: 7000, avgHr: null })], []);
  assert.equal(w.length, 1);
  assert.deepEqual([w[0].sport, w[0].strain, w[0].dystansM, w[0].avgHr], ['running', 10, 7000, 140]);
  assert.equal(bezDubli([akt('running', s, 30), akt('cycling', s + 3 * H, 60)], []).length, 2);
});

test('analiza: bieg nie jest dniem wolnym, siła + bieg osobno, spacer nie liczy się jako trening', () => {
  const poranki = Array.from({ length: 12 }, (_, i) => ranek(i, 60));
  const treningi = [trening(0), trening(2), trening(7, 'Przeklikany', 2)];
  const bieg = (d: number, sport = 'running', o = {}) => akt(sport, T0 + d * D + 5 * H, 40, o);
  const a = analizuj(poranki, [], treningi, [], T0 + 11 * D + H, [bieg(2), bieg(3), bieg(4), bieg(5, 'walking', { lekka: true })]);
  assert.deepEqual(a.koszt.treningi.map((k) => [k.nazwa, k.n]), [['running', 2], ['Upper', 1], ['Upper + running', 1]]);
  assert.deepEqual(a.koszt.treningi[2].czesci, [{ zrodlo: 'tanq', nazwa: 'Upper' }, { zrodlo: 'whoop', nazwa: 'running' }]);
  assert.equal(a.koszt.bezTreningu.n, 11 - 4 - 1, '11 poranków po pierwszym treningu − 4 po treningach − 1 po przeklikanym');
});
