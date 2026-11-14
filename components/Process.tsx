import Reveal from './Reveal';

const steps = [
  {
    n: '01',
    title: 'Map the route',
    body: 'We trace how data and decisions actually move through your team today, and where the connection breaks.',
    tone: 'bg-lime text-ink',
  },
  {
    n: '02',
    title: 'Architect the hub',
    body: 'We design the system that sits at the center — the model, pipeline or platform that does the connecting.',
    tone: 'bg-paper2 text-ink',
  },
  {
    n: '03',
    title: 'Build in the open',
    body: 'Weekly working builds, not slide decks. You see the system running against real data from week one.',
    tone: 'bg-flame text-ink',
  },
  {
    n: '04',
    title: 'Hand off live',
    body: 'We ship to production, train your team on it, and stay on call through the first stretch of real traffic.',
    tone: 'bg-ink text-paper',
  },
];

export default function Process() {
  return (
    <section id="process" className="relative bg-paper pt-28 pb-32">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid lg:grid-cols-[1fr_1.6fr] gap-12 lg:gap-16">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <Reveal as="p" className="font-mono text-xs uppercase tracking-[0.18em] text-ink/70 mb-5">
              (02) How we work
            </Reveal>
            <Reveal
              as="h2"
              delay={100}
              className="font-display font-semibold tracking-[-0.03em] leading-[0.95] text-[clamp(2.1rem,4vw,3.5rem)]"
            >
              One sequence,
              <br />
              <em className="font-serif font-normal italic">every</em> project.
            </Reveal>
            <Reveal as="p" delay={200} className="mt-6 text-ink/70 text-[16px] leading-relaxed max-w-sm">
              Four moves, always in this order. No discovery phase that
              produces a deck and nothing else.
            </Reveal>
          </div>

          <ol className="pb-4">
            {steps.map((s, i) => (
              <li
                key={s.n}
                className={`sticky mb-6 rounded-[1.75rem] md:rounded-[2.25rem] border-2 border-ink p-7 md:p-10 min-h-[17rem] flex flex-col justify-between ${s.tone}`}
                style={{ top: `${6 + i * 1.25}rem` }}
              >
                <div className="flex items-start justify-between gap-6">
                  <span className="font-serif italic leading-none text-[clamp(3.5rem,6vw,5.5rem)]">
                    {s.n}
                  </span>
                  <span className="font-mono text-xs uppercase tracking-wider opacity-70 pt-3">
                    Step {i + 1} / {steps.length}
                  </span>
                </div>
                <div>
                  <h3 className="font-display font-semibold tracking-[-0.02em] text-2xl md:text-3xl mb-3">
                    {s.title}
                  </h3>
                  <p className="text-[16px] leading-relaxed max-w-md opacity-80">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
