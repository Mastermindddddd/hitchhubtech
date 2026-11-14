import HeroStack from './HeroStack';

const lines = [
  { text: 'We hitch', d: 100 },
  { text: 'your systems', d: 200 },
  { text: 'into one', d: 300 },
];

export default function Hero() {
  return (
    <section id="top" className="relative pt-28 pb-14 md:pt-36 md:pb-16 lg:pb-28">
      <div className="mx-auto max-w-7xl px-6 grid lg:grid-cols-[1.1fr_1fr] gap-10 lg:gap-6 items-center">
        <div>
          <p
            className="hero-fade font-mono text-[11px] sm:text-xs uppercase tracking-[0.14em] text-ink/70 mb-6 md:mb-8 flex items-center gap-3"
            style={{ ['--d' as string]: '0ms' }}
          >
            <span className="inline-block w-2 h-2 rounded-full bg-flame" />
            Tech solutions studio — AI · Cloud · Data
          </p>

          <h1 className="font-display font-semibold leading-[0.92] tracking-[-0.035em] text-[clamp(2.75rem,6vw,5.4rem)]">
            {lines.map((l) => (
              <span key={l.text} className="line-mask">
                <span style={{ ['--d' as string]: `${l.d}ms` }}>{l.text}</span>
              </span>
            ))}
            <span className="line-mask">
              <span style={{ ['--d' as string]: '400ms' }}>
                <em className="font-serif font-normal italic tracking-[-0.02em] pr-[0.08em] relative">
                  network
                  <svg
                    className="absolute left-0 -bottom-[0.02em] w-full h-[0.14em] text-flame"
                    viewBox="0 0 200 12"
                    preserveAspectRatio="none"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path d="M2 8c30-8 60 4 98-1s62-5 98 0" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                  </svg>
                </em>
                <span className="text-flame">.</span>
              </span>
            </span>
          </h1>

          <p
            className="hero-fade mt-8 md:mt-10 text-[17px] leading-relaxed text-ink/70 max-w-[32rem]"
            style={{ ['--d' as string]: '700ms' }}
          >
            hitchhubtech designs and ships the AI, cloud and data systems that
            link teams, machines and decisions together — then hands them over
            running.
          </p>

          <div
            className="hero-fade mt-9 flex flex-wrap items-center gap-3"
            style={{ ['--d' as string]: '800ms' }}
          >
            <a href="#work" className="btn btn-ink">
              See the work <span className="arrow">↗</span>
            </a>
            <a href="#contact" className="btn btn-line">
              Talk to us
            </a>
          </div>
        </div>

        <div className="relative w-full">
          <HeroStack />
        </div>
      </div>
    </section>
  );
}
