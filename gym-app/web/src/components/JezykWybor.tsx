import { JEZYKI, jezyk, ustawJezyk } from '../lib/i18n';

/** Przełącznik języka (zapis na tym urządzeniu + przeładowanie). Nazwy języków celowo bez tłumaczenia. */
export function JezykWybor() {
  return (
    <div className="tabs" role="group" aria-label="Język / Language">
      {JEZYKI.map((j) => (
        <button key={j.kod} type="button" className={j.kod === jezyk ? 'active' : ''} aria-pressed={j.kod === jezyk} onClick={() => ustawJezyk(j.kod)}>
          {j.nazwa}
        </button>
      ))}
    </div>
  );
}
