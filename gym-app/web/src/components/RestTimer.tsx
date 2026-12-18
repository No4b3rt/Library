import { useEffect, useRef } from 'react';
import { useRestTimer, workoutActions } from '../lib/activeWorkout';
import { fmtClock } from '../lib/format';
import { useNow } from '../lib/hooks';
import { t } from '../lib/i18n';

function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.25, 0.5].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.18);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.2);
    });
    setTimeout(() => ctx.close(), 1000);
  } catch {
    /* audio not available */
  }
}

/** Mounted once globally: signals the end of rest even when another tab of the app is open. */
export function RestTimerWatcher() {
  const rest = useRestTimer();
  const now = useNow(250);
  const fired = useRef<number | null>(null);
  useEffect(() => {
    if (rest && now >= rest.endsAt && fired.current !== rest.endsAt) {
      fired.current = rest.endsAt;
      beep();
      navigator.vibrate?.([200, 100, 200]);
      if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
        new Notification(t('Koniec przerwy'), { body: t('Czas na kolejną serię!'), icon: '/icon-192.png' });
      }
      workoutActions.skipRest();
    }
  }, [rest, now]);
  return null;
}

export function RestTimerBar() {
  const rest = useRestTimer();
  const now = useNow(250);
  if (!rest) return null;
  const left = Math.max(0, Math.ceil((rest.endsAt - now) / 1000));
  return (
    <div className="rest-bar" role="timer" aria-label={t('Przerwa')}>
      <div className="progress" style={{ width: `${(left / rest.totalS) * 100}%` }} />
      <div className="inner">
        <button className="btn sm" onClick={() => workoutActions.adjustRest(-15)}>−15</button>
        <div className="clock">{fmtClock(left)}</div>
        <button className="btn sm" onClick={() => workoutActions.adjustRest(15)}>+15</button>
        <button className="btn sm primary" onClick={workoutActions.skipRest}>{t('Pomiń')}</button>
      </div>
    </div>
  );
}
