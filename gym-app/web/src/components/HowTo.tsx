import type { ExerciseContent } from '../lib/api';

/** Step-by-step technique, common mistakes and tips. */
export function HowTo({ content, description, compact }: { content: ExerciseContent | null; description?: string; compact?: boolean }) {
  if (!content && !description?.trim()) {
    return <p className="muted small">Brak opisu. {compact ? '' : 'Możesz go dodać, edytując ćwiczenie.'}</p>;
  }
  return (
    <div className="howto">
      {description?.trim() && <p className="pre-wrap">{description}</p>}
      {content && (
        <>
          <section>
            <h3>Jak wykonać</h3>
            <ol>{content.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
          </section>
          <section>
            <h3>Najczęstsze błędy</h3>
            <ul className="mistakes">
              {content.mistakes.map((m, i) => {
                const [what, why] = m.split(/\s+—\s+/);
                return <li key={i}><strong>{what}</strong>{why ? <> — {why}</> : null}</li>;
              })}
            </ul>
          </section>
          {!compact && content.tips.length > 0 && (
            <section>
              <h3>Wskazówki</h3>
              <ul className="tips">{content.tips.map((t, i) => <li key={i}>{t}</li>)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
