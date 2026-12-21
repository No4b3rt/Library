import { memo, useState } from 'react';
import type { ExerciseLook } from '../lib/api';
import { ExerciseFigure } from '../lib/figure/Figure';
import { animFor } from '../lib/figure/anims';
import thumbSlugs from '../lib/exerciseThumbs.json';
import animVersions from '../lib/animVersions.json';

// slugs with an illustrated thumbnail in public/exercises/<slug>.webp (written by tools/thumbs-ai/generate.py)
const THUMBS = new Set<string>(thumbSlugs as string[]);
// content hash per slug: a re-rendered file gets a new URL, so the CDN and browser cache (1 day) never show the old one
const VERS = animVersions as Record<string, string>;

/** Small still of the exercise with its working muscles highlighted (used in every list).
 *  Illustrated WebP when the slug has one, otherwise the SVG figure. */
export const ExerciseThumb = memo(function ExerciseThumb({ ex, size = 44 }: { ex: Partial<ExerciseLook> & { muscleGroup: string }; size?: number }) {
  const [failed, setFailed] = useState(false);
  const src = ex.slug && THUMBS.has(ex.slug) && !failed ? `/exercises/${ex.slug}.webp${VERS[ex.slug] ? `?v=${VERS[ex.slug]}` : ''}` : null;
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
