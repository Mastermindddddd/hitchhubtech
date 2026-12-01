import { serviceLines } from '@/data/services';

// A tilted ticker of what we do. Rendered twice so the loop is seamless.
export default function Band({ variant = 'original' }: { variant?: 'original' | 'frosted' }) {
  const row = (hidden?: boolean) => (
    <ul className="capability-band-row" aria-hidden={hidden || undefined}>
      {serviceLines.map((t) => (
        <li key={t}>
          {t} <span className="text-lemon" aria-hidden="true">✺</span>
        </li>
      ))}
    </ul>
  );

  return (
    <section className={`capability-band capability-band--${variant}`} aria-label="HitchHub Tech services">
      <div className="marquee">
        {row()}
        {row(true)}
      </div>
      {variant === 'frosted' ? (
        <div className="capability-band-frost" aria-hidden="true"><i /><i /><i /></div>
      ) : null}
    </section>
  );
}
