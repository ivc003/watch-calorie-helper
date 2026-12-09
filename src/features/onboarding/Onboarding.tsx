import { Button } from '../../components/Button';
import { useStore } from '../../app/store';

/** Temporary entry screen; replaced by the full stepper. */
export function Onboarding() {
  const complete = useStore((s) => s.completeOnboarding);
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 p-6">
      <h1 className="title-1">Welcome to WATCH</h1>
      <Button onClick={complete}>Get started</Button>
    </main>
  );
}
