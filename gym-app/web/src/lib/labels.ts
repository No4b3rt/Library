import type { ExerciseType, RecordKind } from './api';

export const muscleLabels: Record<string, string> = {
  chest: 'Klatka piersiowa',
  back: 'Plecy (środek)',
  lats: 'Najszersze grzbietu',
  lower_back: 'Dolny odcinek pleców',
  traps: 'Czworoboczne',
  shoulders: 'Barki',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Przedramiona',
  quads: 'Czworogłowe ud',
  hamstrings: 'Dwugłowe ud',
  glutes: 'Pośladki',
  calves: 'Łydki',
  adductors: 'Przywodziciele',
  abductors: 'Odwodziciele',
  abs: 'Brzuch',
  full_body: 'Całe ciało',
  cardio: 'Cardio',
  other: 'Inne',
};

export const equipmentLabels: Record<string, string> = {
  barbell: 'Sztanga',
  dumbbell: 'Hantle',
  machine: 'Maszyna',
  cable: 'Wyciąg',
  bodyweight: 'Masa ciała',
  kettlebell: 'Kettlebell',
  smith: 'Suwnica Smitha',
  band: 'Guma oporowa',
  none: 'Brak',
  other: 'Inne',
};

export const exerciseTypeLabels: Record<ExerciseType, string> = {
  weight_reps: 'Ciężar i powtórzenia',
  reps_only: 'Tylko powtórzenia',
  weighted_bodyweight: 'Masa ciała + obciążenie',
  duration: 'Czas',
  distance_duration: 'Dystans i czas',
};

export const recordLabels: Record<RecordKind | 'session_volume', string> = {
  weight: 'Największy ciężar',
  e1rm: 'Najlepszy szac. 1RM',
  set_volume: 'Największa objętość serii',
  session_volume: 'Największa objętość treningu',
  reps: 'Najwięcej powtórzeń',
  duration: 'Najdłuższy czas',
  distance: 'Najdłuższy dystans',
};

export const muscle = (k: string) => muscleLabels[k] ?? k;
export const equipment = (k: string) => equipmentLabels[k] ?? k;
