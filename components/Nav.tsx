'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icons';
import Logo from './Logo';

const links = [
  { href: '/services', label: 'Services' },
  { href: '/templates', label: 'Templates' },
  { href: '/process', label: 'Process' },
  { href: '/about', label: 'About' },
];

export default function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      menuButton.current?.focus();
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [open]);

  const navLinks = links.map(({ href, label }) => (
    <Link
      key={href}
      href={href}
      onClick={() => setOpen(false)}
      aria-current={pathname === href || pathname.startsWith(href + '/') ? 'page' : undefined}
    >
      {label}
    </Link>
  ));

  return (
    <header className="site-header">
      <div className="nav-wrap container">
        <Link className="brand" href="/" onClick={() => setOpen(false)} aria-label="HitchHub Tech home">
          <Logo />
          <span>HitchHub Tech<span className="brand-period">.</span></span>
        </Link>
        <nav aria-label="Primary navigation" className="desktop-nav">{navLinks}</nav>
        <div className="nav-actions">
          <Link href="/contact" className="button button-small button-primary desktop-contact">Let’s build</Link>
          <button
            ref={menuButton}
            className="menu-button"
            type="button"
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen(!open)}
          >
            <Icon name={open ? 'close' : 'menu'} />
            <span>{open ? 'Close' : 'Menu'}</span>
          </button>
        </div>
      </div>
      <div id="mobile-navigation" className="mobile-navigation container glass" hidden={!open}>
        <nav aria-label="Mobile navigation">
          {navLinks}
          <Link href="/contact" onClick={() => setOpen(false)}>Contact</Link>
        </nav>
      </div>
    </header>
  );
}
