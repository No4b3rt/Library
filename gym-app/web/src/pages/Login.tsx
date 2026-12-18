import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../lib/api';
import { fmtClock } from '../lib/format';
import { useNow } from '../lib/hooks';
import { porzucLink, type LinkStartowy } from '../lib/linki';
import { bladHasla, PODPOWIEDZ_HASLA, przyjmijUzytkownika } from '../lib/sesja';
import { t } from '../lib/i18n';
import { JezykWybor } from '../components/JezykWybor';

type Mode = 'login' | 'register' | 'reset';

export function Login({ link }: { link?: LinkStartowy | null }) {
  const qc = useQueryClient();
  const invite = link?.typ === 'zaproszenie' ? link.token : undefined;
  const resetToken = link?.typ === 'reset' ? link.token : undefined;
  const [mode, setMode] = useState<Mode>(resetToken ? 'reset' : invite ? 'register' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [displayName, setName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  /** 429: the button waits until Retry-After has passed */
  const [waitUntil, setWaitUntil] = useState(0);
  const now = useNow(1000);
  const waitS = Math.max(0, Math.ceil((waitUntil - now) / 1000));

  const reg = useQuery({ queryKey: ['rejestracja'], queryFn: api.rejestracja, staleTime: Infinity, retry: 1 });
  const canRegister = !!invite || reg.data?.tryb === 'otwarta';
  const inviteOnly = !invite && reg.data?.tryb === 'zaproszenia';

  const submit = useMutation({
    mutationFn: () => {
      if (mode === 'reset') return api.reset(resetToken!, password);
      if (mode === 'register') return api.register(email.trim(), password, displayName.trim(), invite);
      return api.login(email.trim(), password);
    },
    onSuccess: async (u) => {
      await przyjmijUzytkownika(qc, u);
      porzucLink();
    },
    onError: (e) => {
      if (e instanceof ApiError && e.status === 429 && e.retryAfterS) setWaitUntil(Date.now() + e.retryAfterS * 1000);
    },
  });

  const switchMode = (m: Mode) => {
    setMode(m);
    setFormError(null);
    submit.reset();
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (mode !== 'login') {
      const err = bladHasla(password, mode === 'register' ? email : undefined);
      if (err) return setFormError(err);
      if (mode === 'reset' && password !== password2) return setFormError(t('Hasła nie są takie same.'));
    }
    submit.mutate();
  };

  const cancelLink = () => {
    porzucLink();
    switchMode('login');
  };

  const error = formError ?? submit.error?.message;
  const label = mode === 'login' ? t('Zaloguj się') : mode === 'register' ? t('Załóż konto') : t('Ustaw hasło i zaloguj');

  return (
    <div className="auth">
      <h1 className="logo"><img src="/tanq-wordmark.svg" alt="TANQ" width={1443} height={387} /></h1>
      <p className="muted" style={{ margin: 0 }}>{t('Dziennik treningowy: zapisuj serie, buduj rutyny, bij rekordy.')}</p>

      {mode === 'reset' ? (
        <div className="stack" style={{ gap: 4 }}>
          <h2 style={{ margin: 0 }}>{t('Ustaw nowe hasło')}</h2>
          <p className="small muted" style={{ margin: 0 }}>{t('Link jest jednorazowy i ważny 30 minut. Po zmianie hasła wszystkie inne urządzenia zostaną wylogowane.')}</p>
        </div>
      ) : canRegister ? (
        <div className="tabs">
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => switchMode('login')}>{t('Logowanie')}</button>
          <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => switchMode('register')}>{t('Rejestracja')}</button>
        </div>
      ) : null}

      {mode === 'register' && invite && <p className="small notice" style={{ margin: 0 }}>{t('Masz zaproszenie do TANQ — załóż konto, żeby zacząć.')}</p>}

      <form className="stack" style={{ gap: 12 }} onSubmit={onSubmit}>
        {mode === 'register' && (
          <div className="field">
            <label htmlFor="name">{t('Imię lub pseudonim')}</label>
            <input id="name" className="input" value={displayName} onChange={(e) => setName(e.target.value)} required maxLength={60} autoComplete="nickname" />
          </div>
        )}
        {mode !== 'reset' && (
          <div className="field">
            <label htmlFor="email">{mode === 'login' ? t('Login lub e-mail') : t('E-mail')}</label>
            <input
              id="email"
              className="input"
              type={mode === 'login' ? 'text' : 'email'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              maxLength={200}
              autoComplete={mode === 'login' ? 'username' : 'email'}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
          </div>
        )}
        <div className="field">
          <label htmlFor="password">{mode === 'reset' ? t('Nowe hasło') : t('Hasło')}</label>
          <input id="password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required maxLength={200} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          {mode !== 'login' && <span className="tiny muted">{PODPOWIEDZ_HASLA}</span>}
        </div>
        {mode === 'reset' && (
          <div className="field">
            <label htmlFor="password2">{t('Powtórz nowe hasło')}</label>
            <input id="password2" className="input" type="password" value={password2} onChange={(e) => setPassword2(e.target.value)} required maxLength={200} autoComplete="new-password" />
          </div>
        )}
        {error && <p className="error" role="alert" style={{ margin: 0 }}>{error}</p>}
        <button className="btn primary block" disabled={submit.isPending || waitS > 0}>
          {waitS > 0 ? t('Spróbuj ponownie za {czas}', { czas: fmtClock(waitS) }) : submit.isPending ? t('Chwileczkę…') : label}
        </button>
        {link && (
          <button type="button" className="btn ghost block" onClick={cancelLink}>
            {mode === 'reset' ? t('Anuluj — pamiętam hasło') : t('Anuluj — mam już konto')}
          </button>
        )}
      </form>

      {mode === 'login' && inviteOnly && (
        <p className="small muted center" style={{ margin: 0 }}>{t('Konta w TANQ zakłada administrator — poproś go o login i hasło.')}</p>
      )}

      <div style={{ alignSelf: 'center', width: 220, maxWidth: '100%' }}>
        <JezykWybor />
      </div>
    </div>
  );
}
