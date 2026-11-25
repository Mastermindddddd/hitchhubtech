import Logo from './Logo';

const links = [
  { href: '#work', label: 'Work' },
  { href: '#process', label: 'How we work' },
];

export default function Nav() {
  return (
    <header className="sticky top-0 z-50 px-4 pt-4 sm:px-6 lg:px-10">
      <div className="box mx-auto flex max-w-site items-center justify-between bg-white py-2.5 pl-4 pr-2.5 sm:pl-5">
        <a href="#top" className="flex items-center gap-2.5 font-display text-[18px] font-black tracking-[-0.02em] sm:text-[21px]">
          <Logo />
          hitchhubtech
        </a>
        <nav aria-label="Primary" className="flex items-center gap-1 text-[15px] font-bold">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="hidden rounded-full px-4 py-2.5 transition-colors duration-150 hh:bg-lemon sm:inline-block"
            >
              {l.label}
            </a>
          ))}
          <a href="#contact" className="ml-1 rounded-full bg-ink px-4 py-2.5 text-white transition-colors duration-150 hh:bg-pink hh:text-ink sm:px-5">
            Let&apos;s talk →
          </a>
        </nav>
      </div>
    </header>
  );
}
