import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Equipment, type Experience, type Goal, type Limitation, type Priority, type ProfileAnswers, type SetValues } from '../lib/api';
import { useExercises, useMe } from '../lib/hooks';
import { fmtClock, plural } from '../lib/format';
import { ExerciseThumb } from '../components/ExerciseThumb';
import { IconBack, IconCheck } from '../components/Icons';

type Option<T> = { value: T; title: string; desc?: string };

const GOALS: Option<Goal>[] = [
  { value: 'muscle', title: 'Budowa mięśni', desc: 'Więcej masy i lepsza sylwetka. 6–15 powtórzeń, umiarkowane przerwy.' },
  { value: 'strength', title: 'Siła', desc: 'Większe ciężary w bojach. Mniej powtórzeń, dłuższe przerwy.' },
  { value: 'fat_loss', title: 'Redukcja i kondycja', desc: 'Spalanie i wytrzymałość. Więcej powtórzeń, krótkie przerwy.' },
  { value: 'general', title: 'Ogólna sprawność', desc: 'Zdrowie i dobre samopoczucie, bez specjalizacji.' },
];
const LEVELS: Option<Experience>[] = [
  { value: 'beginner', title: 'Początkujący', desc: 'Ćwiczę krócej niż 6 miesięcy albo wracam po długiej przerwie.' },
  { value: 'intermediate', title: 'Średniozaawansowany', desc: 'Ćwiczę regularnie od 6 miesięcy do 2 lat, znam technikę podstawowych ćwiczeń.' },
  { value: 'advanced', title: 'Zaawansowany', desc: 'Ćwiczę regularnie ponad 2 lata.' },
];
const EQUIPMENT: Option<Equipment>[] = [
  { value: 'gym', title: 'Siłownia', desc: 'Sztangi, hantle, wyciągi i maszyny.' },
  { value: 'dumbbells', title: 'Dom: hantle', desc: 'Hantle i ławka (lub krzesło), bez maszyn.' },
  { value: 'bodyweight', title: 'Dom: bez sprzętu', desc: 'Tylko masa ciała.' },
];
const LIMITS: Option<Limitation>[] = [
  { value: 'knees', title: 'Kolana' },
  { value: 'lower_back', title: 'Dolny odcinek pleców' },
  { value: 'shoulders', title: 'Barki' },
];
const PRIORITIES: Option<Priority>[] = [
  { value: 'chest', title: 'Klatka' }, { value: 'back', title: 'Plecy' }, { value: 'shoulders', title: 'Barki' },
  { value: 'arms', title: 'Ramiona' }, { value: 'legs', title: 'Nogi' }, { value: 'glutes', title: 'Pośladki' }, { value: 'abs', title: 'Brzuch' },
];
const MINUTES = [30, 45, 60, 75, 90];
const DAYS = [2, 3, 4, 5, 6];
const SPLIT_HINT: Record<number, string> = {
  2: 'Całe ciało (FBW) 2×',
  3: 'Całe ciało (FBW) 3× — najlepszy start',
  4: 'Góra / dół 2×',
  5: 'Góra / dół + push / pull / nogi',
  6: 'Push / pull / nogi 2×',
};

const DEFAULTS: ProfileAnswers = {
  goal: 'muscle', experience: 'beginner', daysPerWeek: 3, sessionMinutes: 60, equipment: 'gym', pullupBar: false, limitations: [], priorities: [],
};

const STEPS = ['goal', 'experience', 'days', 'minutes', 'equipment', 'limits', 'priorities', 'preview'] as const;

function Choice<T extends string | number>({ options, value, onChange }: { options: Option<T>[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="options" role="radiogroup">
      {options.map((o) => (
        <button key={String(o.value)} role="radio" aria-checked={o.value === value} className={`option${o.value === value ? ' active' : ''}`} onClick={() => onChange(o.value)}>
          <span className="grow">
            <span className="option-title">{o.title}</span>
            {o.desc && <span className="option-desc">{o.desc}</span>}
          </span>
          <span className="radio" aria-hidden>{o.value === value && <IconCheck width={14} height={14} />}</span>
        </button>
      ))}
    </div>
  );
}

function Multi<T extends string>({ options, value, onChange, max }: { options: Option<T>[]; value: T[]; onChange: (v: T[]) => void; max?: number }) {
  return (
    <div className="chip-wrap">
      {options.map((o) => {
        const on = value.includes(o.value);
        const blocked = !on && max !== undefined && value.length >= max;
        return (
          <button key={o.value} className={`chip big${on ? ' active' : ''}`} aria-pressed={on} disabled={blocked}
            onClick={() => onChange(on ? value.filter((x) => x !== o.value) : [...value, o.value])}>{o.title}</button>
        );
      })}
    </div>
  );
}

const fmtTarget = (s: SetValues) =>
  s.durationS !== null ? fmtClock(s.durationS) : s.repsMax && s.reps !== null ? `${s.reps}–${s.repsMax}` : String(s.reps ?? '');

export function Onboarding() {
  const { data: me } = useMe();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: library = [] } = useExercises();
  const [answers, setAnswers] = useState<ProfileAnswers>(() => {
    const p = me?.profile;
    return p && !p.skipped ? { ...DEFAULTS, ...p } : DEFAULTS;
  });
  const [step, setStep] = useState(me?.profile ? 1 : 0); // 0 = welcome
  const set = <K extends keyof ProfileAnswers>(k: K, v: ProfileAnswers[K]) => setAnswers((a) => ({ ...a, [k]: v }));
  const current = step === 0 ? null : STEPS[step - 1];

  const preview = useQuery({
    queryKey: ['program-preview', answers],
    queryFn: () => api.onboardingPreview(answers),
    enabled: current === 'preview',
    staleTime: Infinity,
  });
  const done = (user: Awaited<ReturnType<typeof api.onboardingSkip>>) => {
    qc.setQueryData(['me'], user);
    qc.invalidateQueries({ queryKey: ['routines'] });
    navigate('/', { replace: true });
  };
  const apply = useMutation({ mutationFn: () => api.onboardingApply(answers), onSuccess: (r) => done(r.user) });
  const skip = useMutation({ mutationFn: api.onboardingSkip, onSuccess: done });

  const next = () => setStep((s) => Math.min(STEPS.length, s + 1));
  const back = () => (step <= 1 && me?.profile ? navigate(-1) : setStep((s) => Math.max(0, s - 1)));
  const lookOf = (slug: string) => library.find((e) => e.slug === slug);

  if (step === 0) {
    return (
      <div className="auth onboarding">
        <div>
          <div className="brand-mark"><img src="/tanq-wordmark.svg" alt="TANQ" width={1443} height={387} /></div>
          <h1>Cześć{me ? `, ${me.displayName}` : ''}!</h1>
          <p className="muted">Odpowiedz na 7 krótkich pytań (ok. minuty), a ułożę plan treningowy dopasowany do Twojego celu, doświadczenia, czasu i sprzętu. Plan możesz potem dowolnie zmieniać.</p>
        </div>
        <button className="btn primary block" onClick={next}>Dopasuj plan</button>
        <button className="btn ghost block" onClick={() => skip.mutate()} disabled={skip.isPending}>Pomiń — ułożę treningi samodzielnie</button>
        {skip.error && <p className="error">{skip.error.message}</p>}
      </div>
    );
  }

  const titles: Record<(typeof STEPS)[number], string> = {
    goal: 'Jaki jest Twój główny cel?',
    experience: 'Jak długo trenujesz siłowo?',
    days: 'Ile dni w tygodniu chcesz trenować?',
    minutes: 'Ile czasu masz na jeden trening?',
    equipment: 'Gdzie będziesz trenować?',
    limits: 'Czy coś Ci dolega?',
    priorities: 'Na czym chcesz się skupić?',
    preview: 'Twój plan',
  };

  return (
    <div className="page onboarding">
      <div className="row" style={{ gap: 8 }}>
        <button className="icon-btn" onClick={back} aria-label="Wstecz"><IconBack /></button>
        <div className="progress-track grow" aria-label={`Krok ${step} z ${STEPS.length}`}>
          <div className="progress-fill" style={{ width: `${(step / STEPS.length) * 100}%` }} />
        </div>
        <span className="tiny muted">{step}/{STEPS.length}</span>
      </div>
      <h1>{titles[current!]}</h1>

      {current === 'goal' && <Choice options={GOALS} value={answers.goal} onChange={(v) => { set('goal', v); next(); }} />}
      {current === 'experience' && <Choice options={LEVELS} value={answers.experience} onChange={(v) => { set('experience', v); next(); }} />}
      {current === 'days' && (
        <>
          <div className="big-picks">
            {DAYS.map((d) => (
              <button key={d} className={`big-pick${answers.daysPerWeek === d ? ' active' : ''}`} aria-pressed={answers.daysPerWeek === d} onClick={() => set('daysPerWeek', d)}>{d}</button>
            ))}
          </div>
          <p className="small muted">Układ: <b style={{ color: 'var(--text-primary)' }}>{SPLIT_HINT[answers.daysPerWeek]}</b>.
            {answers.experience === 'beginner' && answers.daysPerWeek > 4 ? ' Na początek 3–4 dni zwykle dają lepsze efekty — mięśnie potrzebują czasu na regenerację.' : ''}
          </p>
          <button className="btn primary block" onClick={next}>Dalej</button>
        </>
      )}
      {current === 'minutes' && (
        <>
          <div className="big-picks">
            {MINUTES.map((m) => (
              <button key={m} className={`big-pick${answers.sessionMinutes === m ? ' active' : ''}`} aria-pressed={answers.sessionMinutes === m} onClick={() => set('sessionMinutes', m)}>
                {m}<small>min</small>
              </button>
            ))}
          </div>
          <p className="small muted">Liczba ćwiczeń i serii zostanie dobrana tak, żeby trening (z przerwami) zmieścił się w tym czasie.</p>
          <button className="btn primary block" onClick={next}>Dalej</button>
        </>
      )}
      {current === 'equipment' && (
        <>
          <Choice options={EQUIPMENT} value={answers.equipment} onChange={(v) => set('equipment', v)} />
          {answers.equipment !== 'gym' && (
            <label className="check-row">
              <input type="checkbox" checked={answers.pullupBar} onChange={(e) => set('pullupBar', e.target.checked)} />
              Mam drążek do podciągania
            </label>
          )}
          <button className="btn primary block" onClick={next}>Dalej</button>
        </>
      )}
      {current === 'limits' && (
        <>
          <p className="small muted" style={{ marginTop: 0 }}>Pominę ćwiczenia, które najmocniej obciążają wskazane miejsca. Zaznacz, jeśli coś Cię boli lub masz za sobą uraz.</p>
          <Multi options={LIMITS} value={answers.limitations} onChange={(v) => set('limitations', v)} />
          {answers.limitations.length > 0 && <p className="tiny muted">Plan nie zastępuje porady lekarza ani fizjoterapeuty. Jeśli ćwiczenie wywołuje ból, przerwij je.</p>}
          <button className="btn primary block" onClick={next}>{answers.limitations.length ? 'Dalej' : 'Nic mi nie dolega'}</button>
        </>
      )}
      {current === 'priorities' && (
        <>
          <p className="small muted" style={{ marginTop: 0 }}>Opcjonalnie wybierz do 2 partii — dostaną więcej serii i wcześniejsze miejsce w treningu.</p>
          <Multi options={PRIORITIES} value={answers.priorities} onChange={(v) => set('priorities', v)} max={2} />
          <button className="btn primary block" onClick={next}>{answers.priorities.length ? 'Pokaż plan' : 'Bez priorytetów — pokaż plan'}</button>
        </>
      )}
      {current === 'preview' && (
        <>
          {preview.isLoading && <p className="muted">Układam plan…</p>}
          {preview.error && <p className="error">{preview.error.message}</p>}
          {preview.data && (
            <>
              <div className="card">
                <h3>{preview.data.name}</h3>
                <p className="small muted" style={{ margin: '6px 0 0' }}>{preview.data.summary}</p>
              </div>
              {preview.data.routines.map((r) => (
                <div key={r.key} className="card stack plan-day">
                  <div className="row between">
                    <h3>{r.name}</h3>
                    <span className="small muted">ok. {r.estimatedMinutes} min · {r.exercises.length} {plural(r.exercises.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')}</span>
                  </div>
                  {r.exercises.map((e) => {
                    const look = lookOf(e.slug);
                    return (
                      <div key={e.slug} className="row" style={{ gap: 10 }}>
                        {look ? <ExerciseThumb ex={look} size={36} /> : <div className="thumb" style={{ width: 36, height: 36 }} />}
                        <span className="grow ellipsis">{e.name}</span>
                        <span className="small muted nowrap">{e.sets.length} × {fmtTarget(e.sets[0])}</span>
                      </div>
                    );
                  })}
                </div>
              ))}
              <div className="card small muted pre-wrap">{preview.data.routines[0]?.notes}</div>
              {me?.profile && !me.profile.skipped && <p className="tiny muted">Nowy plan zastąpi rutyny z poprzedniego planu. Rutyny utworzone przez Ciebie zostaną.</p>}
              {apply.error && <p className="error">{apply.error.message}</p>}
              <button className="btn primary block" onClick={() => apply.mutate()} disabled={apply.isPending}>{apply.isPending ? 'Zapisywanie…' : 'Zapisz plan'}</button>
              <button className="btn ghost block" onClick={() => setStep(1)}>Zmień odpowiedzi</button>
            </>
          )}
        </>
      )}
    </div>
  );
}
