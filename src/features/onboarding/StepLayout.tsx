import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { ProgressBar } from '../../components/ProgressBar';

interface Props {
  title: string;
  subtitle?: ReactNode;
  step?: number;
  steps?: number;
  onBack?: () => void;
  footer?: ReactNode;
  children: ReactNode;
  /** Re-mount key so each screen animates in. */
  animKey?: string;
}

/** One onboarding / quiz screen: back + progress on top, content, sticky glass footer. */
export function StepLayout({
  title,
  subtitle,
  step,
  steps,
  onBack,
  footer,
  children,
  animKey,
}: Props) {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="glass sticky top-0 z-20 border-b border-separator">
        <div className="mx-auto flex h-14 max-w-xl items-center gap-3 px-4">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="press -ml-2 flex size-11 items-center justify-center rounded-full text-blue-text hover:bg-fill"
            >
              <ChevronLeft size={26} />
            </button>
          ) : (
            <span className="size-11" />
          )}
          {step !== undefined && steps !== undefined && (
            <div className="flex flex-1 items-center gap-3">
              <ProgressBar value={step} max={steps} label="Setup progress" />
              <span className="tabular shrink-0 text-[13px] text-text-2">
                {step}/{steps}
              </span>
            </div>
          )}
        </div>
      </div>
      <main
        key={animKey}
        className="animate-rise mx-auto w-full max-w-xl flex-1 px-4 pb-6 pt-6 md:pt-10"
      >
        <h1 className="title-1">{title}</h1>
        {subtitle && <p className="mt-2 text-text-2">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </main>
      {footer && (
        <div className="glass sticky bottom-0 z-20 border-t border-separator">
          <div className="mx-auto max-w-xl px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        </div>
      )}
    </div>
  );
}
