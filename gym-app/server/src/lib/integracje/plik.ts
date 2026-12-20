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
 * Treningi jako jeden plik CSV dla FitnessSyncer (źródło „DropBox (CSV)”): czas w ms, typ, nazwa, opis, długość w s.
 * Sprawdzone 2026-12-20: z TCX i .fsapi FitnessSyncer bierze tylko datę, typ i długość; nazwę (kolumna Description)
 * i opis (kolumna Comment) czyta tylko z CSV. Kolejność kolumn jest ustawiona w źródle, więc jej nie zmieniaj.
 */
export function csvTreningow(lista: ApiWorkout[]): string {
  const pole = (s: string) => `"${s.replace(/\r/g, '').replace(/"/g, '""')}"`;
  const wiersze = lista.map((w) =>
    [Math.floor(new Date(w.startedAt).getTime() / 1000) * 1000, 'Strength', pole(w.name), pole(opisTreningu(w)), Math.max(60, w.durationS)].join(','),
  );
  return ['Time,Activity,Description,Comment,Seconds', ...wiersze, ''].join('\n');
}
