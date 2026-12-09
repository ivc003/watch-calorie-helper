/** WATCH mark: three concentric activity-style arcs (original artwork). */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden focusable="false">
      <circle
        cx="16"
        cy="16"
        r="13"
        fill="none"
        stroke="var(--c-ring-kcal)"
        strokeWidth="3.5"
        strokeDasharray="62 100"
        strokeLinecap="round"
        transform="rotate(-90 16 16)"
      />
      <circle
        cx="16"
        cy="16"
        r="8.5"
        fill="none"
        stroke="var(--c-ring-protein)"
        strokeWidth="3.5"
        strokeDasharray="40 100"
        strokeLinecap="round"
        transform="rotate(-90 16 16)"
      />
      <circle
        cx="16"
        cy="16"
        r="4"
        fill="none"
        stroke="var(--c-ring-carbs)"
        strokeWidth="3.5"
        strokeDasharray="18 100"
        strokeLinecap="round"
        transform="rotate(-90 16 16)"
      />
    </svg>
  );
}
