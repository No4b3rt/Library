import crypto from 'node:crypto';

/**
 * Szyfrowanie tokenów OAuth w bazie: AES-256-GCM, klucz wyprowadzony (HKDF) z PASSWORD_PEPPER — pieprzu nie ma
 * w kopiach bazy, więc sama kopia nie daje dostępu do kont Strava/WHOOP. Bez pieprzu (tylko dev) klucz stały.
 */
export class Szyfr {
  private key: Buffer;

  constructor(pepper: Buffer | null) {
    const ikm = pepper ?? Buffer.from('tanq-dev-bez-pieprzu');
    this.key = Buffer.from(crypto.hkdfSync('sha256', ikm, Buffer.alloc(0), 'tanq-integracje-v1', 32));
  }

  zaszyfruj(tekst: string): string {
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv('aes-256-gcm', this.key, iv);
    const dane = Buffer.concat([c.update(tekst, 'utf8'), c.final()]);
    return ['v1', iv.toString('base64url'), dane.toString('base64url'), c.getAuthTag().toString('base64url')].join('.');
  }

  odszyfruj(zapis: string): string {
    const [v, iv, dane, tag] = zapis.split('.');
    if (v !== 'v1' || !iv || dane === undefined || !tag) throw new Error('zły zapis tokenu');
    const d = crypto.createDecipheriv('aes-256-gcm', this.key, Buffer.from(iv, 'base64url'));
    d.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([d.update(Buffer.from(dane, 'base64url')), d.final()]).toString('utf8');
  }
}
