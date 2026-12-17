import { useInfiniteQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { api } from '../lib/api';
import { WorkoutCard } from '../components/WorkoutCard';

export function History() {
  const q = useInfiniteQuery({
    queryKey: ['workouts'],
    queryFn: ({ pageParam }) => api.workouts(pageParam ?? undefined),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextBefore,
  });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <div className="page">
      <h1>Historia</h1>
      {q.isLoading && <p className="muted">Ładowanie…</p>}
      {q.error && <p className="error">{q.error.message}</p>}
      {!q.isLoading && items.length === 0 && (
        <div className="card empty">
          <p style={{ marginTop: 0 }}>Nie masz jeszcze zapisanych treningów.</p>
          <Link to="/" className="btn primary">Rozpocznij trening</Link>
        </div>
      )}
      {items.map((w) => <WorkoutCard key={w.id} w={w} />)}
      {q.hasNextPage && (
        <button className="btn block" disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
          {q.isFetchingNextPage ? 'Ładowanie…' : 'Pokaż starsze'}
        </button>
      )}
    </div>
  );
}
