import net from 'node:net';
import type { FastifyRequest } from 'fastify';

/**
 * Limity prób i żądań (w pamięci — restart je zeruje), jak w MagShift/Orbicie.
 * Każda mapa ma górny limit rozmiaru i jest sprzątana timerem z unref().
 */

const MAKS_KLUCZY = 10_000;
const loopback = (ip: string) => ip === '127.0.0.1' || ip === '::1';

/**
 * Prawdziwy adres klienta: CF-Connecting-IP tylko wtedy, gdy połączenie przyszło z loopback (cloudflared na tym samym serwerze).
 * Bez trustProxy — X-Forwarded-For jest ignorowany, chyba że `proxyHops` > 0 (TRUST_PROXY_HOPS, hosting za proxy platformy,
 * np. Render): wtedy liczy się adres dopisany przez najdalszego zaufanego pośrednika, czyli `proxyHops`-ty od końca listy
 * (wpisy bliżej początku podaje klient i można je podrobić).
 */
export function clientIp(
  req: Pick<FastifyRequest, 'headers'> & { socket?: { remoteAddress?: string }; raw?: { socket?: { remoteAddress?: string } } },
  proxyHops = 0,
): string {
  const zdalny = String(req.raw?.socket?.remoteAddress ?? req.socket?.remoteAddress ?? '').replace(/^::ffff:/, '');
  const cf = req.headers['cf-connecting-ip'];
  if (loopback(zdalny) && typeof cf === 'string') {
    const v = cf.trim();
    if (v.length <= 64 && net.isIP(v)) return v.replace(/^::ffff:/, '');
  }
  if (proxyHops > 0) {
    const xff = req.headers['x-forwarded-for'];
    const lista = (Array.isArray(xff) ? xff.join(',') : String(xff ?? ''))
      .slice(0, 2000)
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
    const v = lista.length >= proxyHops ? lista[lista.length - proxyHops] : '';
    if (v && v.length <= 64 && net.isIP(v)) return v.replace(/^::ffff:/, '');
  }
  return zdalny || 'nieznany';
}

/** Klucz limitu dla adresu: IPv6 liczony po sieci /64 (jedna osoba ma zwykle całą pulę). */
export function ipKey(ip: string): string {
  const s = String(ip || '').toLowerCase().split('%')[0];
  if (!net.isIPv6(s)) return s || 'nieznany';
  const [a, b] = s.split('::');
  const A = a ? a.split(':') : [];
  const B = b ? b.split(':') : [];
  const g = b === undefined ? A : [...A, ...Array(Math.max(0, 8 - A.length - B.length)).fill('0'), ...B];
  return 'v6:' + g.slice(0, 4).map((x) => (parseInt(x, 16) || 0).toString(16)).join(':');
}

type Clock = () => number;

/** Okno przesuwne: najwyżej `max` zdarzeń w `windowMs` na klucz. */
export class SlidingWindow {
  private m = new Map<string, number[]>();
  private timer: NodeJS.Timeout;

  constructor(
    public max: number,
    public windowMs: number,
    private now: Clock = Date.now,
  ) {
    this.timer = setInterval(() => this.cleanup(), Math.min(windowMs, 10 * 60_000));
    this.timer.unref();
  }

  private recent(key: string): number[] {
    const t = this.now();
    const a = (this.m.get(key) ?? []).filter((x) => t - x < this.windowMs);
    if (a.length) this.m.set(key, a);
    else this.m.delete(key);
    return a;
  }

  /** sekundy do odblokowania (0 = wolno) — bez liczenia */
  retryAfter(key: string): number {
    const a = this.recent(key);
    if (a.length < this.max) return 0;
    return Math.max(1, Math.ceil((a[a.length - this.max] + this.windowMs - this.now()) / 1000));
  }

  /** dolicza zdarzenie */
  add(key: string) {
    if (this.m.size >= MAKS_KLUCZY && !this.m.has(key)) this.cleanup();
    if (this.m.size >= MAKS_KLUCZY && !this.m.has(key)) this.m.clear();
    const a = this.recent(key);
    a.push(this.now());
    this.m.set(key, a);
  }

  /** sprawdza i dolicza naraz: 0 = przepuszczone, >0 = sekundy do odblokowania */
  hit(key: string): number {
    const r = this.retryAfter(key);
    if (r) return r;
    this.add(key);
    return 0;
  }

  reset(key: string) {
    this.m.delete(key);
  }

  cleanup() {
    const t = this.now();
    for (const [k, a] of this.m) if (!a.some((x) => t - x < this.windowMs)) this.m.delete(k);
  }

  stop() {
    clearInterval(this.timer);
  }
}

export const PROBY_IP = 5;
export const OKNO_IP_MS = 15 * 60_000;
export const GLOBALNY_LIMIT = 100;
export const PAUZA_MS = 15 * 60_000;

/**
 * Błędne logowania: na adres 5 / 15 min (IPv6 po /64), globalnie >100 / h ⇒ pauza nowych logowań na 15 min + ALARM w logu.
 * Ten sam licznik adresu liczy złe zaproszenia, złe tokeny resetu i złe hasło przy zmianie / usuwaniu konta.
 */
export class LoginLimiter {
  readonly perIp: SlidingWindow;
  private global: number[] = [];
  private pauseUntil = 0;

  constructor(private now: Clock = Date.now) {
    this.perIp = new SlidingWindow(PROBY_IP, OKNO_IP_MS, now);
  }

  /** sekundy blokady adresu (0 = wolno) */
  ipBlocked(ip: string): number {
    return this.perIp.retryAfter(ipKey(ip));
  }

  /** sekundy globalnej pauzy logowań (0 = brak) */
  globalPause(): number {
    const t = this.now();
    return this.pauseUntil > t ? Math.ceil((this.pauseUntil - t) / 1000) : 0;
  }

  /** dolicza błąd; zwraca true, gdy właśnie włączyła się globalna pauza */
  failure(ip: string): boolean {
    this.perIp.add(ipKey(ip));
    const t = this.now();
    this.global = this.global.filter((x) => t - x < 3600_000);
    this.global.push(t);
    if (this.global.length > GLOBALNY_LIMIT && this.pauseUntil <= t) {
      this.pauseUntil = t + PAUZA_MS;
      this.global = [];
      console.error(`ALARM [logowanie] ponad ${GLOBALNY_LIMIT} błędnych prób w ciągu godziny — nowe logowania wstrzymane na 15 min`);
      return true;
    }
    return false;
  }

  stop() {
    this.perIp.stop();
  }
}

/** Komplet limitów jednej instancji aplikacji. */
export class Limits {
  readonly login: LoginLimiter;
  /** 300 zapisów na godzinę na użytkownika */
  readonly writes: SlidingWindow;
  /** 60 żądań na minutę z jednego adresu do /api/auth/* */
  readonly authPerIp: SlidingWindow;

  constructor(now: Clock = Date.now) {
    this.login = new LoginLimiter(now);
    this.writes = new SlidingWindow(300, 3600_000, now);
    this.authPerIp = new SlidingWindow(60, 60_000, now);
  }

  stop() {
    this.login.stop();
    this.writes.stop();
    this.authPerIp.stop();
  }
}

/** limit ciała żądania dla zapisu treningu / rutyny (globalnie 64 KB) */
export const BIG_BODY = { bodyLimit: 1024 * 1024 };
