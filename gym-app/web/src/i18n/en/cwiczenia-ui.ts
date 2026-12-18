/** Słownik PL → EN (klucz: dokładny polski tekst z t('…'); liczba mnoga: 'jedno|kilka|wiele' → 'one|many'). */
export const slownik: Record<string, string> = {
  // lib/labels.ts — partie mięśniowe
  'Klatka piersiowa': 'Chest',
  'Plecy (środek)': 'Upper back',
  'Najszersze grzbietu': 'Lats',
  'Dolny odcinek pleców': 'Lower back',
  Czworoboczne: 'Traps',
  Barki: 'Shoulders',
  Biceps: 'Biceps',
  Triceps: 'Triceps',
  Przedramiona: 'Forearms',
  'Czworogłowe ud': 'Quads',
  'Dwugłowe ud': 'Hamstrings',
  Pośladki: 'Glutes',
  Łydki: 'Calves',
  Przywodziciele: 'Adductors',
  Odwodziciele: 'Abductors',
  Brzuch: 'Abs',
  'Całe ciało': 'Full body',
  Cardio: 'Cardio',
  Inne: 'Other',
  // lib/labels.ts — sprzęt
  Sztanga: 'Barbell',
  Hantle: 'Dumbbell',
  Maszyna: 'Machine',
  Wyciąg: 'Cable',
  'Masa ciała': 'Bodyweight',
  Kettlebell: 'Kettlebell',
  'Suwnica Smitha': 'Smith machine',
  'Guma oporowa': 'Resistance band',
  Brak: 'None',
  // lib/labels.ts — rodzaj zapisu
  'Ciężar i powtórzenia': 'Weight & reps',
  'Tylko powtórzenia': 'Reps only',
  'Masa ciała + obciążenie': 'Bodyweight + added weight',
  Czas: 'Duration',
  'Dystans i czas': 'Distance & time',
  // lib/labels.ts — rekordy
  'Największy ciężar': 'Heaviest weight',
  'Najlepszy szac. 1RM': 'Best estimated 1RM',
  'Największa objętość serii': 'Best set volume',
  'Największa objętość treningu': 'Best workout volume',
  'Najwięcej powtórzeń': 'Most reps',
  'Najdłuższy czas': 'Longest time',
  'Najdłuższy dystans': 'Longest distance',

  // lib/format.ts
  '{n} powt.': '{n} reps',
  'seria|serie|serii': 'set|sets',

  // pages/Exercises.tsx
  Ćwiczenia: 'Exercises',
  Własne: 'Custom',
  'Ładowanie…': 'Loading…',
  'Nic nie znaleziono': 'Nothing found',

  // pages/ExerciseDetail.tsx
  'Szac. 1RM': 'Est. 1RM',
  'Najcięższy ciężar': 'Heaviest weight',
  Objętość: 'Volume',
  Powtórzenia: 'Reps',
  Dystans: 'Distance',
  '3 mies.': '3 months',
  Rok: 'Year',
  Wszystko: 'All time',
  'Nie znaleziono': 'Not found',
  Wróć: 'Back',
  Opcje: 'Options',
  Podsumowanie: 'Summary',
  Historia: 'History',
  'Jak wykonać': 'How to',
  Rekordy: 'Records',
  'Jak wykonać — kroki i najczęstsze błędy': 'How to — steps and common mistakes',
  'Nie wykonano jeszcze tego ćwiczenia. Zapisz je w treningu, aby zobaczyć postępy.':
    'You haven’t done this exercise yet. Log it in a workout to see your progress.',
  'Rodzaj zapisu: {typ}. Szacowany 1RM wg wzoru Epleya, liczony z serii roboczych.':
    'Tracking: {typ}. Estimated 1RM uses the Epley formula, based on working sets.',
  'Edytuj ćwiczenie': 'Edit exercise',
  'Usuń ćwiczenie': 'Remove exercise', // shared key with the workout screen (trening.ts)
  'Usunąć ćwiczenie?': 'Delete exercise?',
  'Usunięte zostaną też wszystkie zapisane serie tego ćwiczenia w historii i w rutynach.':
    'All logged sets of this exercise in your history and routines will be deleted too.',
  Usuń: 'Delete',

  // components/HowTo.tsx
  'Brak opisu.': 'No description.',
  'Możesz go dodać, edytując ćwiczenie.': 'You can add one by editing the exercise.',
  'Najczęstsze błędy': 'Common mistakes',
  Wskazówki: 'Tips',

  // components/ExercisePreview.tsx
  Dodaj: 'Add',
  'Ładowanie opisu…': 'Loading description…',
  'Szczegóły i historia': 'Details & history',
  Główne: 'Primary',
  Pomocnicze: 'Secondary',
  Sprzęt: 'Equipment',

  // components/Charts.tsx
  'Brak danych do wykresu': 'No data to chart',
  'Ukryj tabelę': 'Hide table',
  'Pokaż tabelę': 'Show table',

  // lib/figure
  'Ilustracja ćwiczenia': 'Exercise illustration',
  'Mapa pracujących mięśni': 'Map of the muscles worked',
  Przód: 'Front',
  Tył: 'Back',
};

/** Wzory dla tekstów ze zmienną częścią (np. komunikaty serwera): [wyrażenie, zamiana z $1…]. */
export const wzory: [RegExp, string][] = [];
