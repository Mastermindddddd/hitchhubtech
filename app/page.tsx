import Link from 'next/link';
import Band from '@/components/Band';
import Hero from '@/components/Hero';
import Icon from '@/components/Icons';
import Projects from '@/components/Projects';
import TemplateCard from '@/components/TemplateCard';

const services = [
  { icon: 'layers', title: 'UI design and frontend', text: 'Responsive websites and product interfaces with clear layouts and consistent interactions.' },
  { icon: 'code', title: 'Full-stack development', text: 'Web applications, APIs and integrations that connect the interface to the rules and data behind it.' },
  { icon: 'data', title: 'Dashboards and maps', text: 'Reporting, interactive maps and automation for the decisions your team makes every day.' },
] as const;

export default function Home() {
  return (
    <>
      <Hero />
      <Band />
      <Projects />

      <section className="section container" aria-labelledby="home-services">
        <div className="section-heading">
          <div><h2 className="section-title" id="home-services">What we build</h2></div>
          <Link className="inline-link" href="/services">Explore services</Link>
        </div>
        <div className="grid-3">
          {services.map(service => (
            <article className="feature-card glass" key={service.title}>
              <div className="feature-icon"><Icon name={service.icon} width={25} height={25} /></div>
              <h3>{service.title}</h3>
              <p>{service.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section template-feature-section" aria-labelledby="home-templates">
        <div className="container template-feature-grid">
          <div className="stack">
            <h2 className="section-title" id="home-templates">Excel tools for <span className="gradient-text">service businesses.</span></h2>
            <p className="text-lead">Our first workbook keeps quotes, jobs and customer payments in one place. Preview both sheets and see how it handles deposits and outstanding balances.</p>
            <Link className="button button-secondary align-start" href="/templates">Browse Excel templates</Link>
          </div>
          <TemplateCard featured />
        </div>
      </section>

      <section className="section container" aria-labelledby="home-process">
        <div className="section-heading">
          <div><h2 className="section-title" id="home-process">From brief to handover</h2></div>
          <Link className="inline-link" href="/process">Walk through the process</Link>
        </div>
        <div className="process-preview">
          <article><span className="process-marker" /><h3>Understand the job</h3><p>Agree on the problem, who it affects and what the first release needs to achieve.</p></article>
          <article><span className="process-marker" /><h3>Design and build</h3><p>Work through the interface and the logic together using previews you can try.</p></article>
          <article><span className="process-marker" /><h3>Review and hand over</h3><p>Check the agreed workflows and deliver the instructions your team needs.</p></article>
        </div>
      </section>

      <section className="section container" aria-labelledby="home-contact">
        <div className="cta-panel glass">
          <div className="cta-orbit" aria-hidden="true" />
          <div>
            <h2 className="section-title" id="home-contact">Got a system that needs connecting?</h2>
            <p>Tell us what you’re building and where it needs to fit.</p>
          </div>
          <Link className="button button-primary" href="/contact">Start a conversation</Link>
        </div>
      </section>
    </>
  );
}
