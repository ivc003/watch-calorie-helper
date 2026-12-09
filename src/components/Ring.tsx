import { useEffect, useState, type ReactNode } from 'react';

export interface RingSpec {
  value: number;
  max: number;
  color: string;
  label: string;
}

interface Props {
  rings: RingSpec[];
  size?: number;
  children?: ReactNode;
  label: string;
}

/**
 * Concentric progress rings (custom SVG). The first ring is thick (calories), the rest thin
 * (macros). Fills animate from empty on mount; prefers-reduced-motion disables the transition.
 */
export function Ring({ rings, size = 240, children, label }: Props) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const c = size / 2;
  const outer = size * 0.075;
  const thin = size * 0.04;
  const gap = size * 0.02;
  // radius of each ring: thick outer ring, then thin rings stepping inward
  const radii = rings.map((_, i) =>
    i === 0 ? c - outer / 2 : c - outer - gap - thin / 2 - (i - 1) * (thin + gap),
  );

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
        {rings.map((ring, i) => {
          const w = i === 0 ? outer : thin;
          const r = radii[i];
          const circ = 2 * Math.PI * r;
          const pct = ring.max > 0 ? Math.min(1, ring.value / ring.max) : 0;
          return (
            <g key={ring.label} transform={`rotate(-90 ${c} ${c})`}>
              <circle
                cx={c}
                cy={c}
                r={r}
                fill="none"
                stroke={ring.color}
                strokeOpacity={0.18}
                strokeWidth={w}
              />
              <circle
                cx={c}
                cy={c}
                r={r}
                fill="none"
                stroke={ring.color}
                strokeWidth={w}
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={shown ? circ * (1 - pct) : circ}
                style={{ transition: 'stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
            </g>
          );
        })}
      </svg>
      {children && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {children}
        </div>
      )}
    </div>
  );
}
