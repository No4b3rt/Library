import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiError, onDeviceKeyChanged, onSessionExpired, type Me } from './lib/api';
import { zapamietajUzytkownika } from './lib/pamiec';
import './lib/linki'; // reads and removes #zaproszenie= / #reset= before anything else runs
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

// a 401 anywhere (session expired, logged out from another device) → back to the login screen;
// api.ts has already removed the offline copies of this account's data
onSessionExpired(() => {
  queryClient.setQueryData(['me'], undefined);
  queryClient.invalidateQueries({ queryKey: ['me'] });
});

// a login in another tab / the installed app took over the shared session: refresh who is signed in and all data
onDeviceKeyChanged(() => {
  queryClient.invalidateQueries();
});

// the signed-in user is remembered so the app still opens offline (it is cleared on logout and on a 401)
queryClient.getQueryCache().subscribe((e) => {
  if (e.type !== 'updated' || e.query.queryKey[0] !== 'me' || e.action.type !== 'success') return;
  const u = e.query.state.data as Me | undefined;
  if (u?.id) zapamietajUzytkownika(u);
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
