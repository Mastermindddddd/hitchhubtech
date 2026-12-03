import type { Metadata } from 'next';
import ProcessJourney from '@/components/ProcessJourney';

export const metadata: Metadata = {
  title: 'Process',
  description: 'How HitchHub Tech takes a digital project from a clear brief through working previews, checks and handover.',
};

export default function ProcessPage() {
  return (
    <>
      <ProcessJourney />

      <section className="section" aria-labelledby="review-heading">
        <div className="container">
          <div className="section-heading">
            <p className="eyebrow">What you can review</p>
            <h2 className="section-title" id="review-heading">The work, in a useful form.</h2>
          </div>
          <div className="grid-3">
            <article className="glass feature-card"><h3>A written scope</h3><p className="muted">What is included, what decisions are needed and what the current piece of work should deliver.</p></article>
            <article className="glass feature-card"><h3>Working previews</h3><p className="muted">A way to inspect the interface and walk through the intended workflow before a release.</p></article>
            <article className="glass feature-card"><h3>A usable handover</h3><p className="muted">Instructions, relevant setup details and the limits of the delivered version.</p></article>
          </div>
          <p className="section-note muted">Ready-made templates have a defined scope and their own documentation. Changes beyond that scope can be discussed as separate custom work.</p>
        </div>
      </section>
    </>
  );
}
