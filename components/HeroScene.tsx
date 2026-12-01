'use client';
import { useEffect, useRef, type PointerEvent } from 'react';
import Icon from './Icons';
import { useSiteMotion } from './SiteMotion';
export default function HeroScene() {
  const scene = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const { enabled } = useSiteMotion();
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const reset = () => { cancelAnimationFrame(frame.current); frame.current = 0; scene.current?.style.setProperty('--scene-x', '0deg'); scene.current?.style.setProperty('--scene-y', '0deg'); };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!enabled || event.pointerType !== 'mouse' || !scene.current) return;
    const bounds = scene.current.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width - .5) * 12;
    const y = ((event.clientY - bounds.top) / bounds.height - .5) * -10;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => { scene.current?.style.setProperty('--scene-x', `${x.toFixed(2)}deg`); scene.current?.style.setProperty('--scene-y', `${y.toFixed(2)}deg`); frame.current = 0; });
  };
  return <div className="hero-scene" id="hero-scene" ref={scene} onPointerMove={move} onPointerLeave={reset} aria-hidden="true"><div className="scene-grid" /><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="scene-core"><div className="interface-window glass"><div className="window-chrome"><span className="window-dots"><i /><i /><i /></span><span>interface / exploration</span><Icon name="layers" width={15} height={15} /></div><div className="interface-content"><div className="interface-sidebar"><span className="sidebar-logo" /><i /><i /><i /><i /></div><div className="interface-main"><div className="interface-heading"><span>Designed to connect</span><span className="tiny-pill">UI system</span></div><div className="interface-stats"><div><i /><b /><span /></div><div><i /><b /><span /></div></div><div className="interface-chart"><span className="chart-label">A visual language that holds together</span><div className="chart-bars">{[36, 52, 43, 68, 60, 82, 74, 91, 83, 100].map((height, i) => <i key={i} style={{ height: `${height}%` }} />)}</div></div></div></div></div><div className="float-object code-object glass"><span className="object-icon"><Icon name="code" /></span><div><small>Full-stack thinking</small><code>interface + logic + data</code></div></div><div className="float-object template-object glass"><span className="object-icon mint"><Icon name="sheet" /></span><div><small>Practical by design</small><strong>Excel templates</strong></div></div><div className="float-object data-object"><Icon name="data" width={29} height={29} /></div><div className="scene-note"><span />Interface concept. Built for this website.</div></div></div>;
}
