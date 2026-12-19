import type { ExerciseType, RecordKind } from './api';
import { fmtClock, fmtDistance, fmtKg, fmtNum, fmtVolume } from './format';
import { t } from './i18n';

export const muscleLabels: Record<string, string> = {
  chest: t('Klatka piersiowa'),
  back: t('Plecy (środek)'),
  lats: t('Najszersze grzbietu'),
  lower_back: t('Dolny odcinek pleców'),
  traps: t('Czworoboczne'),
  shoulders: t('Barki'),
  biceps: t('Biceps'),
  triceps: t('Triceps'),
  forearms: t('Przedramiona'),
  quads: t('Czworogłowe ud'),
  hamstrings: t('Dwugłowe ud'),
  glutes: t('Pośladki'),
  calves: t('Łydki'),
  adductors: t('Przywodziciele'),
  abductors: t('Odwodziciele'),
  abs: t('Brzuch'),
  full_body: t('Całe ciało'),
  cardio: t('Cardio'),
  other: t('Inne'),
};

export const equipmentLabels: Record<string, string> = {
  barbell: t('Sztanga'),
  dumbbell: t('Hantle'),
  machine: t('Maszyna'),
  cable: t('Wyciąg'),
  bodyweight: t('Masa ciała'),
  kettlebell: t('Kettlebell'),
  smith: t('Suwnica Smitha'),
  band: t('Guma oporowa'),
  none: t('Brak'),
  other: t('Inne'),
};

export const exerciseTypeLabels: Record<ExerciseType, string> = {
  weight_reps: t('Ciężar i powtórzenia'),
  reps_only: t('Tylko powtórzenia'),
  weighted_bodyweight: t('Masa ciała + obciążenie'),
  duration: t('Czas'),
  distance_duration: t('Dystans i czas'),
};

export const recordLabels: Record<RecordKind | 'session_volume', string> = {
  weight: t('Największy ciężar'),
  e1rm: t('Najlepszy szac. 1RM'),
  set_volume: t('Największa objętość serii'),
  session_volume: t('Największa objętość treningu'),
  reps: t('Najwięcej powtórzeń'),
  duration: t('Najdłuższy czas'),
  distance: t('Najdłuższy dystans'),
};

/** One-word names for the badges beside a set. */
export const shortRecord: Record<RecordKind, string> = { weight: t('Ciężar'), e1rm: '1RM', set_volume: t('Objętość'), reps: t('Powt.'), duration: t('Czas'), distance: t('Dystans') };

export function fmtRecord(kind: RecordKind | 'session_volume', value: number): string {
  switch (kind) {
    case 'weight': return fmtKg(value);
    case 'e1rm': return fmtKg(Math.round(value * 10) / 10);
    case 'set_volume':
    case 'session_volume': return fmtVolume(value);
    case 'duration': return fmtClock(value);
    case 'distance': return fmtDistance(value);
    case 'reps': return fmtNum(value);
  }
}

export const muscle = (k: string) => muscleLabels[k] ?? k;
export const equipment = (k: string) => equipmentLabels[k] ?? k;
