/**
 * Device key (same scheme as MagShift): a NON-extractable ECDSA P-256 key pair kept in IndexedDB.
 * The public half goes to the server as JWK (`deviceKey`) on login / register / reset; every /api request
 * is then signed with the private half, so a stolen session cookie alone is useless on another device.
 */

const DB_NAME = 'tanq-urzadzenie';
const STORE = 'klucze';
const KEY = 'aktualny';

export interface DeviceKey {
  kty: 'EC';
  crv: 'P-256';
  x: string;
  y: string;
}

/** undefined = not read from IndexedDB yet */
let cached: CryptoKeyPair | null | undefined;

export const urzadzenieObslugiwane = () => typeof crypto !== 'undefined' && !!crypto.subtle && typeof indexedDB !== 'undefined';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE);
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function idb<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      let result: T;
      req.onsuccess = () => { result = req.result; };
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

async function readPair(): Promise<CryptoKeyPair | null> {
  if (cached !== undefined) return cached;
  try {
    const v = await idb<unknown>('readonly', (s) => s.get(KEY));
    const p = v as CryptoKeyPair | undefined;
    cached = p && p.privateKey && p.publicKey ? p : null;
  } catch {
    cached = null;
  }
  return cached;
}

const publicX = async (p: CryptoKeyPair) => {
  try {
    const j = await crypto.subtle.exportKey('jwk', p.publicKey);
    return j.x ?? '';
  } catch {
    return '';
  }
};

/**
 * Reads the pair from IndexedDB again. The key and the session cookie are shared by every tab and the installed PWA:
 * a login in another context replaces both, and this tab would keep signing with a stale key. Returns true when the
 * stored key differs from the one this tab used (worth retrying the request once).
 */
export async function przeladujPare(): Promise<boolean> {
  const before = cached;
  cached = undefined;
  const now = await readPair();
  if (!now) {
    // IndexedDB unavailable (private mode) or emptied by a logout elsewhere — nothing newer to sign with
    cached = before ?? null;
    return false;
  }
  if (!before) return true;
  return (await publicX(before)) !== (await publicX(now));
}

export const b64url = (buf: ArrayBuffer) => {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/** A fresh key pair that is NOT saved yet — saved with `zapiszPare` only after the server accepted it. */
export async function nowaPara(): Promise<{ para: CryptoKeyPair; deviceKey: DeviceKey }> {
  if (!urzadzenieObslugiwane()) throw new Error('Ta przeglądarka nie obsługuje bezpiecznego logowania (wymagane HTTPS i aktualna przeglądarka).');
  const para = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify'])) as CryptoKeyPair;
  // the public half of a pair is always exportable, the private one is not (extractable: false)
  const jwk = await crypto.subtle.exportKey('jwk', para.publicKey);
  if (jwk.kty !== 'EC' || jwk.crv !== 'P-256' || !jwk.x || !jwk.y) throw new Error('Nie udało się utworzyć klucza urządzenia.');
  return { para, deviceKey: { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y } };
}

export async function zapiszPare(para: CryptoKeyPair): Promise<void> {
  cached = para; // works for this tab even when IndexedDB is unavailable (e.g. private mode)
  try {
    await idb('readwrite', (s) => s.put(para, KEY));
  } catch {
    /* kept in memory only */
  }
}

export async function clear(): Promise<void> {
  cached = null;
  try {
    await idb('readwrite', (s) => s.delete(KEY));
  } catch {
    /* nothing stored */
  }
}

/**
 * Signs `${ts}|${METHOD}|${path}` with the device key. Returns the base64url of the raw IEEE-P1363
 * signature (64 bytes — what WebCrypto ECDSA produces), or null when this device has no key.
 */
export async function sign(ts: number, method: string, path: string): Promise<string | null> {
  const p = await readPair();
  if (!p) return null;
  const data = new TextEncoder().encode(`${ts}|${method.toUpperCase()}|${path}`);
  return b64url(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, p.privateKey, data));
}
