'use client';

import { useEffect, useRef, type CSSProperties } from 'react';

type Piece = {
  label: string;
  bg: string;
  pos: CSSProperties;
  rot: number;
  depth: number;
  delay: number;
  round?: boolean;
  big?: boolean;
};

// Positions are percentages of the art canvas so it scales down on phones.
const pieces: Piece[] = [
  { label: 'AI', bg: 'bg-lav', pos: { left: '7%', top: '6%', width: '43%', height: '29%' }, rot: -6, depth: 14, delay: 250 },
  { label: 'Cloud', bg: 'bg-sky', pos: { right: '2%', top: '14%', width: '37%', aspectRatio: '1' }, rot: 0, depth: 22, delay: 350, round: true },
  { label: 'HUB', bg: 'bg-pink', pos: { left: '20%', top: '38%', width: '45%', height: '33%' }, rot: 4, depth: 8, delay: 650, big: true },
  { label: 'Data', bg: 'bg-mint', pos: { left: '0%', bottom: '4%', width: '35%', height: '23%' }, rot: 3, depth: 18, delay: 450 },
  { label: 'Product', bg: 'bg-orange', pos: { right: '5%', bottom: '8%', width: '41%', height: '23%' }, rot: -4, depth: 12, delay: 550 },
];

export default function HeroArt() {
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  // Pieces drift away from the cursor at different depths. The transform is
  // set on each piece's own wrapper, not via a shared CSS variable.
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    let raf = 0;

    const loop = () => {
      cur.x += (target.x - cur.x) * 0.08;
      cur.y += (target.y - cur.y) * 0.08;
      refs.current.forEach((el, i) => {
        const d = pieces[i]?.depth ?? 10;
        if (el) el.style.transform = `translate3d(${(cur.x * d).toFixed(2)}px, ${(cur.y * d).toFixed(2)}px, 0)`;
      });
      raf = Math.abs(target.x - cur.x) > 0.001 || Math.abs(target.y - cur.y) > 0.001 ? requestAnimationFrame(loop) : 0;
    };

    const onMove = (e: PointerEvent) => {
      target.x = -(e.clientX / window.innerWidth - 0.5);
      target.y = -(e.clientY / window.innerHeight - 0.5);
      if (!raf) raf = requestAnimationFrame(loop);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="relative mx-auto aspect-[540/520] w-full max-w-[560px] [container-type:inline-size]" aria-hidden="true">
      {pieces.map((p, i) => (
        <div key={p.label} ref={(el) => { refs.current[i] = el; }} className="absolute" style={p.pos}>
          <div
            className="drop h-full w-full"
            style={{ '--d': `${p.delay}ms`, '--spin': `${p.rot * -3}deg`, '--fy': `${-6 - (i % 3) * 4}px`, animationDuration: `800ms, ${5 + i}s` } as CSSProperties}
          >
            <div
              className={`piece box grid h-full w-full place-items-center font-display ${p.bg} ${p.round ? '!rounded-full' : ''} ${
                p.big ? 'text-[6.4cqw] font-black' : 'text-[4.2cqw] font-bold'
              }`}
              style={{ transform: `rotate(${p.rot}deg)`, '--rot': `${p.rot}deg` } as CSSProperties}
            >
              {p.label}
            </div>
          </div>
        </div>
      ))}

      {/* star sticker */}
      <div className="drop absolute right-[27%] top-[-3%] w-[20%]" style={{ '--d': '850ms', '--spin': '-40deg' } as CSSProperties}>
        <svg viewBox="0 0 100 100" className="spin block w-full">
          <path d="M50 4 61 36 95 38 68 58 78 92 50 72 22 92 32 58 5 38 39 36Z" fill="var(--lemon)" stroke="var(--ink)" strokeWidth="3.5" strokeLinejoin="round" />
        </svg>
      </div>

      <div className="drop absolute left-[50%] top-[2%]" style={{ '--d': '950ms', '--spin': '30deg' } as CSSProperties}>
        <span className="box block rotate-[8deg] whitespace-nowrap !rounded-full bg-white px-[3cqw] py-[1.8cqw] font-display text-[2.8cqw] font-bold !shadow-[4px_4px_0_var(--ink)]">
          ✦ shipped live
        </span>
      </div>
    </div>
  );
}
