import type { ExerciseContent } from '../../lib/api';

/** Angielska wersja ćwiczenia z biblioteki (klucz: slug). content — jak w server/src/db/content (steps, mistakes, tips). */
export interface CwiczenieEn {
  name: string;
  content?: ExerciseContent;
}
