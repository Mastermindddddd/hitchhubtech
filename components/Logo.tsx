// Two overlapping discs — the "hitch" — outlined like everything else.
export default function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      <circle cx="12" cy="16" r="9" fill="var(--pink)" stroke="var(--ink)" strokeWidth="2.5" />
      <circle cx="20" cy="16" r="9" fill="var(--mint)" stroke="var(--ink)" strokeWidth="2.5" style={{ mixBlendMode: 'multiply' }} />
    </svg>
  );
}
