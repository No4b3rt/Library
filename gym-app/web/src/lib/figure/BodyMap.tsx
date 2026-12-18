/**
 * Mapa pracujących mięśni na postaci 3D (przód i tył) — ta sama postać co w pętlach ćwiczeń i na grafice treningu.
 *
 * Obrazy: public/share/body-{front,back}.webp — pasek 17 pól (render3d/tools/body_map_layers.py): pole 0 to ciało bez
 * podświetlenia, pola 1…16 to przezroczyste warstwy mięśni w kolejności WARSTWY.
 */
import type { CSSProperties } from 'react';
import { t } from '../i18n';

export const WARSTWY = ['chest', 'shoulders', 'triceps', 'biceps', 'forearms', 'abs', 'back', 'lats', 'traps', 'lower_back', 'glutes', 'quads', 'hamstrings', 'adductors', 'abductors', 'calves'];
export const OBRAZY = { front: '/share/body-front.webp', back: '/share/body-back.webp' } as const;
/** krycie warstwy mięśnia pomocniczego (główny = 1) */
export const KRYCIE_POMOCNICZE = 0.5;

const GORA = new Set(['chest', 'shoulders', 'triceps', 'biceps', 'forearms', 'abs', 'back', 'lats', 'traps', 'lower_back']);

const KARDIO = ['quads', 'hamstrings', 'glutes', 'calves'];

/** Które mięśnie podświetlić: główne wygrywają z pomocniczymi; „całe ciało” i kardio — wszystkie jako pomocnicze. */
export function muscleLevels(primary: string | string[] | undefined, secondary: string[]): Map<string, 'primary' | 'secondary'> {
  const out = new Map<string, 'primary' | 'secondary'>();
  const expand = (m: string) => (m === 'full_body' ? WARSTWY : m === 'cardio' ? KARDIO : [m]);
  for (const m of secondary.flatMap(expand)) out.set(m, 'secondary');
  for (const pm of [primary ?? []].flat()) for (const m of expand(pm)) out.set(m, pm === 'full_body' || pm === 'cardio' ? 'secondary' : 'primary');
  return out;
}

const pole = (n: number): CSSProperties => ({ backgroundPosition: `${(n / WARSTWY.length) * 100}% 0` });

/**
 * crop: gdy pracuje tylko góra ciała, sylwetka kończy się na udach (większa przy tej samej szerokości ekranu).
 * labels: podpisy „Przód” / „Tył”.
 */
export function BodyMap({ primary, secondary = [], crop = false, labels = false, className = '' }: { primary?: string | string[]; secondary?: string[]; crop?: boolean; labels?: boolean; className?: string }) {
  const poziomy = muscleLevels(primary, secondary);
  const gora = crop && poziomy.size > 0 && [...poziomy.keys()].every((m) => GORA.has(m));
  return (
    <div className={`body-map${gora ? ' gora' : ''} ${className}`} role="img" aria-label={t('Mapa pracujących mięśni')}>
      {(['front', 'back'] as const).map((s) => (
        <div key={s} className="body-map-side">
          <div className="body-map-view">
            <div className={`body-map-fig ${s}`}>
              <i style={pole(0)} />
              {(['secondary', 'primary'] as const).flatMap((p) =>
                WARSTWY.map((m, n) => poziomy.get(m) === p && <i key={m} style={{ ...pole(n + 1), opacity: p === 'primary' ? 1 : KRYCIE_POMOCNICZE }} />),
              )}
            </div>
          </div>
          {labels && <span aria-hidden>{s === 'front' ? t('Przód') : t('Tył')}</span>}
        </div>
      ))}
    </div>
  );
}
