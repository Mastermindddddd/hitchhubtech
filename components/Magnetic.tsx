'use client';

import { useEffect, useRef, type ReactNode } from 'react';

// Pulls its child gently toward the cursor while the pointer is nearby,
// then eases back. Fine pointers only; off under reduced motion.
export default function Magnetic({ children, strength = 0.3, reach = 40 }: { children: ReactNode; strength?: number; reach?: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    let raf = 0;

    const loop = () => {
      cur.x += (target.x - cur.x) * 0.15;
      cur.y += (target.y - cur.y) * 0.15;
      el.style.transform = `translate3d(${cur.x.toFixed(2)}px, ${cur.y.toFixed(2)}px, 0)`;
      if (Math.abs(target.x - cur.x) > 0.05 || Math.abs(target.y - cur.y) > 0.05) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
      }
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const inside =
        e.clientX > r.left - reach && e.clientX < r.right + reach &&
        e.clientY > r.top - reach && e.clientY < r.bottom + reach;
      target.x = inside ? (e.clientX - cx) * strength : 0;
      target.y = inside ? (e.clientY - cy) * strength : 0;
      kick();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, [strength, reach]);

  return (
    <span ref={ref} className="inline-block">
      {children}
    </span>
  );
}
