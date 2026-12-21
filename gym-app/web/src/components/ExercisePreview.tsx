import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { api, type Exercise } from '../lib/api';
import { equipment, muscle } from '../lib/labels';
import { ExerciseFigure } from '../lib/figure/Figure';
import { animFor } from '../lib/figure/anims';
import { BodyMap } from '../lib/figure/BodyMap';
import { Sheet } from './Sheet';
import { HowTo } from './HowTo';
import { t } from '../lib/i18n';
import animSlugs from '../lib/exerciseAnims.json';
import animVersions from '../lib/animVersions.json';

// slugs with a rendered 3D loop in public/anim/<slug>.{webm,mp4} + _poster.webp (render3d/render_exercise.py)
const ANIMS = new Set<string>(animSlugs as string[]);
// content hash per slug: a re-rendered loop gets a new URL, so the CDN and browser cache (1 day) never show the old one
const VERS = animVersions as Record<string, string>;
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Quick look at an exercise from the picker: animation, muscles and how-to, without leaving the workout. */
export function ExercisePreview({ e, onClose, onAdd, addLabel = t('Dodaj') }: { e: Exercise; onClose: () => void; onAdd?: () => void; addLabel?: string }) {
  const q = useQuery({ queryKey: ['exercise', e.id], queryFn: () => api.exercise(e.id) });
  const detail = q.data?.exercise;
  return (
    <Sheet title={e.name} onClose={onClose}>
      <div className="stack" style={{ gap: 14 }}>
        <ExerciseHero e={e} />
        <MusclesSummary primary={e.muscleGroup} secondary={e.secondaryMuscles} equipmentKey={e.equipment} />
        {q.isLoading && <p className="muted small">{t('Ładowanie opisu…')}</p>}
        {detail && <HowTo content={detail.content} description={detail.description} compact />}
        <div className="row" style={{ gap: 8 }}>
          <Link className="btn grow" to={`/exercises/${e.id}`} onClick={onClose}>{t('Szczegóły i historia')}</Link>
          {onAdd && <button className="btn primary grow" onClick={onAdd}>{addLabel}</button>}
        </div>
      </div>
    </Sheet>
  );
}

export function ExerciseHero({ e }: { e: Pick<Exercise, 'slug' | 'muscleGroup' | 'secondaryMuscles' | 'equipment'> }) {
  const [failed, setFailed] = useState(false);
  if (e.slug && ANIMS.has(e.slug) && !failed) {
    const base = `/anim/${e.slug}`;
    const still = reducedMotion();
    const v = VERS[e.slug] ? `?v=${VERS[e.slug]}` : '';
    return (
      <div className="hero-figure hero-video">
        <video
          key={e.slug}
          autoPlay={!still}
          loop
          muted
          playsInline
          preload="auto"
          poster={`${base}_poster.webp${v}`}
          aria-hidden
          onError={() => setFailed(true)}
        >
          <source src={`${base}.webm${v}`} type="video/webm" />
          <source src={`${base}.mp4${v}`} type="video/mp4" onError={() => setFailed(true)} />
        </video>
      </div>
    );
  }
  return (
    <div className="hero-figure">
      <ExerciseFigure anim={animFor(e)} primary={e.muscleGroup} secondary={e.secondaryMuscles} animate size={220} />
    </div>
  );
}

export function MusclesSummary({ primary, secondary, equipmentKey }: { primary: string; secondary: string[]; equipmentKey?: string }) {
  return (
    <div className="muscles-summary">
      <BodyMap primary={primary} secondary={secondary} crop labels />
      <dl>
        <div>
          <dt><span className="dot primary" />{t('Główne')}</dt>
          <dd>{muscle(primary)}</dd>
        </div>
        {secondary.length > 0 && (
          <div>
            <dt><span className="dot secondary" />{t('Pomocnicze')}</dt>
            <dd>{secondary.map(muscle).join(', ')}</dd>
          </div>
        )}
        {equipmentKey && (
          <div>
            <dt>{t('Sprzęt')}</dt>
            <dd>{equipment(equipmentKey)}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
