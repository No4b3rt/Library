import type { QueryClient } from '@tanstack/react-query';
import { api, type Me } from './api';
import { clear as clearDeviceKey } from './urzadzenie';
import { poprzedniWlasciciel, usunPamiecOffline, zapamietajUzytkownika, zapomnijUzytkownika } from './pamiec';
import { getActiveWorkout, workoutActions } from './activeWorkout';
import { t } from './i18n';

/** Password policy of the server (register, change, reset) — checked here first for a clear message. */
export function bladHasla(password: string, email?: string): string | null {
  if (password.length < 10) return t('Hasło musi mieć co najmniej 10 znaków.');
  if (password.length > 200) return t('Hasło może mieć najwyżej 200 znaków.');
  const local = email?.split('@')[0]?.trim().toLowerCase();
  if (local && password.trim().toLowerCase() === local) return t('Hasło nie może być takie samo jak początek adresu e-mail.');
  return null;
}

export const PODPOWIEDZ_HASLA = t('Minimum 10 znaków. Najłatwiej zapamiętać kilka słów, np. „ciężar-ławka-poniedziałek”.');

/**
 * After a successful login / register / reset: a different account than the last one on this device
 * must not see the previous person's offline data or unfinished workout.
 */
export async function przyjmijUzytkownika(qc: QueryClient, u: Me): Promise<void> {
  const prev = poprzedniWlasciciel();
  if (prev && prev !== u.id) {
    await usunPamiecOffline();
    if (getActiveWorkout()) workoutActions.discard();
  }
  zapamietajUzytkownika(u);
  // nothing from an earlier session stays in memory
  qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' });
  qc.setQueryData(['me'], u);
  // full /me (with the security notices) — also the first request signed with the new device key
  qc.invalidateQueries({ queryKey: ['me'] });
}

/** Wipes everything this device keeps about the session, then starts the app clean. */
async function wyczyscIUruchomPonownie(qc: QueryClient): Promise<void> {
  await usunPamiecOffline();
  await clearDeviceKey();
  zapomnijUzytkownika();
  qc.cancelQueries();
  qc.clear();
  // a reload drops anything still held in memory (and lands on the login screen)
  location.replace('/');
}

/**
 * Logout: tells the server (while the device key still exists to sign the call), then clears local data —
 * including an unfinished workout, so the next person on a shared device does not see it.
 * Offline the local cleanup still logs this device out — without the key the cookie is useless.
 */
export async function wyloguj(qc: QueryClient): Promise<void> {
  try {
    await api.logout();
  } catch {
    /* offline / already logged out */
  }
  if (getActiveWorkout()) workoutActions.discard();
  await wyczyscIUruchomPonownie(qc);
}

/** After the account was deleted on the server. */
export async function poUsunieciuKonta(qc: QueryClient): Promise<void> {
  if (getActiveWorkout()) workoutActions.discard();
  await wyczyscIUruchomPonownie(qc);
}
