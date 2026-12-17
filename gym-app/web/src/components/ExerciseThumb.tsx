import { memo, useState } from 'react';
import type { ExerciseLook } from '../lib/api';
import { ExerciseFigure } from '../lib/figure/Figure';
import { animFor } from '../lib/figure/anims';
import thumbSlugs from '../lib/exerciseThumbs.json';

// slugs with an illustrated thumbnail in public/exercises/<slug>.webp (written by tools/thumbs-ai/generate.py)
const THUMBS = new Set<string>(thumbSlugs as string[]);

/** Small still of the exercise with its working muscles highlighted (used in every list).
 *  Illustrated WebP when the slug has one, otherwise the SVG figure. */
export const ExerciseThumb = memo(function ExerciseThumb({ ex, size = 44 }: { ex: Partial<ExerciseLook> & { muscleGroup: string }; size?: number }) {
  const [failed, setFailed] = useState(false);
  const src = ex.slug && THUMBS.has(ex.slug) && !failed ? `/exercises/${ex.slug}.webp` : null;
  return (
    <div className="thumb" style={{ width: size, height: size }} aria-hidden>
      {src ? (
        <img src={src} width={size} height={size} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
      ) : (
        <ExerciseFigure anim={animFor(ex)} primary={ex.muscleGroup} secondary={ex.secondaryMuscles ?? []} size={size} frame={0.55} />
      )}
    </div>
  );
});
