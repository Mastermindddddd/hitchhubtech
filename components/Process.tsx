import Reveal from './Reveal';

const steps = [
  { title: 'Map it', body: 'We trace how data and decisions move through your team today, and where they get stuck.', when: 'Week 1', bg: 'bg-pink' },
  { title: 'Design the hub', body: 'The model, pipeline or platform at the center that does the connecting.', when: 'Weeks 2–3', bg: 'bg-sky' },
  { title: 'Build weekly', body: 'Working builds on real data every single week. No slide decks.', when: 'Every week', bg: 'bg-mint' },
  { title: 'Go live', body: 'We ship to production, train your team and stay on call through launch.', when: 'Launch', bg: 'bg-lemon' },
];

export default function Process() {
  return (
    <section id="process" className="mx-auto max-w-site px-4 pt-24 sm:px-6 md:pt-32 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Reveal as="h2" className="font-display text-[clamp(2.4rem,5.6vw,4.3rem)] font-black leading-[1] tracking-[-0.035em]">
          How it goes
        </Reveal>
        <Reveal as="p" delay={100} className="max-w-sm text-[17px] font-medium leading-relaxed">
          Same four steps on every project, so you always know where we are.
        </Reveal>
      </div>

      <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <Reveal as="li" key={s.title} delay={i * 100} tilt={i % 2 ? 2 : -2} className="flex">
            <div className="lift box flex w-full flex-col bg-white p-7">
              <div className="flex items-center justify-between gap-3">
                <span className={`grid h-16 w-16 place-items-center rounded-full border-[3px] border-ink font-display text-[24px] font-black ${s.bg}`}>
                  {i + 1}
                </span>
                <span className="chip">{s.when}</span>
              </div>
              <h3 className="mt-6 font-display text-[24px] font-bold tracking-[-0.02em]">{s.title}</h3>
              <p className="mt-2.5 text-[17px] leading-[1.5] text-pretty">{s.body}</p>
            </div>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
