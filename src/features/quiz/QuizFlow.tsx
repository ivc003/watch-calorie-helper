import { useRef, useState } from 'react';
import { useStore } from '../../app/store';
import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { ChoiceCard } from '../../components/ChoiceCard';
import { StepLayout } from '../onboarding/StepLayout';
import { QUESTIONS } from './questions';

interface Props {
  /** Called after the last question. */
  onDone: () => void;
  /** Called when "back" is pressed on the first question. */
  onExit: () => void;
  /** Overall progress offset when embedded in onboarding. */
  progress?: { offset: number; total: number };
}

/** The 10-question preference quiz: one question per screen, auto-advancing single choices. */
export function QuizFlow({ onDone, onExit, progress }: Props) {
  const prefs = useStore((s) => s.prefs);
  const setPrefs = useStore((s) => s.setPrefs);
  const [i, setI] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const q = QUESTIONS[i];
  const last = i === QUESTIONS.length - 1;

  const next = () => {
    window.clearTimeout(timer.current);
    if (last) onDone();
    else setI(i + 1);
  };
  const back = () => {
    window.clearTimeout(timer.current);
    if (i === 0) onExit();
    else setI(i - 1);
  };

  const step = progress ? progress.offset + i + 1 : i + 1;
  const steps = progress ? progress.total : QUESTIONS.length;

  let body;
  let footer;
  if (q.kind === 'single') {
    const value = q.get(prefs);
    body = (
      <div role="radiogroup" aria-label={q.title} className="space-y-3">
        {q.options.map((o) => (
          <ChoiceCard
            key={o.value}
            selected={value === o.value}
            onSelect={() => {
              setPrefs(q.set(o.value));
              window.clearTimeout(timer.current);
              // brief pause so the selection is visible before moving on
              timer.current = window.setTimeout(() => (last ? onDone() : setI((n) => n + 1)), 260);
            }}
            title={o.label}
            description={o.description}
            icon={o.icon}
          />
        ))}
      </div>
    );
    footer = (
      <Button block size="lg" onClick={next}>
        {last ? 'See my plan' : 'Continue'}
      </Button>
    );
  } else {
    const values = q.get(prefs);
    const toggle = (v: string) =>
      setPrefs(q.set(values.includes(v) ? values.filter((x) => x !== v) : [...values, v]));
    body = (
      <div className="flex flex-wrap gap-2" role="group" aria-label={q.title}>
        {q.options.map((o) => (
          <Chip key={o.value} selected={values.includes(o.value)} onToggle={() => toggle(o.value)}>
            {o.label}
          </Chip>
        ))}
      </div>
    );
    footer = (
      <Button block size="lg" onClick={next}>
        {values.length ? `Continue · ${values.length} selected` : 'None, continue'}
      </Button>
    );
  }

  return (
    <StepLayout
      animKey={q.id}
      title={q.title}
      subtitle={
        <>
          <span className="tabular mr-1 font-semibold text-blue-text">
            Question {i + 1} of {QUESTIONS.length}.
          </span>
          {q.subtitle}
        </>
      }
      step={step}
      steps={steps}
      onBack={back}
      footer={footer}
    >
      {body}
    </StepLayout>
  );
}
