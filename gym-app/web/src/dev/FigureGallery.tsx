import { ExerciseFigure } from '../lib/figure/Figure';
import { ANIM_BY_SLUG } from '../lib/figure/anims';
import { MuscleMap } from '../lib/figure/MuscleMap';

/** Dev-only sheet of every exercise animation (start + end pose) for visual review. */
export default function FigureGallery() {
  const only = new URLSearchParams(location.search).get('only')?.split(',');
  const slugs = Object.keys(ANIM_BY_SLUG).filter((s) => !only || only.includes(s));
  if (new URLSearchParams(location.search).has('map')) {
    const sets: [string, string[]][] = [['chest', ['triceps', 'shoulders']], ['back', ['lats', 'biceps', 'traps']], ['quads', ['glutes', 'adductors', 'hamstrings']], ['glutes', ['hamstrings', 'lower_back', 'abductors']], ['abs', ['forearms', 'calves']], ['full_body', []]];
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, padding: 6, background: '#0f1012' }}>
        {sets.map(([pm, sec]) => <div key={pm} style={{ background: '#17181b', color: '#aaa', fontSize: 10 }}>{pm}<MuscleMap primary={pm} secondary={sec} size={200} /></div>)}
      </div>
    );
  }
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, padding: 6, background: '#0f1012' }}>
      {slugs.map((slug) => (
        <div key={slug} style={{ background: '#17181b', borderRadius: 8, padding: 4 }}>
          <div style={{ fontSize: 10, color: '#aaa' }}>{slug} · {ANIM_BY_SLUG[slug]}</div>
          <div style={{ display: 'flex' }}>
            <ExerciseFigure anim={ANIM_BY_SLUG[slug]} frame={0} size={110} className="dev-fig" />
            <ExerciseFigure anim={ANIM_BY_SLUG[slug]} frame={1} size={110} className="dev-fig" />
          </div>
        </div>
      ))}
    </div>
  );
}
