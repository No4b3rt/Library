import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export function Login() {
  const qc = useQueryClient();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setName] = useState('');
  const submit = useMutation({
    mutationFn: () => (mode === 'login' ? api.login(email, password) : api.register(email, password, displayName)),
    onSuccess: (u) => qc.setQueryData(['me'], u),
  });
  return (
    <div className="auth">
      <h1 className="logo"><img src="/tanq-wordmark.svg" alt="TANQ" width={1443} height={387} /></h1>
      <p className="muted" style={{ margin: 0 }}>Dziennik treningowy: zapisuj serie, buduj rutyny, bij rekordy.</p>
      <div className="tabs">
        <button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Logowanie</button>
        <button className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Rejestracja</button>
      </div>
      <form className="stack" style={{ gap: 12 }} onSubmit={(e) => { e.preventDefault(); submit.mutate(); }}>
        {mode === 'register' && (
          <div className="field">
            <label htmlFor="name">Imię lub pseudonim</label>
            <input id="name" className="input" value={displayName} onChange={(e) => setName(e.target.value)} required maxLength={60} autoComplete="nickname" />
          </div>
        )}
        <div className="field">
          <label htmlFor="email">E-mail</label>
          <input id="email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </div>
        <div className="field">
          <label htmlFor="password">Hasło</label>
          <input id="password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          {mode === 'register' && <span className="tiny muted">Minimum 8 znaków</span>}
        </div>
        {submit.error && <p className="error" style={{ margin: 0 }}>{submit.error.message}</p>}
        <button className="btn primary block" disabled={submit.isPending}>{mode === 'login' ? 'Zaloguj się' : 'Załóż konto'}</button>
      </form>
    </div>
  );
}
