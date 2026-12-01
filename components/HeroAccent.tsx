'use client';

import { useCallback, useEffect, useRef, type PointerEvent } from 'react';
import Icon from './Icons';
import { useSiteMotion } from './SiteMotion';

type HeroAccentProps = { variant: 'code' | 'sheets' };
const gridCells = Array.from({ length: 20 }, (_, index) => index);

export default function HeroAccent({ variant }: HeroAccentProps) {
  const artwork = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const finePointer = useRef(false);
  const target = useRef({ x: 0, y: 0 });
  const { enabled } = useSiteMotion();

  const reset = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    target.current = { x: 0, y: 0 };
    const element = artwork.current;
    if (!element) return;
    element.style.setProperty('--art-x', '0px');
    element.style.setProperty('--art-y', '0px');
    element.style.setProperty('--art-rotate-x', '0deg');
    element.style.setProperty('--art-rotate-y', '0deg');
  }, []);

  useEffect(() => {
    const query = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => {
      finePointer.current = enabled && query.matches;
      if (!finePointer.current) reset();
    };
    sync();
    query.addEventListener('change', sync);
    return () => {
      query.removeEventListener('change', sync);
      finePointer.current = false;
      reset();
    };
  }, [enabled, reset]);

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!enabled || !finePointer.current || event.pointerType !== 'mouse' || !artwork.current) return;
    const bounds = artwork.current.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    target.current = {
      x: Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1)),
      y: Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1)),
    };
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      const element = artwork.current;
      if (element) {
        const { x, y } = target.current;
        element.style.setProperty('--art-x', `${(x * 8).toFixed(2)}px`);
        element.style.setProperty('--art-y', `${(y * 8).toFixed(2)}px`);
        element.style.setProperty('--art-rotate-x', `${(-y * 6).toFixed(2)}deg`);
        element.style.setProperty('--art-rotate-y', `${(x * 6).toFixed(2)}deg`);
      }
      frame.current = 0;
    });
  };

  return (
    <div ref={artwork} className="page-hero-art" data-art={variant} onPointerMove={move} onPointerLeave={reset} aria-hidden="true">
      <div className="page-art-halo" />
      <div className="page-art-stage">
        {variant === 'code' ? (
          <>
            <div className="page-art-window">
              <div className="page-art-chrome"><span className="page-art-dots"><i /><i /><i /></span><span>interface / system</span></div>
              <div className="page-art-interface">
                <div className="page-art-sidebar"><i /><i /><i /><i /></div>
                <div className="page-art-layout"><span /><div><i /><i /></div><b /><i /></div>
              </div>
            </div>
            <div className="page-art-float page-art-code"><Icon name="code" width={38} height={38} /><span>UI + logic</span></div>
            <div className="page-art-float page-art-connect"><svg viewBox="0 0 100 60" width="100" height="60"><circle cx="35" cy="30" r="24" fill="var(--mint)" stroke="var(--ink)" strokeWidth="3" /><circle cx="65" cy="30" r="24" fill="var(--pink)" stroke="var(--ink)" strokeWidth="3" style={{ mixBlendMode: 'multiply' }} /></svg></div>
            <span className="page-art-float page-art-label">Built to connect</span>
          </>
        ) : (
          <>
            <div className="page-art-sheet">
              <div className="page-art-sheet-title"><Icon name="sheet" width={22} height={22} /><span>Everyday tools</span></div>
              <div className="page-art-sheet-head"><span /><span /><span /><span /></div>
              <div className="page-art-sheet-grid">{gridCells.map(cell => <span key={cell}><i /></span>)}</div>
            </div>
            <div className="page-art-float page-art-tab page-art-tab-jobs"><Icon name="check" width={19} height={19} /><span>Jobs</span></div>
            <div className="page-art-float page-art-tab page-art-tab-payments"><Icon name="sheet" width={19} height={19} /><span>Payments</span></div>
            <div className="page-art-float page-art-sheet-star"><Icon name="spark" width={38} height={38} /></div>
          </>
        )}
      </div>
    </div>
  );
}
