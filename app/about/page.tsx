import type { Metadata } from 'next';
import Link from 'next/link';
import AboutHero from '@/components/AboutHero';
import AboutDice from '@/components/AboutDice';

export const metadata: Metadata = {
  title: 'About',
  description: 'Meet the HitchHub Tech team. Interface design, full-stack development and practical data tools from Johannesburg, South Africa.',
};

const principles = [
  {
    title: 'Start with the useful part',
    description: 'Understand the work a tool needs to support. A clear workflow gives the design and implementation something concrete to serve.',
  },
  {
    title: 'Care about the details',
    description: 'Readable information, consistent interaction and helpful feedback shape how a product feels in everyday use.',
  },
  {
    title: 'Follow the input to the result',
    description: 'Check the business logic as well as the screen. Make exceptions visible and state what has been verified.',
  },
];

export default function AboutPage() {
  return (
    <>
      <AboutHero />
      <div id="dice-avalanche" className="container">
        <AboutDice />
      </div>

      <section className="section" aria-labelledby="business-heading">
        <div className="container grid-2">
          <div>
            <p className="eyebrow">The business</p>
            <h2 className="section-title" id="business-heading">Built around the work people need to do.</h2>
          </div>
          <div className="stack muted">
            <p>We are the HitchHub Tech team, based in Johannesburg, South Africa. We bring design, development and data skills together to build useful digital products.</p>
            <p>The work spans websites and web applications, UI implementation, business dashboards, data workflows and geospatial tools. These disciplines come together when a product needs a clear interface and a working system behind it.</p>
            <p>Alongside custom development, HitchHub Tech creates original Excel templates for defined business tasks. Each product has a stated scope, instructions and software requirements.</p>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="principles-heading">
        <div className="container">
          <div className="section-heading">
            <p className="eyebrow">Our approach</p>
            <h2 className="section-title" id="principles-heading">Make the useful thing well.</h2>
          </div>
          <div className="grid-3">
            {principles.map((principle) => (
              <article className="glass feature-card" key={principle.title}>
                <h3>{principle.title}</h3>
                <p className="muted">{principle.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="ways-heading">
        <div className="container glass about-callout">
          <div>
            <p className="eyebrow">Two ways to work with HitchHub Tech</p>
            <h2 className="section-title" id="ways-heading">A focused template or a custom solution.</h2>
            <p className="muted">Start with a defined template when it fits the job. Discuss a custom build when your workflow needs something different.</p>
          </div>
          <div className="page-actions">
            <Link className="button button-primary" href="/templates">Explore templates</Link>
            <Link className="button button-secondary" href="/contact">Discuss a project</Link>
          </div>
        </div>
      </section>
    </>
  );
}
