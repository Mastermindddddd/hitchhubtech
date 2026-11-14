import { capabilities } from '@/data/projects';

function Strip({ hidden }: { hidden?: boolean }) {
  return (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {[...capabilities, ...capabilities].map((c, i) => (
        <li
          key={`${c}-${i}`}
          className="flex items-center gap-8 pr-8 font-display text-[clamp(1.25rem,2.2vw,1.9rem)] font-semibold tracking-tight whitespace-nowrap"
        >
          {c}
          <svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <circle cx="12" cy="16" r="8" stroke="currentColor" strokeWidth="3" />
            <circle cx="20" cy="16" r="8" stroke="currentColor" strokeWidth="3" />
          </svg>
        </li>
      ))}
    </ul>
  );
}

export default function Marquee() {
  return (
    <section id="capabilities" aria-label="Capabilities" className="relative z-10 -my-6 overflow-x-clip py-10">
      <div className="marquee -rotate-[1.6deg] scale-[1.03] bg-lime text-ink border-y-2 border-ink py-4 overflow-hidden">
        <div className="marquee-track">
          <Strip />
          <Strip hidden />
        </div>
      </div>
    </section>
  );
}
