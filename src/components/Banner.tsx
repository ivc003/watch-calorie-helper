import type { ReactNode } from 'react';
import { AlertTriangle, Info, OctagonAlert } from 'lucide-react';
import { cx } from './cx';

type Tone = 'info' | 'warning' | 'block';

const TONE: Record<Tone, { cls: string; icon: ReactNode }> = {
  info: { cls: 'bg-blue/10 text-text', icon: <Info size={20} className="text-blue-text" /> },
  warning: {
    cls: 'bg-orange/15 text-text',
    icon: <AlertTriangle size={20} className="text-orange-text" />,
  },
  block: { cls: 'bg-red/10 text-text', icon: <OctagonAlert size={20} className="text-red-text" /> },
};

/** Friendly inline notice used for safety rails and errors. */
export function Banner({
  tone = 'info',
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  const t = TONE[tone];
  return (
    <div
      role={tone === 'block' ? 'alert' : 'status'}
      className={cx('flex gap-3 rounded-control p-3.5 text-[15px] leading-snug', t.cls, className)}
    >
      <span className="mt-0.5 shrink-0" aria-hidden>
        {t.icon}
      </span>
      <div>{children}</div>
    </div>
  );
}
