import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiError } from './lib/api';
import { App } from './App';
import './styles.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
      refetchOnWindowFocus: false,
    },
  },
});

// a 401 anywhere (session expired) → back to the login screen
queryClient.getQueryCache().subscribe((e) => {
  const err = e.query.state.error;
  if (e.type === 'updated' && err instanceof ApiError && err.status === 401 && e.query.queryKey[0] !== 'me') {
    queryClient.setQueryData(['me'], undefined);
    queryClient.invalidateQueries({ queryKey: ['me'] });
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
