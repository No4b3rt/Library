import { useEffect, type ReactNode } from 'react';
import { IconClose } from './Icons';
import { t } from '../lib/i18n';

export function Sheet({ title, onClose, full, children, right }: { title?: ReactNode; onClose: () => void; full?: boolean; children: ReactNode; right?: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className={`sheet${full ? ' full' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className={`sheet-header${full ? ' full' : ''}`}>
          <h2 className="ellipsis">{title}</h2>
          <div className="row">
            {right}
            <button className="icon-btn" onClick={onClose} aria-label={t('Zamknij')}><IconClose /></button>
          </div>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

export interface Action {
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  onClick: () => void;
}

export function ActionSheet({ title, actions, onClose }: { title?: string; actions: Action[]; onClose: () => void }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="sheet-actions" style={{ padding: 0 }}>
        {actions.map((a) => (
          <button key={a.label} className={a.danger ? 'danger' : ''} onClick={() => { onClose(); a.onClick(); }}>
            {a.icon}
            {a.label}
          </button>
        ))}
      </div>
    </Sheet>
  );
}

export function Confirm({ title, message, confirmLabel, danger, onConfirm, onClose }: { title: string; message?: ReactNode; confirmLabel: string; danger?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="stack">
        {message && <p className="muted" style={{ margin: '0 0 8px' }}>{message}</p>}
        <button className={`btn block ${danger ? 'danger-fill' : 'primary'}`} onClick={() => { onClose(); onConfirm(); }}>{confirmLabel}</button>
        <button className="btn block" onClick={onClose}>{t('Anuluj')}</button>
      </div>
    </Sheet>
  );
}
