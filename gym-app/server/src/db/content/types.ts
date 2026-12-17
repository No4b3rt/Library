export interface ExerciseContent {
  /** Kolejne kroki wykonania, tryb rozkazujący, 2. os. lp. */
  steps: string[];
  /** Najczęstsze błędy techniczne. */
  mistakes: string[];
  /** Wskazówki: oddech, tempo, czucie mięśnia, progresja, wariant łatwiejszy. */
  tips: string[];
}
