interface Props {
  points: { x: number; y: number }[];
  goal?: number;
  label: string;
  height?: number;
}

/** Tiny projection preview: weight curve plus a dashed goal line. */
export function Sparkline({ points, goal, label, height = 96 }: Props) {
  if (points.length < 2) return null;
  const W = 320;
  const H = height;
  const pad = 6;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y).concat(goal ?? []);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  const sx = (x: number) => pad + ((x - x0) / (x1 - x0 || 1)) * (W - 2 * pad);
  const sy = (y: number) => pad + (1 - (y - y0) / (y1 - y0 || 1)) * (H - 2 * pad);
  const d = points
    .map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`)
    .join('');
  const area = `${d}L${sx(x1)},${H}L${sx(x0)},${H}Z`;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      role="img"
      aria-label={label}
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="spark-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--c-blue)" stopOpacity="0.25" />
          <stop offset="1" stopColor="var(--c-blue)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#spark-fill)" />
      {goal !== undefined && (
        <line
          x1={pad}
          x2={W - pad}
          y1={sy(goal)}
          y2={sy(goal)}
          stroke="var(--c-green)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
      )}
      <path
        d={d}
        fill="none"
        stroke="var(--c-blue)"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
