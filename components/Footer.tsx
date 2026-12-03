import Link from 'next/link';
import Logo from './Logo';
import { teamEmail } from '@/data/contact';
export default function Footer() {
  return <footer className="site-footer"><div className="container footer-top"><div><Link className="brand" href="/"><Logo /><span>HitchHub Tech<span className="brand-period">.</span></span></Link><p>Thoughtful interfaces.<br />Practical tools. Connected systems.</p></div><nav aria-label="Footer navigation"><Link href="/services">Services</Link><Link href="/templates">Excel templates</Link><Link href="/process">Our process</Link><Link href="/about">About HitchHub Tech</Link><Link href="/contact">Contact</Link></nav><div className="footer-contact"><span className="eyebrow">Start a conversation</span><a href={`mailto:${teamEmail}`}>{teamEmail}</a><span className="muted">Johannesburg, South Africa</span></div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} HitchHub Tech.</span><span>The HitchHub Tech team.</span></div></footer>;
}
