import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { and, desc, eq, inArray, lt, ne, sql } from 'drizzle-orm';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { DB } from '../db/index.js';
import type { Config } from '../config.js';
import { dziennik, invites, passwordResets, sessions, users, type DeviceKey } from '../db/schema.js';
import { HttpError } from './http.js';
import { czyPopularne } from './hasla-popularne.js';

/* ------------------------------------------------------------------ hasła */

// scrypt N=2^15, r=8, p=1 → 32 MB pamięci na obliczenie; maxmem z zapasem
const SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const KEYLEN = 32;
const P1 = 'p1$'; // scrypt + HMAC-SHA256 z PASSWORD_PEPPER
const S1 = 's1$'; // scrypt bez pieprzu (tylko dev, gdy PASSWORD_PEPPER nie ustawiony)
export const MAX_NARAZ = 4;

const scryptAsync = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    crypto.scrypt(password.normalize('NFKC'), salt, KEYLEN, SCRYPT, (err, key) => (err ? reject(err) : resolve(key))),
  );

const b64 = (b: Buffer) => b.toString('base64url');
const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
export const hashToken = sha256;
export const newToken = () => crypto.randomBytes(32).toString('base64url');

export interface VerifyResult {
  ok: boolean;
  /** hash w starym formacie (bcrypt / bez pieprzu) — po udanym logowaniu przepisać na p1$ */
  rehash: boolean;
}

/** Polityka haseł przy rejestracji, zmianie i resecie (logowanie przyjmuje każde 1–200 znaków). */
export function passwordProblem(password: string, email: string): string | null {
  if (password.length < 10) return 'Hasło musi mieć co najmniej 10 znaków';
  if (password.length > 200) return 'Hasło może mieć najwyżej 200 znaków';
  if (czyPopularne(password)) return 'To hasło jest zbyt popularne — wybierz inne';
  const local = email.split('@')[0]?.trim().toLowerCase();
  if (local && password.trim().toLowerCase() === local) return 'Hasło nie może być takie samo jak początek adresu e-mail';
  return null;
}

/* --------------------------------------------------------- klucz urządzenia */

const B64URL = /^[A-Za-z0-9_-]{1,64}$/;

/** Sprawdzony klucz publiczny urządzenia (ECDSA P-256 jako JWK) albo null. */
export function parseDeviceKey(jwk: unknown): DeviceKey | null {
  if (!jwk || typeof jwk !== 'object' || Array.isArray(jwk)) return null;
  const j = jwk as Record<string, unknown>;
  if (j.kty !== 'EC' || j.crv !== 'P-256' || typeof j.x !== 'string' || typeof j.y !== 'string') return null;
  if (!B64URL.test(j.x) || !B64URL.test(j.y)) return null;
  const key: DeviceKey = { kty: 'EC', crv: 'P-256', x: j.x, y: j.y };
  try {
    crypto.createPublicKey({ key, format: 'jwk' });
    return key;
  } catch {
    return null;
  }
}

export const PODPIS_OKNO_MS = 30 * 60_000;

/**
 * Nagłówek X-Podpis: `<ts>.<podpis base64url>`, podpis ECDSA-SHA256 (IEEE-P1363, 64 B) z `${ts}|${METODA}|${req.url}`.
 * |teraz − ts| ≤ 30 min.
 */
export function signatureValid(jwk: DeviceKey, req: Pick<FastifyRequest, 'headers' | 'method' | 'url'>, now = Date.now()): boolean {
  const h = req.headers['x-podpis'];
  if (typeof h !== 'string' || h.length > 200) return false;
  const k = h.indexOf('.');
  if (k < 1) return false;
  const ts = h.slice(0, k);
  if (!/^\d{10,16}$/.test(ts) || Math.abs(now - Number(ts)) > PODPIS_OKNO_MS) return false;
  const sigText = h.slice(k + 1);
  if (!/^[A-Za-z0-9_-]+$/.test(sigText)) return false;
  const sig = Buffer.from(sigText, 'base64url');
  if (sig.length !== 64) return false;
  try {
    return crypto.verify(
      'sha256',
      Buffer.from(`${ts}|${req.method}|${req.url}`),
      { key: { ...jwk }, format: 'jwk', dsaEncoding: 'ieee-p1363' },
      sig,
    );
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------- urządzenie */

export function opisUrzadzenia(ua: string | null | undefined): string {
  const s = String(ua || '');
  const sys = /iPhone|iPad/.test(s)
    ? 'iPhone/iPad'
    : /Android/.test(s)
      ? 'Android'
      : /Windows/.test(s)
        ? 'Windows'
        : /Mac OS/.test(s)
          ? 'Mac'
          : /Linux/.test(s)
            ? 'Linux'
            : 'nieznany system';
  const prz = /SamsungBrowser/.test(s)
    ? 'Samsung Internet'
    : /Edg\//.test(s)
      ? 'Edge'
      : /Firefox|FxiOS/.test(s)
        ? 'Firefox'
        : /OPR\//.test(s)
          ? 'Opera'
          : /Chrome|CriOS/.test(s)
            ? 'Chrome'
            : /Safari/.test(s)
              ? 'Safari'
              : 'przeglądarka';
  return `${sys}, ${prz}`;
}

/* ---------------------------------------------------------------- sesje */

export const DNI_SESJI = 30;
const DOBA = 86_400_000;
export const MAKS_SESJI = 20;
const LAST_SEEN_CO_MS = 5 * 60_000;

export interface SessionRow {
  id: string;
  userId: string;
  expiresAt: Date;
  createdAt: Date;
  lastSeen: Date;
  deviceKey: DeviceKey | null;
  userAgent: string | null;
}

/* ------------------------------------------------------------- dziennik */

export async function zapiszDziennik(db: DB, userId: string | null, akcja: string, szczegoly = '', kiedy?: Date) {
  try {
    await db.insert(dziennik).values({ userId, akcja, szczegoly: szczegoly.slice(0, 500), ...(kiedy ? { kiedy } : {}) });
  } catch (e) {
    console.error('[dziennik]', (e as Error).message);
  }
}

export const AKCJE = {
  noweUrzadzenie: 'logowanie na nowym urządzeniu',
  /** złe hasło na istniejącym koncie (bez adresu IP) — do powiadomienia w profilu */
  nieudaneLogowanie: 'nieudane logowanie',
  powiadomieniePrzeczytane: 'powiadomienie bezpieczeństwa przeczytane',
  blokada: 'blokada konta',
  pauza: 'pauza globalna logowań',
  zmianaHasla: 'zmiana hasła',
  wylogowanieInnych: 'wylogowanie innych urządzeń',
  wylogowanieUrzadzenia: 'wylogowanie urządzenia',
  zaproszenieWydane: 'zaproszenie wydane',
  zaproszenieUzyte: 'zaproszenie użyte',
  resetWydany: 'link do zmiany hasła wydany',
  reset: 'reset hasła',
  usuniecieKonta: 'usunięcie konta',
  wylogowanieAdmin: 'wylogowanie wszystkich urządzeń (admin)',
  kontoAdmin: 'konto założone przez administratora',
  noweHasloAdmin: 'nowe hasło nadane przez administratora',
} as const;

/* ------------------------------------------------------- blokada konta */

export const PROBY_KONTA = 5;
const BLOKADA_MIN = 15;
const MAKS_BLOKADA_MIN = 16 * 60;

/** Błędne hasło na koncie: po 5 z rzędu blokada 15 min × 2^n (maks. 16 h). Licznik zerowany po udanym logowaniu. */
export async function accountFailure(db: DB, userId: string) {
  // osobno od licznika blokady: to widzi użytkownik w profilu (zerowane dopiero, gdy przeczyta powiadomienie)
  await zapiszDziennik(db, userId, AKCJE.nieudaneLogowanie);
  const [u] = await db
    .update(users)
    .set({ failedLogins: sql`${users.failedLogins} + 1` })
    .where(eq(users.id, userId))
    .returning({ failedLogins: users.failedLogins, lockCount: users.lockCount });
  if (!u || u.failedLogins < PROBY_KONTA) return;
  const min = Math.min(BLOKADA_MIN * 2 ** u.lockCount, MAKS_BLOKADA_MIN);
  await db
    .update(users)
    .set({ failedLogins: 0, lockCount: u.lockCount + 1, lockUntil: new Date(Date.now() + min * 60_000) })
    .where(eq(users.id, userId));
  await zapiszDziennik(db, userId, AKCJE.blokada, `${min} min`);
}

/** sekundy do końca blokady konta (0 = brak) */
export const lockedFor = (u: { lockUntil: Date | null }) =>
  u.lockUntil ? Math.max(0, Math.ceil((u.lockUntil.getTime() - Date.now()) / 1000)) : 0;

/* ------------------------------------------------------------------ Auth */

/** Usługa logowania jednej instancji aplikacji: hasła (z limitem współbieżności), sesje, ciasteczko, linki od admina. */
export class Auth {
  readonly cookieName: string;
  private inFlight = 0;
  private emailLocks = new Set<string>();
  private dummy: Promise<string> | null = null;

  constructor(
    private db: DB,
    private cfg: Pick<Config, 'https' | 'pepper' | 'baseUrl'>,
  ) {
    this.cookieName = cfg.https ? '__Host-tanq' : 'tanq_session';
  }

  /* ---- współbieżność scrypt ---- */

  private async slot<T>(fn: () => Promise<T>): Promise<T> {
    if (this.inFlight >= MAX_NARAZ) throw new HttpError(429, 'Serwer jest chwilowo zajęty — spróbuj za chwilę', 2);
    this.inFlight++;
    try {
      return await fn();
    } finally {
      this.inFlight--;
    }
  }

  private seal(derived: Buffer): Buffer {
    return crypto.createHmac('sha256', this.cfg.pepper!).update(derived).digest();
  }

  /** p1$ (z pieprzem) albo s1$ (dev bez pieprzu). Liczy się w limicie 4 naraz. */
  hashPassword(password: string): Promise<string> {
    return this.slot(() => this.hashRaw(password));
  }

  private async hashRaw(password: string): Promise<string> {
    const salt = crypto.randomBytes(16);
    const derived = await scryptAsync(password, salt);
    return this.cfg.pepper ? `${P1}${b64(salt)}$${b64(this.seal(derived))}` : `${S1}${b64(salt)}$${b64(derived)}`;
  }

  verifyPassword(password: string, stored: string): Promise<VerifyResult> {
    return this.slot(() => this.verifyRaw(password, stored));
  }

  private async verifyRaw(password: string, stored: string): Promise<VerifyResult> {
    if (stored.startsWith('$2')) {
      // stare konta (bcrypt) — po udanym logowaniu przepisywane na p1$
      const ok = await bcrypt.compare(password, stored);
      return { ok, rehash: ok };
    }
    const pepper = stored.startsWith(P1);
    if (!pepper && !stored.startsWith(S1)) {
      await scryptAsync(password, crypto.randomBytes(16));
      return { ok: false, rehash: false };
    }
    const [saltText, hashText] = stored.slice(3).split('$');
    if (!saltText || !hashText) return { ok: false, rehash: false };
    let derived = await scryptAsync(password, Buffer.from(saltText, 'base64url'));
    if (pepper) {
      if (!this.cfg.pepper) return { ok: false, rehash: false }; // fail-closed: hash z pieprzem, a serwer go nie ma
      derived = this.seal(derived);
    }
    const expected = Buffer.from(hashText, 'base64url');
    const ok = expected.length === derived.length && crypto.timingSafeEqual(expected, derived);
    return { ok, rehash: ok && !pepper && !!this.cfg.pepper };
  }

  /** Ta sama praca co przy prawdziwym koncie (nieznany e-mail, zablokowane konto) — odpowiedź nie zdradza, czy konto istnieje. */
  async verifyDummy(password: string): Promise<void> {
    if (!this.dummy) this.dummy = this.hashRaw('nieistniejace-konto-tanq');
    const d = await this.dummy;
    await this.verifyPassword(password, d);
  }

  /* ---- jedna próba naraz na e-mail ---- */

  async withEmailLock<T>(email: string, fn: () => Promise<T>): Promise<T> {
    const k = email.trim().toLowerCase();
    if (this.emailLocks.has(k)) throw new HttpError(429, 'Chwilę — poprzednia próba jeszcze trwa', 2);
    this.emailLocks.add(k);
    try {
      return await fn();
    } finally {
      this.emailLocks.delete(k);
    }
  }

  /* ---- sesje ---- */

  async createSession(userId: string, deviceKey: DeviceKey, userAgent: string | undefined, kiedy = new Date()): Promise<string> {
    const token = newToken();
    const now = kiedy.getTime();
    await this.db.insert(sessions).values({
      id: hashToken(token),
      userId,
      expiresAt: new Date(now + DNI_SESJI * DOBA),
      createdAt: new Date(now),
      lastSeen: new Date(now),
      deviceKey,
      userAgent: userAgent ? String(userAgent).slice(0, 120) : null,
    });
    // najwyżej 20 sesji na konto — najstarsze wypadają
    const stare = await this.db
      .select({ id: sessions.id })
      .from(sessions)
      .where(eq(sessions.userId, userId))
      .orderBy(desc(sessions.createdAt), desc(sessions.lastSeen))
      .offset(MAKS_SESJI);
    if (stare.length) await this.db.delete(sessions).where(inArray(sessions.id, stare.map((s) => s.id)));
    return token;
  }

  /** Sesja z ciasteczka (bez sprawdzania podpisu) albo null. Token > 100 znaków odrzucany od razu. */
  async readSession(token: string | undefined): Promise<SessionRow | null> {
    if (!token || token.length > 100) return null;
    const [s] = await this.db.select().from(sessions).where(eq(sessions.id, hashToken(token))).limit(1);
    if (!s) return null;
    if (s.expiresAt.getTime() <= Date.now()) {
      await this.db.delete(sessions).where(eq(sessions.id, s.id));
      return null;
    }
    return s as SessionRow;
  }

  /** Po sprawdzonym podpisie: przedłużenie (najwyżej raz na dobę) i ostatnia aktywność. Zwraca true, gdy sesja została przedłużona. */
  async touchSession(s: SessionRow): Promise<boolean> {
    const now = Date.now();
    const renew = s.expiresAt.getTime() - now < (DNI_SESJI - 1) * DOBA;
    const seen = now - s.lastSeen.getTime() > LAST_SEEN_CO_MS;
    if (!renew && !seen) return false;
    await this.db
      .update(sessions)
      .set(renew ? { expiresAt: new Date(now + DNI_SESJI * DOBA), lastSeen: new Date(now) } : { lastSeen: new Date(now) })
      .where(eq(sessions.id, s.id));
    return renew;
  }

  async deleteSessionByToken(token: string | undefined) {
    if (token && token.length <= 100) await this.db.delete(sessions).where(eq(sessions.id, hashToken(token)));
  }

  /** usuwa wszystkie sesje konta poza `exceptId`; zwraca ile usunięto */
  async deleteUserSessions(userId: string, exceptId?: string): Promise<number> {
    const rows = await this.db
      .delete(sessions)
      .where(exceptId ? and(eq(sessions.userId, userId), ne(sessions.id, exceptId)) : eq(sessions.userId, userId))
      .returning({ id: sessions.id });
    return rows.length;
  }

  /* ---- ciasteczko ---- */

  cookieToken(req: FastifyRequest): string | undefined {
    return req.cookies[this.cookieName];
  }

  setCookie(reply: FastifyReply, token: string) {
    reply.setCookie(this.cookieName, token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: this.cfg.https,
      maxAge: DNI_SESJI * 86_400,
    });
  }

  clearCookie(reply: FastifyReply) {
    reply.setCookie(this.cookieName, '', { path: '/', httpOnly: true, sameSite: 'lax', secure: this.cfg.https, maxAge: 0 });
  }

  /* ---- linki od admina ---- */

  async createInvite(note = ''): Promise<{ link: string; wygasa: Date }> {
    const token = newToken();
    const wygasa = new Date(Date.now() + 72 * 3600_000);
    await this.db.insert(invites).values({ hash: hashToken(token), expiresAt: wygasa, note: note.slice(0, 200) });
    await zapiszDziennik(this.db, null, AKCJE.zaproszenieWydane, note.slice(0, 200));
    return { link: `${this.cfg.baseUrl}/#zaproszenie=${token}`, wygasa };
  }

  async createPasswordReset(userId: string): Promise<{ link: string; wygasa: Date }> {
    const token = newToken();
    const wygasa = new Date(Date.now() + 30 * 60_000);
    await this.db.insert(passwordResets).values({ hash: hashToken(token), userId, expiresAt: wygasa });
    await zapiszDziennik(this.db, userId, AKCJE.resetWydany);
    return { link: `${this.cfg.baseUrl}/#reset=${token}`, wygasa };
  }

  /* ---- sprzątanie (co godzinę) ---- */

  async cleanup() {
    const now = new Date();
    await this.db.delete(sessions).where(lt(sessions.expiresAt, now));
    await this.db.delete(invites).where(lt(invites.expiresAt, new Date(now.getTime() - 30 * DOBA)));
    await this.db.delete(passwordResets).where(lt(passwordResets.expiresAt, new Date(now.getTime() - DOBA)));
    await this.db.delete(dziennik).where(lt(dziennik.kiedy, sql`now() - interval '365 days'`));
  }
}
