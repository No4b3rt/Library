import type { User } from './api';

/** Cache Storage used by the service worker for exercises and routines (see vite.config.ts) */
export const OFFLINE_CACHE = 'api-offline';

/** last signed-in user — lets the app open offline in the gym (cleared on logout and on a 401) */
const USER_KEY = 'tanq.user.v1';
/** id of the last account used on this device — survives a 401, used to spot a different person logging in */
const OWNER_KEY = 'tanq.owner.v1';

export async function usunPamiecOffline(): Promise<void> {
  try {
    if (typeof caches !== 'undefined') await caches.delete(OFFLINE_CACHE);
  } catch {
    /* no Cache Storage */
  }
}

export function ostatniUzytkownik(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const u = JSON.parse(raw) as User;
    return u && typeof u.id === 'string' && typeof u.email === 'string' ? u : null;
  } catch {
    return null;
  }
}

export function zapamietajUzytkownika(u: User & { bezpieczenstwo?: unknown }): void {
  try {
    // security notices are never shown from a stale copy
    const { bezpieczenstwo: _, ...rest } = u;
    localStorage.setItem(USER_KEY, JSON.stringify(rest));
    localStorage.setItem(OWNER_KEY, u.id);
  } catch {
    /* storage full / blocked */
  }
}

export function zapomnijUzytkownika(): void {
  try {
    localStorage.removeItem(USER_KEY);
  } catch {
    /* ignore */
  }
}

export const poprzedniWlasciciel = (): string | null => {
  try {
    return localStorage.getItem(OWNER_KEY);
  } catch {
    return null;
  }
};
