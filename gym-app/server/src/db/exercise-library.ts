import type { ExerciseType } from './schema.js';
import type { ExerciseContent } from './content/types.js';
import { contentPart1 } from './content/part1.js';
import { contentPart2 } from './content/part2.js';
import { contentPart3 } from './content/part3.js';

const content: Record<string, ExerciseContent> = { ...contentPart1, ...contentPart2, ...contentPart3 };

export interface LibraryExercise {
  slug: string;
  name: string;
  muscleGroup: string;
  secondaryMuscles: string[];
  equipment: string;
  type: ExerciseType;
  content: ExerciseContent | null;
}

type Row = [slug: string, name: string, muscle: string, equipment: string, secondary?: string[], type?: ExerciseType];

const rows: Row[] = [
  // Klatka
  ['bench-press-barbell', 'Wyciskanie sztangi leżąc', 'chest', 'barbell', ['triceps', 'shoulders']],
  ['incline-bench-press-barbell', 'Wyciskanie sztangi na skosie dodatnim', 'chest', 'barbell', ['shoulders', 'triceps']],
  ['decline-bench-press-barbell', 'Wyciskanie sztangi na skosie ujemnym', 'chest', 'barbell', ['triceps']],
  ['bench-press-dumbbell', 'Wyciskanie hantli leżąc', 'chest', 'dumbbell', ['triceps', 'shoulders']],
  ['incline-bench-press-dumbbell', 'Wyciskanie hantli na skosie dodatnim', 'chest', 'dumbbell', ['shoulders', 'triceps']],
  ['chest-fly-dumbbell', 'Rozpiętki z hantlami', 'chest', 'dumbbell'],
  ['standing-underhand-fly-dumbbell', 'Rozpiętka podchwytem stojąc z hantlem', 'chest', 'dumbbell', ['shoulders']],
  ['cable-crossover', 'Krzyżowanie linek wyciągu', 'chest', 'cable'],
  ['low-cable-fly', 'Rozpiętki z dolnych wyciągów (od dołu w górę)', 'chest', 'cable', ['shoulders']],
  ['chest-press-machine', 'Wyciskanie na maszynie (klatka)', 'chest', 'machine', ['triceps']],
  ['incline-chest-press-machine', 'Wyciskanie na skosie na maszynie (klatka)', 'chest', 'machine', ['shoulders', 'triceps']],
  ['pec-deck', 'Butterfly (pec deck)', 'chest', 'machine'],
  ['push-up', 'Pompki', 'chest', 'bodyweight', ['triceps', 'shoulders'], 'reps_only'],
  ['dips-chest', 'Pompki na poręczach (dipy)', 'chest', 'bodyweight', ['triceps'], 'weighted_bodyweight'],
  ['bench-press-smith', 'Wyciskanie leżąc na suwnicy Smitha', 'chest', 'smith', ['triceps']],
  // Plecy
  ['deadlift-barbell', 'Martwy ciąg', 'back', 'barbell', ['hamstrings', 'glutes', 'lower_back']],
  ['pull-up', 'Podciąganie nachwytem', 'lats', 'bodyweight', ['biceps'], 'weighted_bodyweight'],
  ['chin-up', 'Podciąganie podchwytem', 'lats', 'bodyweight', ['biceps'], 'weighted_bodyweight'],
  ['lat-pulldown', 'Ściąganie drążka wyciągu górnego', 'lats', 'cable', ['biceps']],
  ['lat-pulldown-close', 'Ściąganie wąskim uchwytem', 'lats', 'cable', ['biceps']],
  ['lat-pulldown-single-arm', 'Ściąganie linki jednorącz', 'lats', 'cable', ['biceps']],
  ['bent-over-row-barbell', 'Wiosłowanie sztangą w opadzie', 'back', 'barbell', ['biceps', 'lats']],
  ['row-dumbbell', 'Wiosłowanie hantlem jednorącz', 'back', 'dumbbell', ['biceps', 'lats']],
  ['seated-cable-row', 'Wiosłowanie siedząc na wyciągu', 'back', 'cable', ['biceps', 'lats']],
  ['cable-row-single-arm', 'Wiosłowanie jednorącz na wyciągu', 'back', 'cable', ['lats', 'biceps']],
  ['t-bar-row', 'Wiosłowanie T-bar', 'back', 'barbell', ['biceps', 'lats']],
  ['machine-row', 'Wiosłowanie na maszynie', 'back', 'machine', ['biceps', 'lats']],
  ['straight-arm-pulldown', 'Ściąganie prostymi rękami na wyciągu', 'lats', 'cable'],
  ['back-extension', 'Wyprosty tułowia (hiperekstensje)', 'lower_back', 'bodyweight', ['glutes', 'hamstrings'], 'weighted_bodyweight'],
  ['shrug-barbell', 'Szrugsy ze sztangą', 'traps', 'barbell'],
  ['shrug-dumbbell', 'Szrugsy z hantlami', 'traps', 'dumbbell'],
  // Barki
  ['overhead-press-barbell', 'Wyciskanie żołnierskie (OHP)', 'shoulders', 'barbell', ['triceps']],
  ['shoulder-press-dumbbell', 'Wyciskanie hantli nad głowę siedząc', 'shoulders', 'dumbbell', ['triceps']],
  ['arnold-press', 'Wyciskanie Arnolda', 'shoulders', 'dumbbell', ['triceps']],
  ['lateral-raise-dumbbell', 'Wznosy hantli bokiem', 'shoulders', 'dumbbell'],
  ['lateral-raise-cable', 'Wznosy bokiem na wyciągu', 'shoulders', 'cable'],
  ['lu-raise-dumbbell', 'Wznosy Lu (bokiem nad głowę)', 'shoulders', 'dumbbell', ['traps']],
  ['front-raise-dumbbell', 'Wznosy hantli przodem', 'shoulders', 'dumbbell'],
  ['reverse-fly-dumbbell', 'Odwrotne rozpiętki w opadzie', 'shoulders', 'dumbbell', ['back']],
  ['reverse-fly-cable', 'Odwrotne rozpiętki na wyciągu', 'shoulders', 'cable', ['back', 'traps']],
  ['face-pull', 'Face pull', 'shoulders', 'cable', ['traps']],
  ['shoulder-press-machine', 'Wyciskanie na barki na maszynie', 'shoulders', 'machine', ['triceps']],
  ['upright-row', 'Podciąganie sztangi wzdłuż tułowia', 'shoulders', 'barbell', ['traps']],
  // Biceps
  ['bicep-curl-barbell', 'Uginanie ramion ze sztangą', 'biceps', 'barbell', ['forearms']],
  ['bicep-curl-dumbbell', 'Uginanie ramion z hantlami', 'biceps', 'dumbbell', ['forearms']],
  ['hammer-curl', 'Uginanie młotkowe', 'biceps', 'dumbbell', ['forearms']],
  ['preacher-curl', 'Uginanie na modlitewniku', 'biceps', 'barbell'],
  ['preacher-curl-dumbbell', 'Uginanie hantla na modlitewniku', 'biceps', 'dumbbell'],
  ['incline-curl-dumbbell', 'Uginanie z hantlami na skosie', 'biceps', 'dumbbell'],
  ['cable-curl', 'Uginanie ramion na wyciągu', 'biceps', 'cable'],
  ['behind-back-curl-cable', 'Uginanie ramienia na wyciągu zza pleców', 'biceps', 'cable'],
  ['concentration-curl', 'Uginanie w podporze o udo', 'biceps', 'dumbbell'],
  // Triceps
  ['triceps-pushdown', 'Prostowanie ramion na wyciągu', 'triceps', 'cable'],
  ['triceps-pushdown-rope', 'Prostowanie ramion na wyciągu (lina)', 'triceps', 'cable'],
  ['skullcrusher', 'Wyciskanie francuskie leżąc', 'triceps', 'barbell'],
  ['overhead-triceps-extension', 'Prostowanie ramienia nad głową z hantlem', 'triceps', 'dumbbell'],
  ['overhead-triceps-cable', 'Prostowanie ramion nad głową na wyciągu', 'triceps', 'cable'],
  ['close-grip-bench-press', 'Wyciskanie wąsko leżąc', 'triceps', 'barbell', ['chest']],
  ['dips-triceps', 'Dipy na triceps', 'triceps', 'bodyweight', ['chest'], 'weighted_bodyweight'],
  ['bench-dips', 'Pompki w podporze tyłem', 'triceps', 'bodyweight', [], 'reps_only'],
  // Przedramiona
  ['wrist-curl', 'Uginanie nadgarstków', 'forearms', 'barbell'],
  ['farmers-walk', 'Spacer farmera', 'forearms', 'dumbbell', ['traps', 'full_body'], 'duration'],
  // Nogi
  ['squat-barbell', 'Przysiad ze sztangą', 'quads', 'barbell', ['glutes', 'hamstrings']],
  ['front-squat', 'Przysiad przedni', 'quads', 'barbell', ['glutes', 'abs']],
  ['goblet-squat', 'Przysiad goblet', 'quads', 'dumbbell', ['glutes']],
  ['leg-press', 'Wypychanie nogami na suwnicy', 'quads', 'machine', ['glutes']],
  ['hack-squat', 'Hack przysiad na maszynie', 'quads', 'machine', ['glutes']],
  ['leg-extension', 'Prostowanie nóg na maszynie', 'quads', 'machine'],
  ['bulgarian-split-squat', 'Przysiad bułgarski', 'quads', 'dumbbell', ['glutes']],
  ['lunge-dumbbell', 'Wykroki z hantlami', 'quads', 'dumbbell', ['glutes']],
  ['walking-lunge', 'Wykroki w marszu', 'quads', 'dumbbell', ['glutes']],
  ['romanian-deadlift', 'Martwy ciąg rumuński', 'hamstrings', 'barbell', ['glutes', 'lower_back']],
  ['romanian-deadlift-dumbbell', 'Martwy ciąg rumuński z hantlami', 'hamstrings', 'dumbbell', ['glutes']],
  ['lying-leg-curl', 'Uginanie nóg leżąc', 'hamstrings', 'machine'],
  ['seated-leg-curl', 'Uginanie nóg siedząc', 'hamstrings', 'machine'],
  ['hip-thrust', 'Hip thrust ze sztangą', 'glutes', 'barbell', ['hamstrings']],
  ['hip-thrust-machine', 'Hip thrust na maszynie', 'glutes', 'machine', ['hamstrings']],
  ['glute-bridge', 'Mostek biodrowy', 'glutes', 'bodyweight', ['hamstrings'], 'reps_only'],
  ['sumo-deadlift', 'Martwy ciąg sumo', 'glutes', 'barbell', ['quads', 'hamstrings', 'adductors']],
  ['cable-kickback', 'Odwodzenie nogi w tył na wyciągu', 'glutes', 'cable'],
  ['hip-abduction', 'Odwodzenie nóg na maszynie', 'abductors', 'machine'],
  ['hip-adduction', 'Przywodzenie nóg na maszynie', 'adductors', 'machine'],
  ['standing-calf-raise', 'Wspięcia na palce stojąc', 'calves', 'machine'],
  ['seated-calf-raise', 'Wspięcia na palce siedząc', 'calves', 'machine'],
  // Brzuch
  ['crunch', 'Brzuszki', 'abs', 'bodyweight', [], 'reps_only'],
  ['cable-crunch', 'Allahy (spięcia na wyciągu)', 'abs', 'cable'],
  ['v-up', 'Scyzoryki (V-up)', 'abs', 'bodyweight', [], 'reps_only'],
  ['hanging-leg-raise', 'Unoszenie nóg w zwisie', 'abs', 'bodyweight', [], 'reps_only'],
  ['knee-raise-parallel-bars', 'Unoszenie kolan w podporze na poręczach', 'abs', 'bodyweight', [], 'reps_only'],
  ['plank', 'Deska (plank)', 'abs', 'bodyweight', [], 'duration'],
  ['russian-twist', 'Russian twist', 'abs', 'bodyweight', [], 'reps_only'],
  ['ab-wheel', 'Kółko do ćwiczeń brzucha', 'abs', 'other', [], 'reps_only'],
  // Całe ciało
  ['kettlebell-swing', 'Swing kettlebell', 'glutes', 'kettlebell', ['hamstrings', 'full_body']],
  ['clean-and-press', 'Zarzut i wyciskanie', 'full_body', 'barbell'],
  ['burpee', 'Burpees', 'full_body', 'bodyweight', [], 'reps_only'],
  // Bez sprzętu (trening w domu)
  ['bodyweight-squat', 'Przysiad bez obciążenia', 'quads', 'bodyweight', ['glutes'], 'reps_only'],
  ['reverse-lunge-bodyweight', 'Wykroki w tył bez obciążenia', 'quads', 'bodyweight', ['glutes'], 'reps_only'],
  ['step-up-dumbbell', 'Wejścia na podwyższenie z hantlami', 'quads', 'dumbbell', ['glutes']],
  ['single-leg-glute-bridge', 'Mostek biodrowy jednonóż', 'glutes', 'bodyweight', ['hamstrings'], 'reps_only'],
  ['superman', 'Superman', 'lower_back', 'bodyweight', ['glutes'], 'reps_only'],
  ['pike-push-up', 'Pompki w pozycji szczupaka', 'shoulders', 'bodyweight', ['triceps'], 'reps_only'],
  ['diamond-push-up', 'Pompki diamentowe', 'triceps', 'bodyweight', ['chest'], 'reps_only'],
  ['inverted-row', 'Wiosłowanie australijskie', 'back', 'bodyweight', ['biceps', 'lats'], 'reps_only'],
  ['side-plank', 'Deska bokiem', 'abs', 'bodyweight', [], 'duration'],
  ['mountain-climber', 'Wspinaczka górska (mountain climbers)', 'abs', 'bodyweight', ['full_body'], 'reps_only'],
  ['calf-raise-bodyweight', 'Wspięcia na palce bez obciążenia', 'calves', 'bodyweight', [], 'reps_only'],
  ['floor-press-dumbbell', 'Wyciskanie hantli leżąc na podłodze', 'chest', 'dumbbell', ['triceps']],
  // Cardio
  ['running', 'Bieganie', 'cardio', 'none', [], 'distance_duration'],
  ['treadmill', 'Bieżnia', 'cardio', 'machine', [], 'distance_duration'],
  ['cycling', 'Rower stacjonarny', 'cardio', 'machine', [], 'distance_duration'],
  ['rowing-machine', 'Ergometr wioślarski', 'cardio', 'machine', ['back'], 'distance_duration'],
  ['stair-climber', 'Schody (stepper)', 'cardio', 'machine', [], 'duration'],
  ['jump-rope', 'Skakanka', 'cardio', 'other', [], 'duration'],
];

export const exerciseLibrary: LibraryExercise[] = rows.map(([slug, name, muscleGroup, equipment, secondaryMuscles = [], type = 'weight_reps']) => ({
  slug,
  name,
  muscleGroup,
  equipment,
  secondaryMuscles,
  type,
  content: content[slug] ?? null,
}));
