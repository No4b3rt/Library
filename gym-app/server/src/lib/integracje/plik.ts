import type { ApiWorkout } from '../../routes/workouts.js';
import { opisTreningu } from './index.js';

const xml = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!);
const iso = (ms: number) => new Date(Math.floor(ms / 1000) * 1000).toISOString().replace('.000Z', 'Z');

/**
 * Trening jako plik TCX do ręcznego wgrania na strava.com/upload/select (konto bez dostępu do API Stravy).
 * Bez GPS: punkty co 30 s z samym czasem (jak bieżnia), opis z ćwiczeniami w Notes.
 */
export function tcxTreningu(w: ApiWorkout): { fileName: string; content: string } {
  const start = new Date(w.startedAt).getTime();
  const czas = Math.max(60, w.durationS);
  const punkty: number[] = [];
  for (let t = 0; t <= czas; t += 30) punkty.push(t);
  if (punkty[punkty.length - 1] !== czas) punkty.push(czas);
  const content = `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">
  <Activities>
    <Activity Sport="Other">
      <Id>${iso(start)}</Id>
      <Lap StartTime="${iso(start)}">
        <TotalTimeSeconds>${czas}</TotalTimeSeconds>
        <DistanceMeters>0</DistanceMeters>
        <Calories>0</Calories>
        <Intensity>Active</Intensity>
        <TriggerMethod>Manual</TriggerMethod>
        <Track>
${punkty.map((t) => `          <Trackpoint><Time>${iso(start + t * 1000)}</Time><DistanceMeters>0</DistanceMeters></Trackpoint>`).join('\n')}
        </Track>
      </Lap>
      <Notes>${xml(`${w.name}\n\n${opisTreningu(w)}`)}</Notes>
    </Activity>
  </Activities>
</TrainingCenterDatabase>
`;
  const dzien = new Date(start).toISOString().slice(0, 10);
  const nazwa = w.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'trening';
  return { fileName: `TANQ-${dzien}-${nazwa}.tcx`, content };
}

/**
 * Ten sam trening w formacie FitnessSyncer API (.fsapi = JSON, https://www.fitnesssyncer.com/developers/item-types).
 * Z TCX FitnessSyncer bierze tylko czas: typ wychodzi „Other”, bez nazwy i opisu. Tu podajemy je wprost.
 * Sprawdzone 2026-12-20: plik bez „gps” (okrążenie z punktami) jest po cichu pomijany, lista i { items } też.
 */
export function fsapiTreningu(w: ApiWorkout): string {
  const start = Math.floor(new Date(w.startedAt).getTime() / 1000) * 1000;
  const czas = Math.max(60, w.durationS);
  const id = iso(start);
  const opis = opisTreningu(w);
  return JSON.stringify({
    type: 'Activity',
    providerType: 'FitnessSyncer',
    apiVersion: '2026-11-29',
    itemId: id,
    date: start,
    activity: 'Strength',
    title: w.name,
    comment: opis,
    duration: czas,
    distanceKM: 0,
    calories: 0,
    gps: {
      id,
      title: w.name,
      sport: 'Strength',
      date: start,
      lap: [
        {
          start,
          millis: czas * 1000,
          totalMovingTimeMillis: czas * 1000,
          dist: 0,
          calories: 0,
          sport: 'Strength',
          notes: opis,
          points: [
            { time: start, distance: 0 },
            { time: start + czas * 1000, distance: 0 },
          ],
        },
      ],
    },
  });
}
