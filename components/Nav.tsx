'use client';

import { useEffect, useRef, useState } from 'react';
import Logo from './Logo';

const links = [
  { id: 'work', label: 'Work' },
  { id: 'process', label: 'Process' },
  { id: 'contact', label: 'Contact' },
];

export default function Nav() {
  const [active, setActive] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  // Which section is in view
  useEffect(() => {
    const els = links
      .map((l) => document.getElementById(l.id))
      .filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    els.forEach((el) => io.observe(el));
    const top = () => {
      if (window.scrollY < 200) setActive(null);
    };
    window.addEventListener('scroll', top, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', top);
    };
  }, []);

  // Slide the indicator under the active link (transform only)
  useEffect(() => {
    const ind = indicatorRef.current;
    const link = active ? linkRefs.current[active] : null;
    if (!ind) return;
    if (!link) {
      ind.style.opacity = '0';
      return;
    }
    ind.style.opacity = '1';
    ind.style.transform = `translateX(${link.offsetLeft}px) scaleX(${link.offsetWidth / 100})`;
  }, [active]);

  // Scroll progress bar
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${p})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <div
        ref={progressRef}
        className="fixed top-0 left-0 right-0 z-[60] h-[3px] bg-flame origin-left"
        style={{ transform: 'scaleX(0)' }}
        aria-hidden="true"
      />
      <header className="fixed top-4 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-6 rounded-full border border-ink/10 bg-paper/80 backdrop-blur-md pl-5 pr-2 py-2 shadow-[0_1px_2px_rgb(15_15_13/0.06),0_8px_24px_-8px_rgb(15_15_13/0.18)]">
          <a href="#top" className="flex items-center gap-2 font-display text-[17px] font-semibold tracking-tight">
            <Logo size={24} />
            <span>hitchhubtech</span>
          </a>

          <nav
            ref={listRef}
            className="hidden md:flex relative items-center font-mono text-[13px]"
            aria-label="Primary"
          >
            <span
              ref={indicatorRef}
              aria-hidden="true"
              className="absolute left-0 top-1/2 -mt-4 h-8 w-[100px] origin-left rounded-full bg-ink/[0.08] opacity-0 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.77,0,0.175,1)]"
            />
            {links.map((l) => (
              <a
                key={l.id}
                href={`#${l.id}`}
                ref={(el) => {
                  linkRefs.current[l.id] = el;
                }}
                aria-current={active === l.id ? 'true' : undefined}
                className="relative px-4 py-2 text-ink/70 aria-[current=true]:text-ink hh:text-ink transition-colors duration-150"
              >
                {l.label}
              </a>
            ))}
          </nav>

          <a href="#contact" className="btn btn-ink !py-2.5 !px-4">
            Start a project <span className="arrow">↗</span>
          </a>
        </div>
      </header>
    </>
  );
}
