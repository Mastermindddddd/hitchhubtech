const items = ['AI systems', 'Cloud', 'Data platforms', 'Product engineering', 'Integration'];

// A tilted ticker of what we do. Rendered twice so the loop is seamless.
export default function Band() {
  const row = (hidden?: boolean) => (
    <ul className="flex shrink-0" aria-hidden={hidden || undefined}>
      {items.map((t) => (
        <li key={t} className="flex items-center gap-[0.7em] px-[0.7em] uppercase">
          {t} <span className="text-lemon" aria-hidden="true">✺</span>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="relative z-10 -mx-[3vw] -rotate-[1.5deg] overflow-hidden bg-ink py-5 font-display text-[clamp(1.25rem,2.4vw,1.9rem)] font-bold text-cream">
      <div className="marquee">
        {row()}
        {row(true)}
      </div>
    </div>
  );
}
