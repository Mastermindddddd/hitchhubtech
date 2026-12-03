import type { Metadata } from 'next';
import Link from 'next/link';
import PageIntro from '@/components/PageIntro';
import { enquiryLink, teamEmail } from '@/data/contact';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Contact HitchHub Tech about a development project, a business workflow or an Excel template.',
};

const projectEmail = enquiryLink('HitchHub Tech project enquiry');
const templateEmail = enquiryLink('HitchHub Tech template question');

export default function ContactPage() {
  return (
    <>
      <PageIntro
        eyebrow="Contact HitchHub Tech"
        title="Start with what you need."
        description="Tell us about the product, workflow or business task you want to improve. A short, clear brief is enough to begin the conversation."
      />

      <section className="section" aria-labelledby="email-heading">
        <div className="container grid-2">
          <div className="glass contact-card">
            <p className="eyebrow">Project and product enquiries</p>
            <h2 className="section-title" id="email-heading">Email HitchHub Tech.</h2>
            <a className="contact-link" href={`mailto:${teamEmail}`}>{teamEmail}</a>
            <p className="muted">Based in Johannesburg, South Africa.</p>
            <div className="page-actions">
              <a className="button button-primary" href={projectEmail}>Discuss a project</a>
              <a className="button button-secondary" href={templateEmail}>Ask about a template</a>
            </div>
            <p className="small-note muted">These links open your email app.</p>
          </div>
          <div className="contact-brief">
            <p className="eyebrow">A useful first message</p>
            <h2 className="section-title">Give the work some context.</h2>
            <ul className="list-clean">
              <li>What are you trying to build or improve?</li>
              <li>Who will use it, and what do they need to do?</li>
              <li>What tools, designs or data do you already have?</li>
              <li>What would a successful first version include?</li>
              <li>Are there timing, budget or platform constraints?</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="contact-questions-heading">
        <div className="container">
          <div className="section-heading">
            <p className="eyebrow">Before you get in touch</p>
            <h2 className="section-title" id="contact-questions-heading">A little clarity upfront.</h2>
          </div>
          <div className="grid-3">
            <article className="glass feature-card"><h3>How is a project priced?</h3><p className="muted">Custom work is scoped and quoted for its agreed deliverables. Include the information you have so the next discussion can be specific.</p></article>
            <article className="glass feature-card"><h3>Can a template be customised?</h3><p className="muted">Ask about the changes you need. Setup, migration and custom development are separate from the ready-made product price.</p></article>
            <article className="glass feature-card"><h3>Where are the product details?</h3><p className="muted">Each template page explains the included files, supported workflow and software requirements.</p><Link className="inline-link" href="/templates">Explore templates</Link></article>
          </div>
        </div>
      </section>
    </>
  );
}
