'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import Icon from './Icons';
import { useSiteMotion } from './SiteMotion';
import ServicesCorolla from './ServicesCorolla';
import styles from '@/app/services/hero.module.css';

const modes = [
  { id: 'ui', label: 'UI & frontend', short: 'Interface', icon: 'layers', number: '01', title: 'Make the experience feel considered.', description: 'Responsive interfaces, reusable components and clear interaction states. The details work together across screens.', scope: 'Design systems / responsive UI / interaction', accent: 'var(--lav)' },
  { id: 'stack', label: 'Full-stack', short: 'Application', icon: 'code', number: '02', title: 'Connect what people see to what happens.', description: 'Application workflows, APIs and data integration, with validation and useful feedback between each layer.', scope: 'Applications / APIs / business logic', accent: 'var(--pink)' },
  { id: 'data', label: 'Dashboards & maps', short: 'Information', icon: 'globe', number: '03', title: 'Give the information a useful shape.', description: 'Reporting, filters and spatial context built around the questions your data needs to answer.', scope: 'Dashboards / GIS / data exploration', accent: 'var(--mint)' },
  { id: 'flow', label: 'Automation', short: 'Workflow', icon: 'spark', number: '04', title: 'Let the workflow carry the repeated work.', description: 'Connect imports, transformations and tools. Keep the rules visible and give exceptions a clear place to go.', scope: 'Integration / validation / data workflows', accent: 'var(--lemon)' },
] as const;
type ModeId = typeof modes[number]['id'];

function Dots() { return <span className={styles.dots}><i /><i /><i /></span>; }

function InterfaceScene() {
  return <>
    <div className={`${styles.mainLayer} ${styles.interfaceWindow}`}>
      <div className={styles.windowBar}><Dots /><span>workspace / interface</span><Icon name="grid" width={16} height={16} /></div>
      <div className={styles.interfaceBody}>
        <aside className={styles.interfaceSidebar}><span /><i /><i /><i /><i /></aside>
        <div className={styles.interfaceCanvas}>
          <div className={styles.interfaceHeading}><span>Your workspace</span><i /></div>
          <div className={styles.interfaceBanner}><span /><i /><i /></div>
          <div className={styles.interfaceCards}><div><Icon name="layers" width={20} height={20} /><i /><i /></div><div><Icon name="globe" width={20} height={20} /><i /><i /></div></div>
          <div className={styles.interfaceAction}><span /><i /></div>
        </div>
      </div>
    </div>
    <div className={`${styles.floatLayer} ${styles.phonePosition}`}><div className={styles.phone}><span className={styles.phoneSpeaker} /><div className={styles.phoneHeader}><i /><Icon name="menu" width={12} height={12} /></div><div className={styles.phoneBanner}><i /><i /></div><div className={styles.phoneCards}><i /><i /></div><span className={styles.phoneAction} /></div></div>
    <div className={`${styles.floatLayer} ${styles.interfaceBadgePosition}`}><div className={`${styles.sticker} ${styles.interfaceBadge}`}><Icon name="layers" width={18} height={18} /><span>Across every screen</span></div></div>
    <div className={styles.canvasAnnotation}>LAYOUT + COMPONENTS + STATES</div>
  </>;
}

function StackScene() {
  return <>
    <svg className={styles.connections} viewBox="0 0 600 340" preserveAspectRatio="none"><path className={styles.connectionTrack} d="M158 171H253M348 171H443" /><path className={styles.connectionPulse} d="M158 171H253M348 171H443" /><path d="m241 164 12 7-12 7m190-14 12 7-12 7" /></svg>
    <div className={`${styles.mainLayer} ${styles.apiFile}`}><span /><code>/api/records</code><Icon name="code" width={17} height={17} /></div>
    <div className={`${styles.networkNode} ${styles.clientNode}`}><div className={styles.nodeGlyph}><Icon name="layers" width={28} height={28} /></div><strong>Interface</strong><span>Input + feedback</span></div>
    <div className={`${styles.networkNode} ${styles.serverNode}`}><div className={styles.nodeGlyph}><Icon name="code" width={29} height={29} /></div><strong>API</strong><span>Rules + validation</span></div>
    <div className={`${styles.networkNode} ${styles.storageNode}`}><div className={styles.nodeGlyph}><Icon name="data" width={29} height={29} /></div><strong>Data</strong><span>Store + retrieve</span></div>
    <span className={`${styles.connectionLabel} ${styles.requestLabel}`}>request</span><span className={`${styles.connectionLabel} ${styles.responseLabel}`}>response</span>
    <div className={`${styles.floatLayer} ${styles.logicBadgePosition}`}><div className={`${styles.sticker} ${styles.logicBadge}`}><span className={styles.smallDot} />validate <span>→</span> save <span>→</span> respond</div></div>
    <div className={styles.canvasAnnotation}>THREE LAYERS. ONE WORKING FLOW.</div>
  </>;
}

function DataScene() {
  return <>
    <div className={`${styles.mainLayer} ${styles.mapPanel}`}>
      <div className={styles.mapLabel}><Icon name="globe" width={16} height={16} />Spatial context</div>
      <svg className={styles.mapDrawing} viewBox="0 0 420 280" preserveAspectRatio="xMidYMid slice">
        <path d="M0 0h420v280H0Z" fill="#edf5dd" /><path d="m0 35 125-12 45 89-99 61L0 137Zm175-15 144-2 20 105-122 17Zm-85 171 112-47 48 136H69Zm180-46 150-21v156H268Z" fill="var(--mint)" stroke="#c0d7b1" strokeWidth="2" />
        <path d="M-20 207C77 171 100 139 177 153s97-40 161-52 55-45 99-42" fill="none" stroke="var(--sky)" strokeWidth="26" />
        <path d="M-20 36 438 240M50-20l155 320M327-15 228 300M-10 126l440-12" fill="none" stroke="#fffdf6" strokeWidth="13" /><path d="M-20 36 438 240M50-20l155 320M327-15 228 300M-10 126l440-12" fill="none" stroke="#a3a18d" strokeWidth="1.5" />
        <path d="m109 91 85 54 76-32 69 62" fill="none" stroke="var(--ink)" strokeWidth="3" strokeDasharray="5 6" />
        <g fill="var(--pink)" stroke="var(--ink)" strokeWidth="3"><circle cx="109" cy="91" r="10" /><circle cx="194" cy="145" r="10" /><circle cx="270" cy="113" r="10" /></g><circle cx="339" cy="175" r="10" fill="var(--lemon)" stroke="var(--ink)" strokeWidth="3" />
      </svg>
    </div>
    <div className={`${styles.floatLayer} ${styles.reportPosition}`}><div className={styles.reportPanel}><div className={styles.reportTitle}><Icon name="data" width={17} height={17} /><strong>A useful view</strong></div><div className={styles.reportFilters}><span>Filter</span><i /></div><div className={styles.reportBars}>{[43, 67, 55, 87, 64].map((height, i) => <i key={i} style={{ height: `${height}%` }} />)}</div><div className={styles.reportKey}><i /><span>Explore the detail</span></div></div></div>
    <div className={`${styles.floatLayer} ${styles.mapBadgePosition}`}><div className={`${styles.sticker} ${styles.mapBadge}`}><Icon name="globe" width={17} height={17} /><span>Patterns into perspective</span></div></div>
    <div className={styles.canvasAnnotation}>ILLUSTRATIVE MAP + REPORT. NO LIVE DATA.</div>
  </>;
}

function FlowScene() {
  return <>
    <svg className={styles.connections} viewBox="0 0 600 340" preserveAspectRatio="none"><path className={styles.connectionTrack} d="M154 172H243M346 172H391V83H452M346 172H391V258H452" /><path className={styles.connectionPulse} d="M154 172H243M346 172H391V83H452M346 172H391V258H452" /><path d="M231 165l12 7-12 7M440 76l12 7-12 7M440 251l12 7-12 7" /></svg>
    <div className={`${styles.flowNode} ${styles.inputNode}`}><Icon name="sheet" width={27} height={27} /><strong>Input</strong><span>Import records</span></div>
    <div className={styles.gatePosition}><div className={styles.gate}><div><Icon name="check" width={30} height={30} /><strong>Check</strong></div></div></div>
    <div className={`${styles.flowNode} ${styles.outputNode}`}><Icon name="layers" width={25} height={25} /><strong>Connect</strong><span>Transform + send</span></div>
    <div className={`${styles.flowNode} ${styles.reviewNode}`}><Icon name="code" width={25} height={25} /><strong>Review</strong><span>Handle exceptions</span></div>
    <span className={`${styles.branchLabel} ${styles.validLabel}`}>valid</span><span className={`${styles.branchLabel} ${styles.reviewLabel}`}>needs attention</span>
    <div className={`${styles.floatLayer} ${styles.workflowBadgePosition}`}><div className={`${styles.sticker} ${styles.workflowBadge}`}><span className={styles.smallDot} /><span>Rules you can follow</span></div></div>
    <div className={styles.canvasAnnotation}>CLEAR RULES. VISIBLE EXCEPTIONS.</div>
  </>;
}

function Scene({ mode }: { mode: ModeId }) {
  if (mode === 'stack') return <StackScene />;
  if (mode === 'data') return <DataScene />;
  if (mode === 'flow') return <FlowScene />;
  return <InterfaceScene />;
}

export default function ServicesHero() {
  const [active, setActive] = useState(0);
  const id = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const canvas = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const finePointer = useRef(false);
  const target = useRef({ x: 0, y: 0 });
  const { enabled } = useSiteMotion();
  const mode = modes[active];

  const reset = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    target.current = { x: 0, y: 0 };
    const element = canvas.current;
    if (!element) return;
    ['--look-x', '--look-y'].forEach(name => element.style.setProperty(name, '0px'));
    ['--tilt-x', '--tilt-y'].forEach(name => element.style.setProperty(name, '0deg'));
  }, []);

  useEffect(() => {
    const query = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => { finePointer.current = enabled && query.matches; if (!finePointer.current) reset(); };
    sync();
    query.addEventListener('change', sync);
    return () => { query.removeEventListener('change', sync); finePointer.current = false; reset(); };
  }, [enabled, reset]);

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!enabled || !finePointer.current || event.pointerType !== 'mouse' || !canvas.current) return;
    const bounds = canvas.current.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    target.current = { x: Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1)), y: Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1)) };
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      const element = canvas.current;
      if (element) {
        const { x, y } = target.current;
        element.style.setProperty('--look-x', `${(x * 10).toFixed(2)}px`);
        element.style.setProperty('--look-y', `${(y * 8).toFixed(2)}px`);
        element.style.setProperty('--tilt-x', `${(-y * 3).toFixed(2)}deg`);
        element.style.setProperty('--tilt-y', `${(x * 4).toFixed(2)}deg`);
      }
      frame.current = 0;
    });
  };

  const navigate = (event: KeyboardEvent<HTMLButtonElement>, current: number) => {
    let next: number;
    if (event.key === 'ArrowRight') next = (current + 1) % modes.length;
    else if (event.key === 'ArrowLeft') next = (current - 1 + modes.length) % modes.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = modes.length - 1;
    else return;
    event.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return <section className={styles.hero} aria-labelledby={`${id}-title`}>
    <div className={`container ${styles.layout}`}>
      <div className={styles.introduction}>
        <p className={styles.eyebrow}><span />HITCHHUB TECH / SERVICES</p>
        <h1 id={`${id}-title`} className={styles.title}>Every layer.<br />One working<br /><span>product.</span></h1>
        <p className={styles.introText}>Thoughtful design, capable engineering and useful data. We connect the layers that turn an idea into a product people can use.</p>
        <div className={styles.actions}><Link href="/contact" className="button button-primary">Discuss a project <span aria-hidden="true">↗</span></Link><Link href="/process" className={styles.processLink}>How we work <span aria-hidden="true">→</span></Link></div>
        <div className={styles.exploreNote}><span className={styles.noteArrow} aria-hidden="true">↗</span><p>Explore the layers.<br /><strong>Choose a service in the workbench.</strong></p></div>
      </div>
      <div className={styles.workbench} data-mode={mode.id}>
        <header className={styles.benchHeader}><div><span className={styles.benchDot} /><strong>Engineering workbench</strong></div><span className={styles.figureIndex}>{mode.number} / 04</span></header>
        <div className={styles.explorer}>
          <div className={styles.sceneLabel}><span>{mode.short} layer</span><span className={styles.sceneHint}>Move to explore <Icon name="globe" width={13} height={13} /></span></div>
          <div className={styles.tabRail} role="tablist" aria-label="Explore HitchHub Tech services">{modes.map((item, index) => <button key={item.id} ref={element => { tabRefs.current[index] = element; }} type="button" role="tab" id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`} aria-selected={active === index} tabIndex={active === index ? 0 : -1} className={styles.tab} onClick={() => setActive(index)} onKeyDown={event => navigate(event, index)}><Icon name={item.icon} width={20} height={20} /><span>{item.label}</span><i aria-hidden="true">{item.number}</i></button>)}</div>
          <div ref={canvas} className={styles.canvas} onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset}>
            {modes.map((item, index) => <div key={item.id} id={`${id}-panel-${index}`} role="tabpanel" aria-labelledby={`${id}-tab-${index}`} hidden={active !== index} className={styles.panel} tabIndex={0}><div className={styles.scene} aria-hidden="true"><Scene mode={item.id} /></div><span className={styles.srOnly}>{item.title} {item.description}</span></div>)}
          </div>

        </div>
        <div className={styles.modeDetails} aria-live="polite" aria-atomic="true"><div className={styles.modeHeading}><span>{mode.number}</span><h2>{mode.title}</h2></div><p>{mode.description}</p><span className={styles.modeScope}>{mode.scope}</span></div>
      </div>
    </div>
    <div className={styles.heroExtension}><ServicesCorolla embedded /></div>
  </section>;
}
