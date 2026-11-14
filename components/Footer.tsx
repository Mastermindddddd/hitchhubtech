import Reveal from './Reveal';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer id="contact" className="relative bg-lime text-ink rounded-t-[2.5rem] md:rounded-t-[4rem] -mt-10 pt-28 overflow-hidden">
      <div className="mx-auto max-w-7xl px-6">
        <Reveal as="p" className="font-mono text-xs uppercase tracking-[0.18em] mb-6">
          (03) Start a project
        </Reveal>
        <Reveal
          as="h2"
          delay={100}
          className="font-display font-semibold tracking-[-0.04em] leading-[0.9] text-[clamp(2.3rem,6.4vw,5.8rem)]"
        >
          Got a system
          <br />
          that needs <em className="font-serif font-normal italic">connecting?</em>
        </Reveal>

        <Reveal delay={200} className="mt-12 flex flex-wrap items-end justify-between gap-8">
          <p className="max-w-sm text-[17px] leading-relaxed text-ink/75">
            Tell us what you&apos;re building. We&apos;ll reply within one
            working day with next steps.
          </p>
          <a
            href="mailto:hello@hitchhubtech.com"
            className="sweep font-display font-semibold tracking-tight text-[clamp(1.1rem,2.3vw,2rem)] pb-1"
          >
            hello@hitchhubtech.com <span aria-hidden="true">↗</span>
          </a>
        </Reveal>
      </div>

      <div className="mx-auto max-w-7xl px-6 mt-20 flex flex-wrap items-center justify-between gap-4 font-mono text-xs">
        <span className="flex items-center gap-2">
          <Logo size={20} /> hitchhubtech — tech solutions studio
        </span>
        <span>&copy; {new Date().getFullYear()} hitchhubtech</span>
      </div>

      <div
        aria-hidden="true"
        className="select-none text-center font-display font-semibold tracking-[-0.06em] leading-[1] text-ink text-[clamp(2.4rem,12vw,12.5rem)] mt-8 pb-[0.12em] whitespace-nowrap"
      >
        hitchhubtech
      </div>
    </footer>
  );
}
