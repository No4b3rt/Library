import { useEffect, useState, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, ApiError, type Me } from './api';
import { ostatniUzytkownik } from './pamiec';

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

/** /api/auth/me is not cached by the service worker — offline (or server down) the last user remembered on this device keeps the app usable */
async function fetchMe(): Promise<Me> {
  try {
    return await api.me();
  } catch (e) {
    if (e instanceof ApiError && (e.status === 0 || e.status >= 500)) {
      const u = ostatniUzytkownik();
      if (u) return u;
    }
    throw e;
  }
}

export const useMe = () => useQuery({ queryKey: ['me'], queryFn: fetchMe, retry: false, staleTime: 5 * 60_000 });
export const useExercises = () => useQuery({ queryKey: ['exercises'], queryFn: api.exercises, staleTime: 5 * 60_000 });
export const useRoutines = () => useQuery({ queryKey: ['routines'], queryFn: api.routines });

// tiny global toast
let toastMsg: string | null = null;
const toastListeners = new Set<() => void>();
let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function toast(msg: string) {
  toastMsg = msg;
  toastListeners.forEach((l) => l());
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastMsg = null;
    toastListeners.forEach((l) => l());
  }, 3000);
}
export const useToast = () =>
  useSyncExternalStore(
    (l) => {
      toastListeners.add(l);
      return () => toastListeners.delete(l);
    },
    () => toastMsg,
  );
