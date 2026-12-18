import { useSyncExternalStore } from 'react';

/**
 * Links from the admin: https://…/#zaproszenie=<token> (invite) and #reset=<token> (new password).
 * Read once when the app starts and removed from the address bar right away (history.replaceState),
 * so the token does not stay in the history, bookmarks or a screenshot of the URL.
 */
export interface LinkStartowy {
  typ: 'zaproszenie' | 'reset';
  token: string;
}

function read(): LinkStartowy | null {
  const m = /^#(zaproszenie|reset)=(.*)$/.exec(location.hash);
  if (!m) return null;
  history.replaceState(history.state, '', location.pathname + location.search);
  let token = m[2];
  try {
    token = decodeURIComponent(token);
  } catch {
    return null;
  }
  token = token.trim();
  if (!/^[A-Za-z0-9._~-]{8,300}$/.test(token)) return null;
  return { typ: m[1] as LinkStartowy['typ'], token };
}

let link: LinkStartowy | null = read();
const listeners = new Set<() => void>();

// a link opened in a tab where the app is already running only changes the hash
window.addEventListener('hashchange', () => {
  const next = read();
  if (next) {
    link = next;
    listeners.forEach((l) => l());
  }
});

export function porzucLink() {
  link = null;
  listeners.forEach((l) => l());
}

export const useLinkStartowy = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => link,
  );
