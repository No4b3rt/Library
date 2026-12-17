import type { ExerciseType } from '../lib/api';

/** Column layout per exercise type — shared by the active workout and the routine editor. */
export interface Column {
  key: 'weight' | 'reps' | 'duration' | 'distance';
  label: string;
  inputMode: 'decimal' | 'numeric' | 'text';
  placeholder?: string;
}

export function columnsFor(type: ExerciseType): Column[] {
  switch (type) {
    case 'weight_reps':
      return [{ key: 'weight', label: 'kg', inputMode: 'decimal' }, { key: 'reps', label: 'Powt.', inputMode: 'numeric' }];
    case 'weighted_bodyweight':
      return [{ key: 'weight', label: '+kg', inputMode: 'decimal' }, { key: 'reps', label: 'Powt.', inputMode: 'numeric' }];
    case 'reps_only':
      return [{ key: 'reps', label: 'Powt.', inputMode: 'numeric' }];
    case 'duration':
      return [{ key: 'duration', label: 'Czas', inputMode: 'text', placeholder: '0:00' }];
    case 'distance_duration':
      return [{ key: 'distance', label: 'km', inputMode: 'decimal' }, { key: 'duration', label: 'Czas', inputMode: 'text', placeholder: '0:00' }];
  }
}

/** "1", "2", … for working sets; W / D / F for warm-up, drop and failure sets. */
export function setLabels(types: string[]): string[] {
  let n = 0;
  return types.map((t) => (t === 'warmup' ? 'W' : t === 'drop' ? 'D' : t === 'failure' ? 'F' : String(++n)));
}
