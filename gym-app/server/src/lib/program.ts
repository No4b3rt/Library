import type { ExerciseType, RoutineSet, TrainingProfile } from '../db/schema.js';
import { exerciseLibrary } from '../db/exercise-library.js';

export type ProfileAnswers = Omit<TrainingProfile, 'completedAt' | 'skipped'>;
/** language of the generated texts (plan name, summary, routine names and notes); exercise names stay as in the library */
export type Lang = 'pl' | 'en';

/* ---------- what each built-in exercise needs and which joints it loads ---------- */

type Need = 'gym' | 'bench' | 'pullup_bar' | 'chair';
const NEEDS: Record<string, Need[]> = {
  'pull-up': ['pullup_bar'], 'chin-up': ['pullup_bar'], 'hanging-leg-raise': ['pullup_bar'], 'inverted-row': ['pullup_bar'],
  'dips-chest': ['gym'], 'dips-triceps': ['gym'], 'back-extension': ['gym'], 'ab-wheel': ['gym'],
  'bench-press-dumbbell': ['bench'], 'incline-bench-press-dumbbell': ['bench'], 'row-dumbbell': ['bench'], 'chest-fly-dumbbell': ['bench'],
  'bulgarian-split-squat': ['bench'], 'concentration-curl': ['bench'], 'incline-curl-dumbbell': ['bench'], 'shoulder-press-dumbbell': ['bench'],
  'arnold-press': ['bench'], 'bench-dips': ['chair'], 'step-up-dumbbell': ['chair'],
};

type Joint = 'knees' | 'lower_back' | 'shoulders';
const STRESS: Record<string, Joint[]> = {
  'squat-barbell': ['knees', 'lower_back'], 'front-squat': ['knees', 'lower_back'], 'goblet-squat': ['knees'], 'hack-squat': ['knees'],
  'leg-press': ['knees'], 'leg-extension': ['knees'], 'bulgarian-split-squat': ['knees'], 'lunge-dumbbell': ['knees'], 'walking-lunge': ['knees'],
  'bodyweight-squat': ['knees'], 'reverse-lunge-bodyweight': ['knees'], 'step-up-dumbbell': ['knees'], burpee: ['knees'], 'jump-rope': ['knees'],
  'deadlift-barbell': ['lower_back'], 'sumo-deadlift': ['lower_back'], 'romanian-deadlift': ['lower_back'], 'romanian-deadlift-dumbbell': ['lower_back'],
  'bent-over-row-barbell': ['lower_back'], 't-bar-row': ['lower_back'], 'back-extension': ['lower_back'], 'clean-and-press': ['lower_back', 'shoulders'],
  'kettlebell-swing': ['lower_back'], superman: ['lower_back'], 'overhead-press-barbell': ['shoulders', 'lower_back'],
  'shoulder-press-dumbbell': ['shoulders'], 'arnold-press': ['shoulders'], 'shoulder-press-machine': ['shoulders'], 'upright-row': ['shoulders'],
  'dips-chest': ['shoulders'], 'dips-triceps': ['shoulders'], 'bench-dips': ['shoulders'], 'pike-push-up': ['shoulders'],
};

const bySlug = new Map(exerciseLibrary.map((e) => [e.slug, e]));

export function isAvailable(slug: string, a: Pick<ProfileAnswers, 'equipment' | 'pullupBar' | 'limitations'>): boolean {
  const e = bySlug.get(slug);
  if (!e) return false;
  if ((STRESS[slug] ?? []).some((j) => a.limitations.includes(j))) return false;
  if (a.equipment === 'gym') return true;
  const needs = NEEDS[slug] ?? [];
  if (needs.includes('gym')) return false;
  if (needs.includes('pullup_bar') && !a.pullupBar) return false;
  const allowedEq = a.equipment === 'dumbbells' ? ['dumbbell', 'bodyweight', 'none'] : ['bodyweight', 'none'];
  if (!allowedEq.includes(e.equipment)) return false;
  if (needs.includes('bench') && a.equipment !== 'dumbbells') return false;
  return true;
}

/* ---------- slots: a role in a session, filled with the first suitable exercise ---------- */

type Focus = 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'glutes' | 'abs';
interface SlotDef {
  compound: boolean;
  focus: Focus;
  candidates: string[];
}

const SLOTS = {
  squat: { compound: true, focus: 'legs', candidates: ['squat-barbell', 'leg-press', 'hack-squat', 'goblet-squat', 'bulgarian-split-squat', 'lunge-dumbbell', 'step-up-dumbbell', 'bodyweight-squat', 'reverse-lunge-bodyweight', 'hip-thrust', 'glute-bridge', 'single-leg-glute-bridge'] },
  hinge: { compound: true, focus: 'legs', candidates: ['romanian-deadlift', 'deadlift-barbell', 'romanian-deadlift-dumbbell', 'hip-thrust', 'kettlebell-swing', 'single-leg-glute-bridge', 'glute-bridge', 'lying-leg-curl'] },
  hpush: { compound: true, focus: 'chest', candidates: ['bench-press-barbell', 'bench-press-dumbbell', 'chest-press-machine', 'floor-press-dumbbell', 'push-up'] },
  incline: { compound: true, focus: 'chest', candidates: ['incline-bench-press-dumbbell', 'incline-bench-press-barbell', 'chest-press-machine', 'floor-press-dumbbell', 'push-up', 'diamond-push-up'] },
  vpush: { compound: true, focus: 'shoulders', candidates: ['shoulder-press-dumbbell', 'overhead-press-barbell', 'shoulder-press-machine', 'arnold-press', 'pike-push-up', 'lateral-raise-dumbbell', 'lateral-raise-cable'] },
  hpull: { compound: true, focus: 'back', candidates: ['seated-cable-row', 'row-dumbbell', 'bent-over-row-barbell', 'machine-row', 't-bar-row', 'inverted-row', 'reverse-fly-dumbbell', 'superman'] },
  vpull: { compound: true, focus: 'back', candidates: ['lat-pulldown', 'pull-up', 'chin-up', 'lat-pulldown-close', 'straight-arm-pulldown', 'row-dumbbell', 'inverted-row', 'reverse-fly-dumbbell', 'superman'] },
  quad: { compound: false, focus: 'legs', candidates: ['leg-extension', 'goblet-squat', 'bulgarian-split-squat', 'step-up-dumbbell', 'reverse-lunge-bodyweight', 'bodyweight-squat'] },
  ham: { compound: false, focus: 'legs', candidates: ['lying-leg-curl', 'seated-leg-curl', 'romanian-deadlift-dumbbell', 'single-leg-glute-bridge', 'glute-bridge'] },
  glute: { compound: false, focus: 'glutes', candidates: ['hip-thrust', 'cable-kickback', 'hip-abduction', 'glute-bridge', 'single-leg-glute-bridge'] },
  calves: { compound: false, focus: 'legs', candidates: ['standing-calf-raise', 'seated-calf-raise', 'calf-raise-bodyweight'] },
  sideDelts: { compound: false, focus: 'shoulders', candidates: ['lateral-raise-dumbbell', 'lateral-raise-cable', 'pike-push-up'] },
  rearDelts: { compound: false, focus: 'shoulders', candidates: ['face-pull', 'reverse-fly-dumbbell', 'superman'] },
  biceps: { compound: false, focus: 'arms', candidates: ['bicep-curl-dumbbell', 'bicep-curl-barbell', 'hammer-curl', 'cable-curl', 'incline-curl-dumbbell', 'chin-up', 'inverted-row'] },
  triceps: { compound: false, focus: 'arms', candidates: ['triceps-pushdown', 'overhead-triceps-cable', 'overhead-triceps-extension', 'skullcrusher', 'diamond-push-up', 'bench-dips'] },
  chestIso: { compound: false, focus: 'chest', candidates: ['cable-crossover', 'pec-deck', 'chest-fly-dumbbell', 'push-up'] },
  core: { compound: false, focus: 'abs', candidates: ['plank', 'cable-crunch', 'hanging-leg-raise', 'crunch', 'side-plank', 'mountain-climber', 'russian-twist'] },
} satisfies Record<string, SlotDef>;
type SlotName = keyof typeof SLOTS;
type SlotRef = [SlotName, number]; // slot + variant (0 = first choice, 1 = second…)

const DAYS: Record<string, { name: string; nameEn: string; slots: SlotRef[] }> = {
  fbwA: { name: 'FBW A', nameEn: 'Full Body A', slots: [['squat', 0], ['hpush', 0], ['vpull', 0], ['sideDelts', 0], ['biceps', 0], ['core', 0], ['calves', 0]] },
  fbwB: { name: 'FBW B', nameEn: 'Full Body B', slots: [['hinge', 0], ['vpush', 0], ['hpull', 0], ['quad', 0], ['triceps', 0], ['rearDelts', 0], ['core', 1]] },
  fbwC: { name: 'FBW C', nameEn: 'Full Body C', slots: [['squat', 1], ['incline', 0], ['vpull', 1], ['ham', 0], ['chestIso', 0], ['biceps', 1], ['core', 2]] },
  upperA: { name: 'Góra A', nameEn: 'Upper A', slots: [['hpush', 0], ['hpull', 0], ['vpush', 0], ['vpull', 0], ['sideDelts', 0], ['biceps', 0], ['triceps', 0], ['rearDelts', 0]] },
  upperB: { name: 'Góra B', nameEn: 'Upper B', slots: [['incline', 0], ['vpull', 1], ['hpull', 1], ['sideDelts', 1], ['chestIso', 0], ['triceps', 1], ['biceps', 1]] },
  lowerA: { name: 'Dół A', nameEn: 'Lower A', slots: [['squat', 0], ['hinge', 0], ['quad', 0], ['ham', 0], ['calves', 0], ['core', 0]] },
  lowerB: { name: 'Dół B', nameEn: 'Lower B', slots: [['hinge', 1], ['squat', 1], ['glute', 0], ['ham', 1], ['calves', 1], ['core', 1]] },
  push: { name: 'Push (klatka, barki, triceps)', nameEn: 'Push (chest, shoulders, triceps)', slots: [['hpush', 0], ['vpush', 0], ['incline', 0], ['sideDelts', 0], ['triceps', 0], ['chestIso', 0], ['triceps', 1]] },
  pull: { name: 'Pull (plecy, biceps)', nameEn: 'Pull (back, biceps)', slots: [['vpull', 0], ['hpull', 0], ['hpull', 1], ['rearDelts', 0], ['biceps', 0], ['biceps', 1], ['core', 0]] },
  legs: { name: 'Nogi', nameEn: 'Legs', slots: [['squat', 0], ['hinge', 0], ['quad', 0], ['ham', 0], ['glute', 0], ['calves', 0], ['core', 1]] },
  push2: { name: 'Push B', nameEn: 'Push B', slots: [['incline', 0], ['vpush', 1], ['hpush', 1], ['sideDelts', 1], ['triceps', 1], ['chestIso', 1]] },
  pull2: { name: 'Pull B', nameEn: 'Pull B', slots: [['hpull', 1], ['vpull', 1], ['rearDelts', 1], ['biceps', 1], ['biceps', 2], ['core', 2]] },
  legs2: { name: 'Nogi B', nameEn: 'Legs B', slots: [['hinge', 1], ['squat', 1], ['glute', 0], ['ham', 1], ['quad', 1], ['calves', 1]] },
};

export function splitFor(a: ProfileAnswers, lang: Lang = 'pl'): { label: string; days: string[] } {
  const en = lang === 'en';
  switch (Math.min(6, Math.max(2, a.daysPerWeek))) {
    case 2:
      return { label: en ? 'Full body 2× a week' : 'FBW (całe ciało) 2× w tygodniu', days: ['fbwA', 'fbwB'] };
    case 3:
      return a.experience === 'advanced'
        ? { label: en ? 'Push / Pull / Legs 3× a week' : 'Push / Pull / Nogi 3× w tygodniu', days: ['push', 'pull', 'legs'] }
        : { label: en ? 'Full body 3× a week' : 'FBW (całe ciało) 3× w tygodniu', days: ['fbwA', 'fbwB', 'fbwC'] };
    case 4:
      return { label: en ? 'Upper / Lower 4× a week' : 'Góra / Dół 4× w tygodniu', days: ['upperA', 'lowerA', 'upperB', 'lowerB'] };
    case 5:
      return {
        label: en ? 'Upper / Lower + Push / Pull / Legs 5× a week' : 'Góra / Dół + Push / Pull / Nogi 5× w tygodniu',
        days: ['upperA', 'lowerA', 'push', 'pull', 'legs'],
      };
    default:
      return { label: en ? 'Push / Pull / Legs 6× a week' : 'Push / Pull / Nogi 6× w tygodniu', days: ['push', 'pull', 'legs', 'push2', 'pull2', 'legs2'] };
  }
}

/* ---------- sets, reps and rest ---------- */

interface Dose { sets: number; reps: [number, number]; rest: number }

export function doseFor(a: ProfileAnswers, compound: boolean): Dose {
  const beginner = a.experience === 'beginner';
  const advanced = a.experience === 'advanced';
  switch (a.goal) {
    case 'strength':
      return compound ? { sets: beginner ? 3 : advanced ? 5 : 4, reps: beginner ? [5, 8] : [4, 6], rest: 180 } : { sets: 3, reps: [8, 10], rest: 90 };
    case 'muscle':
      return compound ? { sets: advanced ? 4 : 3, reps: [6, 10], rest: 120 } : { sets: beginner ? 2 : 3, reps: [10, 15], rest: 75 };
    case 'fat_loss':
      return compound ? { sets: 3, reps: [10, 12], rest: 75 } : { sets: beginner ? 2 : 3, reps: [12, 15], rest: 45 };
    default:
      return compound ? { sets: 3, reps: [8, 12], rest: 90 } : { sets: beginner ? 2 : 3, reps: [10, 15], rest: 60 };
  }
}

function setsFor(type: ExerciseType, dose: Dose, a: ProfileAnswers): RoutineSet[] {
  const one = (): RoutineSet => {
    switch (type) {
      case 'duration':
        return { type: 'normal', weightKg: null, reps: null, repsMax: null, durationS: a.experience === 'beginner' ? 30 : 45, distanceM: null };
      case 'reps_only':
      case 'weighted_bodyweight': {
        // bodyweight moves: open the range upwards, beginners may do fewer
        const lo = a.experience === 'beginner' ? Math.max(5, dose.reps[0] - 2) : Math.max(6, dose.reps[0]);
        return { type: 'normal', weightKg: null, reps: lo, repsMax: Math.max(lo + 4, dose.reps[1]), durationS: null, distanceM: null };
      }
      default:
        return { type: 'normal', weightKg: null, reps: dose.reps[0], repsMax: dose.reps[1], durationS: null, distanceM: null };
    }
  };
  return Array.from({ length: dose.sets }, one);
}

/** Rough session length: 5 min warm-up, ~40 s per set plus rest, ~1 min to change exercise. */
const minutesFor = (items: { sets: number; rest: number }[]) =>
  5 + items.reduce((m, i) => m + (i.sets * (40 + i.rest)) / 60 + 1, 0);

export interface PlannedExercise {
  slug: string;
  name: string;
  restSeconds: number;
  sets: RoutineSet[];
}
export interface PlannedRoutine {
  key: string;
  name: string;
  notes: string;
  estimatedMinutes: number;
  exercises: PlannedExercise[];
}
export interface Program {
  name: string;
  summary: string;
  routines: PlannedRoutine[];
}

const GOAL_LABEL: Record<Lang, Record<ProfileAnswers['goal'], string>> = {
  pl: { strength: 'siła', muscle: 'budowa mięśni', fat_loss: 'redukcja i kondycja', general: 'ogólna sprawność' },
  en: { strength: 'strength', muscle: 'muscle gain', fat_loss: 'fat loss and conditioning', general: 'general fitness' },
};

export function generateProgram(a: ProfileAnswers, lang: Lang = 'pl'): Program {
  const split = splitFor(a, lang);
  const minExercises = 3;

  const routines = split.days.map((dayKey) => {
    const day = DAYS[dayKey];
    // priority muscles move up (right after the first two lifts) so they survive trimming for time
    const slots = [...day.slots];
    if (a.priorities.length) {
      const head = slots.slice(0, 2);
      const rest = slots.slice(2);
      // priority muscles move up, but heavy compound work still comes before isolation
      const isPri = ([s]: (typeof slots)[number]) => a.priorities.includes(SLOTS[s].focus);
      const byKind = (compound: boolean) => rest.filter(([s]) => SLOTS[s].compound === compound);
      const ordered = [true, false].flatMap((c) => [...byKind(c).filter(isPri), ...byKind(c).filter((x) => !isPri(x))]);
      slots.splice(0, slots.length, ...head, ...ordered);
    }

    const used = new Set<string>();
    const chosen: { slug: string; dose: Dose; focus: Focus }[] = [];
    for (const [slotName, variant] of slots) {
      const slot: SlotDef = SLOTS[slotName];
      const options = slot.candidates.filter((c) => isAvailable(c, a) && !used.has(c));
      if (options.length === 0) continue;
      const slug = options[Math.min(variant, options.length - 1)];
      const dose = { ...doseFor(a, slot.compound) };
      if (a.priorities.includes(slot.focus)) dose.sets += 1;
      const candidate = [...chosen, { slug, dose, focus: slot.focus }];
      if (chosen.length >= minExercises && minutesFor(candidate.map((c) => ({ sets: c.dose.sets, rest: c.dose.rest }))) > a.sessionMinutes) break;
      used.add(slug);
      chosen.push({ slug, dose, focus: slot.focus });
    }
    // heavy restrictions (no equipment + several sore joints) can empty most slots: top up with safe accessory work
    for (const slotName of ['core', 'glute', 'calves', 'ham', 'core'] as const) {
      if (chosen.length >= minExercises) break;
      const slot = SLOTS[slotName];
      const slug = slot.candidates.find((c) => isAvailable(c, a) && !used.has(c));
      if (!slug) continue;
      used.add(slug);
      chosen.push({ slug, dose: { ...doseFor(a, false) }, focus: slot.focus });
    }

    const exercises: PlannedExercise[] = chosen.map(({ slug, dose }) => {
      const e = bySlug.get(slug)!;
      return { slug, name: e.name, restSeconds: dose.rest, sets: setsFor(e.type, dose, a) };
    });
    return {
      key: dayKey,
      name: lang === 'en' ? day.nameEn : day.name,
      notes: routineNotes(a, lang),
      estimatedMinutes: Math.round(minutesFor(chosen.map((c) => ({ sets: c.dose.sets, rest: c.dose.rest })))),
      exercises,
    };
  });

  return {
    name: `${split.label} · ${a.sessionMinutes} min`,
    summary:
      lang === 'en'
        ? `Goal: ${GOAL_LABEL.en[a.goal]}. ${split.label}, about ${a.sessionMinutes} min per workout.`
        : `Cel: ${GOAL_LABEL.pl[a.goal]}. ${split.label}, ok. ${a.sessionMinutes} min na trening.`,
    routines,
  };
}

function routineNotes(a: ProfileAnswers, lang: Lang): string {
  if (lang === 'en') {
    const en = [
      'Warm-up: 5 min of light cardio, then 1–2 lighter sets of the first exercise.',
      'Pick a weight that leaves 1–2 reps in reserve in every set with good form.',
      'Progression: once you hit the top of the rep range in all sets, add weight next time (the app will suggest it).',
    ];
    if (a.experience === 'beginner') en.splice(1, 0, 'Treat the first 2 weeks as technique practice — start lighter than you think.');
    return en.join('\n');
  }
  const lines = [
    'Rozgrzewka: 5 min lekkiego cardio, potem 1–2 lżejsze serie pierwszego ćwiczenia.',
    'Dobierz ciężar tak, by w każdej serii zostały 1–2 powtórzenia zapasu przy poprawnej technice.',
    'Progresja: gdy we wszystkich seriach zrobisz górny zakres powtórzeń, następnym razem dołóż ciężar (apka podpowie).',
  ];
  if (a.experience === 'beginner') lines.splice(1, 0, 'Pierwsze 2 tygodnie traktuj jako naukę techniki — zacznij lżej, niż myślisz.');
  return lines.join('\n');
}
