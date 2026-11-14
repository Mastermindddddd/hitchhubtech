import { projects } from '@/data/projects';
import Reveal from './Reveal';

export default function Projects() {
  return (
    <section id="work" className="relative bg-ink text-paper -mt-10 pt-32 pb-28 rounded-t-[2.5rem] md:rounded-t-[4rem]">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex items-end justify-between flex-wrap gap-8 mb-16">
          <div>
            <Reveal as="p" className="font-mono text-xs uppercase tracking-[0.18em] text-lime mb-5">
              (01) Selected work
            </Reveal>
            <Reveal
              as="h2"
              delay={100}
              className="font-display font-semibold tracking-[-0.03em] leading-[0.95] text-[clamp(2.1rem,4.4vw,3.9rem)]"
            >
              Systems we{' '}
              <em className="font-serif font-normal italic text-lime">shipped</em>,
              <br />
              not slideware.
            </Reveal>
          </div>
          <Reveal delay={200} className="max-w-xs">
            <p className="text-paper/65 text-[15px] leading-relaxed">
              Six stops on the network so far — each one designed, built and
              handed off live.
            </p>
          </Reveal>
        </div>
      </div>

      <ol className="border-t border-paper/15">
        {projects.map((p, i) => (
          <li key={p.id} className="border-b border-paper/15">
            <Reveal delay={Math.min(i, 2) * 100}>
              <article className="row">
                <div className="mx-auto max-w-7xl px-6 py-9 md:py-11 grid gap-x-8 gap-y-5 md:grid-cols-12 items-start">
                  <div className="md:col-span-1 font-mono text-xs pt-3 row-dim">{p.node}</div>

                  <div className="md:col-span-5">
                    <h3 className="font-display font-semibold tracking-[-0.03em] leading-none text-[clamp(1.7rem,2.8vw,2.5rem)]">
                      {p.name}
                    </h3>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] uppercase tracking-wider rounded-full border border-current/40 px-3 py-1">
                        {p.category}
                      </span>
                      {p.stack.map((s) => (
                        <span key={s} className="font-mono text-[11px] row-dim px-1">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <p className="md:col-span-4 text-[15px] leading-relaxed row-dim md:pt-2">
                    {p.summary}
                  </p>

                  <div className="md:col-span-2 flex md:flex-col md:items-end items-baseline justify-between gap-1 md:text-right">
                    <p className="font-serif italic leading-none row-accent text-[clamp(2rem,3vw,2.7rem)]">
                      {p.metric.value}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-wider row-dim max-w-[10rem] md:ml-auto">
                      {p.metric.label} · {p.year}
                    </p>
                  </div>
                </div>
              </article>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
