import Reveal from './Reveal';
import Magnetic from './Magnetic';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer id="contact" className="mx-auto max-w-site px-4 pt-24 sm:px-6 md:pt-32 lg:px-10">
      <Reveal tilt={-2}>
        <div className="box relative overflow-hidden bg-pink px-5 pb-36 pt-12 sm:px-12 md:px-16 md:py-20">
          <div className="pointer-events-none absolute -bottom-16 -right-12 w-[220px] lg:bottom-auto lg:right-12 lg:top-1/2 lg:w-[360px] lg:-translate-y-1/2" aria-hidden="true">
            <svg viewBox="0 0 100 100" className="block w-full overflow-visible">
              <g className="bob">
                <circle cx="38" cy="50" r="30" fill="var(--lemon)" stroke="var(--ink)" strokeWidth="2.5" />
              </g>
              <g className="bob bob-2">
                <circle cx="62" cy="50" r="30" fill="var(--sky)" stroke="var(--ink)" strokeWidth="2.5" style={{ mixBlendMode: 'multiply' }} />
              </g>
            </svg>
          </div>

          <h2 className="relative font-display text-balance lg:max-w-[64%] text-[clamp(2.4rem,7vw,5.5rem)] font-black leading-[1] tracking-[-0.035em]">
            Got a system that needs connecting?
          </h2>
          <p className="relative mt-6 max-w-md text-[18px] font-medium leading-relaxed">
            Tell us what you&apos;re building and where it needs to plug in.
            We&apos;ll reply with next steps.
          </p>
          <div className="relative mt-9">
            <Magnetic>
              <a
                href="mailto:hello@hitchhubtech.com"
                className="pbtn bg-lemon px-5 py-4 font-display text-[14px] sm:px-8 sm:py-5 sm:text-[clamp(1rem,2.4vw,1.75rem)]"
              >
                hello@hitchhubtech.com <span className="arrow" aria-hidden="true">→</span>
              </a>
            </Magnetic>
          </div>
        </div>
      </Reveal>

      <div className="flex flex-wrap items-center justify-between gap-4 py-10 text-[15px] font-bold">
        <span className="flex items-center gap-2">
          <Logo size={26} />© {new Date().getFullYear()} hitchhubtech
        </span>
        <span>Made with ♥ and good plumbing</span>
      </div>
    </footer>
  );
}
