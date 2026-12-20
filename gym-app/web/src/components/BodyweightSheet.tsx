import { useState } from 'react';
import { numToInput, parseNum } from '../lib/format';
import { validBodyweight } from '../lib/bodyweight';
import { t } from '../lib/i18n';
import { Sheet } from './Sheet';

/** Asks for the body weight: it is part of the load in pull-ups, dips and the like. */
export function BodyweightSheet({ current, onSave, onSkip, onClose }: { current: number | null; onSave: (kg: number) => void; onSkip?: () => void; onClose: () => void }) {
  const [value, setValue] = useState(numToInput(current));
  const kg = parseNum(value);
  const valid = validBodyweight(kg);
  return (
    <Sheet title={current ? t('Ile teraz ważysz?') : t('Ile ważysz?')} onClose={onClose}>
      <form className="stack" style={{ gap: 12 }} onSubmit={(e) => { e.preventDefault(); if (valid) onSave(kg); }}>
        <p className="muted small" style={{ margin: 0 }}>{t('W podciąganiu i dipach podnosisz też siebie. Podaj swoją wagę, a doliczę ją do dołożonych kilogramów.')}</p>
        <div className="field">
          <label htmlFor="bw">{t('Waga ciała (kg)')}</label>
          <input id="bw" className="input" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} onFocus={(e) => e.target.select()} autoFocus autoComplete="off" />
        </div>
        {value.trim() !== '' && !valid && <p className="error" style={{ margin: 0 }}>{t('Wpisz wagę od 25 do 350 kg.')}</p>}
        <button className="btn primary block" disabled={!valid}>{t('Zapisz wagę')}</button>
        {onSkip && <button type="button" className="btn block" onClick={onSkip}>{t('Nie teraz')}</button>}
      </form>
    </Sheet>
  );
}
