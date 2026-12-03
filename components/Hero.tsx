import type { CSSProperties } from 'react';
import Link from 'next/link';
import HeroArt from './HeroArt';
import RotatingWord from './RotatingWord';

const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

export default function Hero() {
  return (
    <section className="mx-auto grid max-w-site items-center gap-14 px-4 pb-16 pt-14 sm:px-6 md:pt-20 lg:grid-cols-[1.2fr_1fr] lg:gap-10 lg:px-10 lg:pb-20">
      <div>
        <h1 className="font-display text-[clamp(3rem,8.4vw,6.4rem)] font-black leading-[1.02] tracking-[-0.035em]">
          <span className="sr-only">Tech that clicks together.</span>
          <span aria-hidden="true">
            <span className="hero-in block" style={d(0)}>Tech that</span>
            <span className="hero-in block py-[0.08em]" style={d(100)}>
              <RotatingWord
                words={[
                  { text: 'clicks', className: 'bg-lemon' },
                  { text: 'syncs', className: 'bg-mint' },
                  { text: 'ships', className: 'bg-lav' },
                ]}
              />
            </span>
            <span className="hero-in block" style={d(200)}>together.</span>
          </span>
        </h1>

        <p className="hero-in mt-8 max-w-[34rem] text-[clamp(1.1rem,1.6vw,1.3rem)] font-medium leading-[1.5] text-pretty" style={d(300)}>
          HitchHub Tech brings websites, applications and data tools together.
          We design the interface, build the logic and connect the pieces
          your business needs.
        </p>

        <div className="hero-in mt-9 flex flex-wrap gap-4" style={d(400)}>
          <Link href="/services" className="pbtn bg-mint px-7 py-4">
            Explore our services
          </Link>
          <Link href="/templates" className="pbtn bg-white px-7 py-4">
            Browse templates
          </Link>
        </div>
      </div>

      <HeroArt />
    </section>
  );
}
