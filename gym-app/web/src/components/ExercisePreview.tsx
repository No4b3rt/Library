import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { api, type Exercise } from '../lib/api';
import { equipment, muscle } from '../lib/labels';
import { ExerciseFigure } from '../lib/figure/Figure';
import { animFor } from '../lib/figure/anims';
import { MuscleMap } from '../lib/figure/MuscleMap';
import { Sheet } from './Sheet';
import { HowTo } from './HowTo';
import { t } from '../lib/i18n';
import thumbSlugs from '../lib/exerciseThumbs.json';

// slugi z ilustracją: public/exercises/<slug>.webp (kafelek) i public/exercises/hero/<slug>.webp (duży obraz)
const ILUSTROWANE = new Set<string>(thumbSlugs as string[]);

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
  const [blad, setBlad] = useState(false);
  if (e.slug && ILUSTROWANE.has(e.slug) && !blad) {
    return (
      <div className="hero-figure hero-ilustracja">
        <img src={`/exercises/hero/${e.slug}.webp`} alt="" width={640} height={640} decoding="async" onError={() => setBlad(true)} />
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
      <MuscleMap primary={primary} secondary={secondary} size={150} />
      <dl>
        <dt>{t('Główne')}</dt>
        <dd><span className="dot primary" />{muscle(primary)}</dd>
        {secondary.length > 0 && (
          <>
            <dt>{t('Pomocnicze')}</dt>
            <dd><span className="dot secondary" />{secondary.map(muscle).join(', ')}</dd>
          </>
        )}
        {equipmentKey && (
          <>
            <dt>{t('Sprzęt')}</dt>
            <dd>{equipment(equipmentKey)}</dd>
          </>
        )}
      </dl>
    </div>
  );
}
