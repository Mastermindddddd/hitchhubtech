import type { CSSProperties } from 'react';
import { projects, toneBg } from '@/data/projects';
import Reveal from './Reveal';
import CountUp from './CountUp';

export default function Projects() {
  return (
    <section id="work" className="mx-auto max-w-site px-4 pt-24 sm:px-6 md:pt-32 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Reveal as="h2" className="font-display text-[clamp(2.4rem,5.6vw,4.3rem)] font-black leading-[1] tracking-[-0.035em]">
          Stuff we&apos;ve
          <br />
          shipped <span className="inline-block rotate-[8deg]">✌︎</span>
        </Reveal>
        <Reveal as="p" delay={100} className="max-w-sm text-[17px] font-medium leading-relaxed">
          Six systems now running in production — each one connecting tools
          that used to work alone.
        </Reveal>
      </div>

      <ul className="mt-12 grid gap-7 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
        {projects.map((p, i) => (
          <Reveal
            as="li"
            key={p.id}
            delay={(i % 3) * 100}
            tilt={i % 2 ? 3 : -3}
            className="flex"
          >
            <article
              className={`lift box flex w-full flex-col gap-4 p-7 ${toneBg[p.tone]}`}
              style={{ '--tip': i % 2 ? '1deg' : '-1deg' } as CSSProperties}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="chip">
                  {p.category} · {p.year}
                </span>
              </div>
              <h3 className="font-display text-[clamp(1.7rem,2.4vw,2.1rem)] font-black tracking-[-0.02em]">{p.name}</h3>
              <p className="text-[17px] font-medium leading-[1.5] text-pretty">{p.summary}</p>
              <ul className="flex flex-wrap gap-2 text-[13px] font-bold" aria-label="Stack">
                {p.stack.map((s) => (
                  <li key={s} className="rounded-full border-2 border-ink/80 px-2.5 py-0.5">
                    {s}
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex items-center justify-between gap-4 rounded-[18px] border-[3px] border-ink bg-white px-5 py-4">
                <b className="font-display text-[clamp(2rem,3vw,2.6rem)] font-black leading-none">
                  <CountUp value={p.metric.value} />
                </b>
                <span className="max-w-[9rem] text-right text-[14px] font-bold leading-snug">{p.metric.label}</span>
              </div>
            </article>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
