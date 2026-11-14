'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';

// Design canvas — scaled down to fit narrow screens.
const W = 520;
const H = 440;

const log = [
  { k: 'ingest', v: '40k devices synced' },
  { k: 'train', v: 'model v12 · loss 0.031' },
  { k: 'deploy', v: 'eu-west · 3 regions' },
  { k: 'handoff', v: 'team trained ✓' },
];

const BASE = { x: 9, y: -15 };

export default function HeroStack() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [active, setActive] = useState(0);

  // fit canvas to container width
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.min(1, e.contentRect.width / W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // log cycling + pointer tilt (both skipped under reduced motion)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const id = window.setInterval(() => setActive((a) => (a + 1) % log.length), 1500);

    const tilt = tiltRef.current;
    const wrap = wrapRef.current;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let raf = 0;
    let visible = true;
    const target = { x: BASE.x, y: BASE.y };
    const cur = { x: BASE.x, y: BASE.y };

    const onMove = (e: PointerEvent) => {
      if (!wrap) return;
      const r = wrap.getBoundingClientRect();
      const nx = Math.max(-1.5, Math.min(1.5, (e.clientX - (r.left + r.width / 2)) / r.width));
      const ny = Math.max(-1.5, Math.min(1.5, (e.clientY - (r.top + r.height / 2)) / r.height));
      target.y = BASE.y + nx * 14;
      target.x = BASE.x - ny * 12;
    };
    const onLeave = () => {
      target.x = BASE.x;
      target.y = BASE.y;
    };
    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!visible || !tilt) return;
      cur.x += (target.x - cur.x) * 0.07;
      cur.y += (target.y - cur.y) * 0.07;
      tilt.style.transform = `rotateX(${cur.x.toFixed(2)}deg) rotateY(${cur.y.toFixed(2)}deg)`;
    };
    if (fine) {
      window.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerleave', onLeave);
      raf = requestAnimationFrame(frame);
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    if (wrap) io.observe(wrap);

    return () => {
      window.clearInterval(id);
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const card =
    'absolute border-2 border-ink rounded-[22px] shadow-[8px_8px_0_0_#0F0F0D]';
  const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` } as CSSProperties);

  return (
    <div
      ref={wrapRef}
      className="relative w-full max-w-[32.5rem] mx-auto lg:mx-0"
      style={{ height: H * scale }}
      role="img"
      aria-label="Illustration of three connected system panels: a live forecasting chart, an uptime reading and a deployment log"
    >
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{ width: W, height: H, transform: `scale(${scale})` }}
        aria-hidden="true"
      >
        <div className="w-full h-full" style={{ perspective: '1300px' }}>
          <div
            ref={tiltRef}
            className="relative w-full h-full"
            style={{
              transformStyle: 'preserve-3d',
              transform: `rotateX(${BASE.x}deg) rotateY(${BASE.y}deg)`,
            }}
          >
            {/* Card A — forecast chart */}
            <div className="absolute left-0 top-0" style={{ width: 360, height: 200, transform: 'translateZ(0px)' }}>
              <div className={`${card} stack-in inset-0 bg-ink text-paper p-4`} style={d(300)}>
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider">
                  <span className="opacity-70">orbitline / forecast</span>
                  <span className="flex items-center gap-1.5 text-lime">
                    <span className="w-1.5 h-1.5 rounded-full bg-lime" /> live
                  </span>
                </div>
                <svg viewBox="0 0 328 110" className="w-full mt-3 overflow-visible">
                  <path
                    d="M0 90C30 80 50 95 80 70S130 60 160 55S220 70 250 40S300 30 328 12V110H0Z"
                    fill="#D4FF3A"
                    fillOpacity="0.12"
                  />
                  <path
                    className="chart-line"
                    pathLength={1}
                    d="M0 90C30 80 50 95 80 70S130 60 160 55S220 70 250 40S300 30 328 12"
                    fill="none"
                    stroke="#D4FF3A"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <circle cx="328" cy="12" r="5" fill="#D4FF3A" />
                  <circle className="chart-ping" cx="328" cy="12" r="5" fill="none" stroke="#D4FF3A" strokeWidth="1.5" />
                </svg>
                <div className="flex justify-between font-mono text-[10px] opacity-50 mt-1">
                  <span>MON</span><span>WED</span><span>FRI</span><span>+3d</span>
                </div>
              </div>
            </div>

            {/* Card B — uptime */}
            <div className="absolute right-0 top-[128px]" style={{ width: 232, height: 172, transform: 'translateZ(55px)' }}>
              <div className={`${card} stack-in inset-0 bg-lime text-ink p-5 flex flex-col justify-between`} style={d(450)}>
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider opacity-70">uptime · 40k devices</p>
                  <p className="font-serif italic leading-none text-[58px] mt-2">99.98%</p>
                </div>
                <div className="flex items-end gap-[5px] h-9">
                  {Array.from({ length: 20 }).map((_, i) => (
                    <span
                      key={i}
                      className="bar flex-1 h-full bg-ink rounded-[2px]"
                      style={{ animationDelay: `${(i * 137) % 1400}ms` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Card C — deploy log */}
            <div className="absolute left-[26px] top-[262px]" style={{ width: 350, height: 170, transform: 'translateZ(110px)' }}>
              <div className={`${card} stack-in inset-0 bg-paper text-ink overflow-hidden`} style={d(600)}>
                <div className="flex items-center gap-1.5 px-4 py-2.5 border-b-2 border-ink">
                  <span className="w-2.5 h-2.5 rounded-full bg-flame border border-ink" />
                  <span className="w-2.5 h-2.5 rounded-full bg-lime border border-ink" />
                  <span className="w-2.5 h-2.5 rounded-full bg-paper2 border border-ink" />
                  <span className="ml-2 font-mono text-[11px] uppercase tracking-wider opacity-70">deploy.log</span>
                </div>
                <ul className="font-mono text-[12px] p-2">
                  {log.map((l, i) => (
                    <li
                      key={l.k}
                      className={`flex gap-3 px-2.5 py-[5px] rounded-md transition-colors duration-150 ${
                        i === active ? 'bg-lime' : ''
                      }`}
                    >
                      <span className="w-[60px] shrink-0 opacity-60">{l.k}</span>
                      <span>{l.v}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Floating badge */}
            <div className="absolute left-[10px] top-[216px]" style={{ transform: 'translateZ(160px)' }}>
              <div
                className="stack-in flex items-center gap-2 rounded-full border-2 border-ink bg-flame px-3.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-wider shadow-[4px_4px_0_0_#0F0F0D]"
                style={d(800)}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-ink" /> shipped
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
