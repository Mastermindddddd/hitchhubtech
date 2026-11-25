'use client';

import { useEffect, useRef, useState } from 'react';

// Counts the leading number of a value like "31%", "-58%" or "40k" up from 0
// the first time it scrolls into view. Values with more than one number
// (e.g. "2d → 4h") render as-is.
const PATTERN = /^(-?)(\d+)(\D*)$/;

export default function CountUp({ value, duration = 1400 }: { value: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [text, setText] = useState(value);

  useEffect(() => {
    const m = value.match(PATTERN);
    const el = ref.current;
    if (!m || !el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const [, sign, num, suffix] = m;
    const target = parseInt(num, 10);
    let raf = 0;
    setText(`${sign}0${suffix}`);

    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 4); // strong ease-out
          setText(`${sign}${Math.round(target * eased)}${suffix}`);
          if (t < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.6 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">{text}</span>
    </span>
  );
}
