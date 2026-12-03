import Link from 'next/link';
import AboutGlobe from './AboutGlobe';
import styles from './AboutHero.module.css';

export default function AboutHero() {
  return (
    <section className={styles.hero} aria-labelledby="about-title">
      <div className={styles.heroCopy}>
        <p className="eyebrow">About HitchHub Tech</p>
        <h1 id="about-title">Practical thinking.<br /><span>Considered craft.</span></h1>
        <p className="text-lead">HitchHub Tech connects interface design, application development and data work to create useful digital tools for businesses.</p>
        <div className="page-actions">
          <Link className="button button-primary" href="/services">Explore the services</Link>
          <Link className="button button-secondary" href="/contact">Get in touch</Link>
        </div>
      </div>
      <AboutGlobe />
    </section>
  );
}
