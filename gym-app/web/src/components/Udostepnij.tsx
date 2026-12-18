import { useEffect, useState } from 'react';
import type { Workout } from '../lib/api';
import { grafikaTreningu, nazwaPliku } from '../lib/grafikaTreningu';
import { toast } from '../lib/hooks';
import { t } from '../lib/i18n';
import { Sheet } from './Sheet';
import { IconShare } from './Icons';

/** Podgląd grafiki treningu + systemowe „Udostępnij” (telefon) i zapis pliku. */
export function Udostepnij({ w, onClose }: { w: Workout; onClose: () => void }) {
  const [g, setG] = useState<{ plik: File; url: string } | null>(null);
  const [blad, setBlad] = useState('');

  // plik gotowy przed dotknięciem przycisku: navigator.share działa tylko bezpośrednio po geście użytkownika
  useEffect(() => {
    let url = '';
    let koniec = false;
    grafikaTreningu(w).then(
      (b) => {
        if (koniec) return;
        url = URL.createObjectURL(b);
        setG({ plik: new File([b], nazwaPliku(w), { type: 'image/png' }), url });
      },
      (e: Error) => !koniec && setBlad(e.message),
    );
    return () => {
      koniec = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [w]);

  const mozna = !!g && typeof navigator.canShare === 'function' && navigator.canShare({ files: [g.plik] });
  const udostepnij = () =>
    navigator.share({ files: [g!.plik] }).catch((e: Error) => {
      if (e.name !== 'AbortError') toast(t('Nie udało się udostępnić — zapisz obraz'));
    });

  return (
    <Sheet title={t('Grafika treningu')} onClose={onClose}>
      <div className="stack" style={{ gap: 12 }}>
        {g ? (
          <img src={g.url} alt={t('Podsumowanie treningu {nazwa}', { nazwa: w.name })} style={{ width: '100%', aspectRatio: '3 / 2', borderRadius: 10, display: 'block' }} />
        ) : (
          <div className="muted center" style={{ aspectRatio: '3 / 2', display: 'grid', placeItems: 'center' }}>{blad || t('Przygotowuję grafikę…')}</div>
        )}
        {mozna && <button className="btn primary block" onClick={udostepnij}><IconShare width={18} height={18} /> {t('Udostępnij')}</button>}
        {g && <a className={`btn block${mozna ? '' : ' primary'}`} href={g.url} download={g.plik.name}>{t('Zapisz obraz')}</a>}
        <p className="small muted" style={{ margin: 0 }}>{t('W Stravie: otwórz aktywność, wybierz edycję i dodaj ten obraz jako zdjęcie.')}</p>
      </div>
    </Sheet>
  );
}
