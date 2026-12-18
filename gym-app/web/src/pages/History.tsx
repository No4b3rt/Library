import { useInfiniteQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { api } from '../lib/api';
import { AktywnoscCard, useAktywnosci } from '../components/AktywnoscCard';
import { WorkoutCard } from '../components/WorkoutCard';
import { t } from '../lib/i18n';

export function History() {
  const q = useInfiniteQuery({
    queryKey: ['workouts'],
    queryFn: ({ pageParam }) => api.workouts(pageParam ?? undefined),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextBefore,
  });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const { aktywnosci, laduje, blad } = useAktywnosci();
  // aktywności starsze niż ostatni wczytany trening pokażą się razem ze starszymi treningami
  const granica = q.hasNextPage ? Date.parse(items.at(-1)!.startedAt) : -Infinity;
  const os = [
    ...items.map((w) => ({ czas: Date.parse(w.startedAt), el: <WorkoutCard key={w.id} w={w} /> })),
    ...(q.data ? aktywnosci : []).map((a) => ({ czas: Date.parse(a.start), el: <AktywnoscCard key={`whoop-${a.id}`} a={a} /> })).filter((x) => x.czas >= granica),
  ].sort((a, b) => b.czas - a.czas);
  return (
    <div className="page">
      <h1>{t('Historia')}</h1>
      {q.isLoading && <p className="muted">{t('Ładowanie…')}</p>}
      {q.error && <p className="error">{q.error.message}</p>}
      {q.data && !laduje && os.length === 0 && (
        <div className="card empty">
          <p style={{ marginTop: 0 }}>{t('Nie masz jeszcze zapisanych treningów.')}</p>
          <Link to="/" className="btn primary">{t('Rozpocznij trening')}</Link>
        </div>
      )}
      {blad && <p className="error small" style={{ margin: 0 }}>{blad.message}</p>}
      {os.map((x) => x.el)}
      {q.hasNextPage && (
        <button className="btn block" disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
          {q.isFetchingNextPage ? t('Ładowanie…') : t('Pokaż starsze')}
        </button>
      )}
    </div>
  );
}
