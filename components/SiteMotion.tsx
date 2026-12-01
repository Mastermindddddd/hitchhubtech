'use client';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
const MotionContext = createContext({ enabled: true });
export const useSiteMotion = () => useContext(MotionContext);
export default function SiteMotion({ children }: { children: ReactNode }) {
  const [reduced, setReduced] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  const enabled = !reduced;
  useEffect(() => {
    if (!enabled || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const element = root.current;
    if (!element) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const paint = () => { element.style.setProperty('--pointer-x', `${x}px`); element.style.setProperty('--pointer-y', `${y}px`); frame = 0; };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      x = event.clientX; y = event.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(frame); };
  }, [enabled]);
  const value = useMemo(() => ({ enabled }), [enabled]);
  return <MotionContext.Provider value={value}><div ref={root} className="site-root" data-motion={enabled ? 'on' : 'off'}><div className="ambient-light" aria-hidden="true" />{children}</div></MotionContext.Provider>;
}
