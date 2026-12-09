import { useState } from 'react';
import { useNavigate } from 'react-router';
import { CalendarRange, FlaskConical, Salad, ShieldCheck } from 'lucide-react';
import { useTargets } from '../../app/derived';
import { useStore } from '../../app/store';
import { Button } from '../../components/Button';
import { Logo } from '../../components/Logo';
import { todayIso } from '../../lib/dates';
import { sampleData } from '../../lib/storage/sample';
import { QUESTIONS } from '../quiz/questions';
import { QuizFlow } from '../quiz/QuizFlow';
import { ActivityStep } from './ActivityStep';
import { BodyStep, bodyValid } from './BodyStep';
import { GoalStep } from './GoalStep';
import { StepLayout } from './StepLayout';
import { SummaryStep } from './SummaryStep';

type Step = 'welcome' | 'body' | 'activity' | 'goal' | 'quiz' | 'summary';

// body, activity, goal, 10 quiz questions, summary
const TOTAL = 3 + QUESTIONS.length + 1;

function Welcome({ onStart, onSample }: { onStart: () => void; onSample: () => void }) {
  const features = [
    { icon: ShieldCheck, text: 'A safe daily calorie and macro target' },
    { icon: CalendarRange, text: 'A realistic timeline to your goal' },
    { icon: Salad, text: 'A week of meals you will actually like' },
  ];
  return (
    <main className="animate-rise mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6 py-10">
      <Logo size={64} />
      <h1 className="mt-6 text-[40px] font-bold leading-[1.05] tracking-tight">Welcome to WATCH</h1>
      <p className="mt-3 text-[19px] text-text-2">
        Weight, Activity Tracker &amp; Calorie Helper. Tell us about your body, goal and tastes, and
        we will plan the food and the timeline.
      </p>
      <ul className="mt-8 space-y-4">
        {features.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-blue/10 text-blue-text">
              <Icon size={20} aria-hidden />
            </span>
            <span className="text-[17px]">{text}</span>
          </li>
        ))}
      </ul>
      <div className="mt-10 space-y-3">
        <Button block size="lg" onClick={onStart}>
          Get started
        </Button>
        <Button
          block
          size="lg"
          variant="secondary"
          onClick={onSample}
          icon={<FlaskConical size={18} />}
        >
          Try with sample data
        </Button>
        <p className="pt-1 text-center text-[13px] text-text-2">
          Takes about 2 minutes. No account, everything stays in this browser. Not medical advice.
        </p>
      </div>
    </main>
  );
}

export function Onboarding() {
  const [step, setStep] = useState<Step>('welcome');
  const profile = useStore((s) => s.profile);
  const replaceAll = useStore((s) => s.replaceAll);
  const completeOnboarding = useStore((s) => s.completeOnboarding);
  const targets = useTargets();
  const navigate = useNavigate();

  const loadSample = () => {
    replaceAll(sampleData(todayIso()));
    navigate('/today', { replace: true });
  };

  switch (step) {
    case 'welcome':
      return <Welcome onStart={() => setStep('body')} onSample={loadSample} />;
    case 'body':
      return (
        <StepLayout
          animKey="body"
          title="About you"
          subtitle="These go into the Mifflin-St Jeor resting-energy formula."
          step={1}
          steps={TOTAL}
          onBack={() => setStep('welcome')}
          footer={
            <Button
              block
              size="lg"
              disabled={!bodyValid(profile)}
              onClick={() => setStep('activity')}
            >
              Continue
            </Button>
          }
        >
          <BodyStep />
        </StepLayout>
      );
    case 'activity':
      return (
        <StepLayout
          animKey="activity"
          title="How active are you?"
          subtitle="Pick the closest match for a typical week."
          step={2}
          steps={TOTAL}
          onBack={() => setStep('body')}
          footer={
            <Button block size="lg" onClick={() => setStep('goal')}>
              Continue
            </Button>
          }
        >
          <ActivityStep />
        </StepLayout>
      );
    case 'goal':
      return (
        <StepLayout
          animKey="goal"
          title="Your goal"
          subtitle="Pick a target and a pace. The goal date updates live."
          step={3}
          steps={TOTAL}
          onBack={() => setStep('activity')}
          footer={
            <Button block size="lg" disabled={!targets.ok} onClick={() => setStep('quiz')}>
              Continue to food preferences
            </Button>
          }
        >
          <GoalStep />
        </StepLayout>
      );
    case 'quiz':
      return (
        <QuizFlow
          progress={{ offset: 3, total: TOTAL }}
          onExit={() => setStep('goal')}
          onDone={() => setStep('summary')}
        />
      );
    case 'summary':
      return (
        <StepLayout
          animKey="summary"
          title="Your plan"
          subtitle="Here is what we will aim for. You can change any of it later in Profile."
          step={TOTAL}
          steps={TOTAL}
          onBack={() => setStep('quiz')}
          footer={
            <Button
              block
              size="lg"
              onClick={() => {
                completeOnboarding();
                navigate('/today', { replace: true });
              }}
            >
              Start
            </Button>
          }
        >
          <SummaryStep />
        </StepLayout>
      );
  }
}
