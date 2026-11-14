// Two interlocking rings — the "hitch".
export default function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="12" cy="16" r="8" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="20" cy="16" r="8" stroke="currentColor" strokeWidth="2.5" />
      <path d="M16 9.1a8 8 0 0 1 0 13.8 8 8 0 0 1 0-13.8Z" fill="var(--flame)" />
    </svg>
  );
}
