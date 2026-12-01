import type { Metadata } from 'next';
import Link from 'next/link';
import ServicesHero from '@/components/ServicesHero';
import Band from '@/components/Band';
import { extendedServices } from '@/data/services';

export const metadata: Metadata = {
  title: 'Services',
  description: 'UI engineering, full-stack web applications, dashboards, maps and workflow automation from HitchHub Tech.',
};

const services = [
  {
    id: 'service-ui',
    title: 'UI design & frontend',
    category: 'The experience',
    description: 'Turn a product idea into clear, responsive interfaces. Consider the screen layout, the interaction and the states people meet along the way.',
    includes: ['Interface layouts and component styling', 'Responsive web implementation', 'Keyboard, touch and motion behaviour'],
  },
  {
    id: 'service-apps',
    title: 'Full-stack applications',
    category: 'The working system',
    description: 'Connect the interface to the data and business rules behind it. Build the workflow around the people who need to use and maintain it.',
    includes: ['Application pages and user workflows', 'API and data integration', 'Validation and clear error handling'],
  },
  {
    id: 'service-data',
    title: 'Dashboards & maps',
    category: 'The useful view',
    description: 'Make operational information easier to explore. Bring reporting, filters and spatial context together around the questions the data needs to answer.',
    includes: ['Custom reporting and data exploration', 'Interactive maps and location views', 'Metric definitions and useful controls'],
  },
  {
    id: 'service-automation',
    title: 'Workflow automation',
    category: 'The connection',
    description: 'Reduce repeated manual work by connecting tools and making data handling consistent. Keep the rules and exceptions understandable.',
    includes: ['Import, export and integration workflows', 'Data validation and transformations', 'Practical handover documentation'],
  },
];

const tools = ['React & Next.js', 'TypeScript', 'Python', 'SQL', 'GIS', 'Power BI'];

export default function ServicesPage() {
  return (
    <>
      <ServicesHero />
      <Band variant="frosted" />

      <section className="section" aria-labelledby="services-heading">
        <div className="container">
          <div className="section-heading">
            <p className="eyebrow">What we can build</p>
            <h2 className="section-title" id="services-heading">One product. Connected disciplines.</h2>
            <p className="muted">Choose a focused piece of work or scope an application from interface through to its underlying workflow.</p>
          </div>
          <div className="grid-2">
            {[...services, ...extendedServices].map((service) => (
              <article className="glass service-card" key={service.id} id={service.id}>
                <p className="eyebrow">{service.category}</p>
                <h3>{service.title}</h3>
                <p className="muted">{service.description}</p>
                <ul className="list-clean">
                  {service.includes.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="tools-heading">
        <div className="container grid-2">
          <div>
            <p className="eyebrow">A practical toolkit</p>
            <h2 className="section-title" id="tools-heading">Fit the tools to the task.</h2>
            <p className="muted">The right approach depends on your existing systems, data, delivery constraints and the people who will maintain the result.</p>
            <div className="pill-row" aria-label="Tools used across HitchHub Tech work">
              {tools.map((tool) => <span className="pill" key={tool}>{tool}</span>)}
            </div>
          </div>
          <div className="glass feature-card">
            <h3>Need a template rather than a custom build?</h3>
            <p className="muted">Explore a defined workflow with clear instructions and stated limits. Custom setup and development are scoped separately.</p>
            <Link className="inline-link" href="/templates">Explore Excel templates</Link>
          </div>
        </div>
      </section>
    </>
  );
}
