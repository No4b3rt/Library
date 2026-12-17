import { memo } from 'react';
import type { ExerciseLook } from '../lib/api';
import { ExerciseFigure } from '../lib/figure/Figure';
import { animFor } from '../lib/figure/anims';

/** Small still of the exercise with its working muscles highlighted (used in every list). */
export const ExerciseThumb = memo(function ExerciseThumb({ ex, size = 44 }: { ex: Partial<ExerciseLook> & { muscleGroup: string }; size?: number }) {
  return (
    <div className="thumb" style={{ width: size, height: size }} aria-hidden>
      <ExerciseFigure anim={animFor(ex)} primary={ex.muscleGroup} secondary={ex.secondaryMuscles ?? []} size={size} frame={0.55} />
    </div>
  );
});
