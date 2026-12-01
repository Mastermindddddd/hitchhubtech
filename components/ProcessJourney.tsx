'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useSiteMotion } from '@/components/SiteMotion';
import styles from '@/app/process/journey.module.css';

const stages = [
  { id: 'project-brief', label: 'Brief', detail: 'Find the real problem', color: 'var(--pink)' },
  { id: 'project-scope', label: 'Scope', detail: 'Make the decisions', color: 'var(--sky)' },
  { id: 'project-build', label: 'Build', detail: 'Make it tangible', color: 'var(--mint)' },
  { id: 'project-handover', label: 'Handover', detail: 'Leave it usable', color: 'var(--lemon)' },
] as const;

const sketchRoute = 'M48 53H292C370 53 385 132 305 132H126C38 132 37 225 128 225H376';
const clamp = (value: number, minimum = 0, maximum = 1) => Math.min(maximum, Math.max(minimum, value));

function RouteSketch() {
  const { enabled } = useSiteMotion();
  const figure = useRef<HTMLElement | null>(null);
  const track = useRef<HTMLDivElement | null>(null);
  const path = useRef<SVGPathElement | null>(null);
  const travellers = useRef<Array<HTMLSpanElement | null>>([]);
  const elapsed = useRef(6000);

  useEffect(() => {
    const illustration = figure.current;
    const viewport = track.current;
    const route = path.current;
    const labels = travellers.current;
    if (!illustration || !viewport || !route) return;
    const motionAllowed = enabled && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!motionAllowed) {
      delete illustration.dataset.routeAnimated;
      labels.forEach((label) => {
        label?.removeAttribute('style');
        label?.firstElementChild?.removeAttribute('style');
      });
      return;
    }

    let frame = 0;
    let lastTime = 0;
    let visible = true;
    let hovered = false;
    let focused = false;
    let mounted = true;
    const length = route.getTotalLength();
    const dimensions = { width: 0, height: 0, scale: 1, x: 0, y: 0, labels: [] as Array<{ width: number; height: number }> };

    // The same viewBox mapping as the SVG's xMidYMid/meet preserves its exact path at every size.
    const paint = () => {
      labels.forEach((label, index) => {
        const note = label?.firstElementChild as HTMLElement | null;
        if (!label || !note || !dimensions.labels[index]) return;
        const progress = (elapsed.current / 30000 + (2 - index) / 3) % 1;
        const point = route.getPointAtLength(progress * length);
        const x = dimensions.x + point.x * dimensions.scale;
        const y = dimensions.y + point.y * dimensions.scale;
        const size = dimensions.labels[index];
        const labelX = clamp(x - size.width / 2, 8, Math.max(8, dimensions.width - size.width - 8));
        const labelY = clamp(y - size.height - 12, 6, Math.max(6, dimensions.height - size.height - 8));
        const stem = Math.max(0, y - labelY - size.height);
        label.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;
        label.style.opacity = String(clamp(Math.min(progress / 0.025, (1 - progress) / 0.025)));
        label.style.setProperty('--traveller-stem', `${stem.toFixed(2)}px`);
        note.style.transform = `translate3d(${(labelX - x).toFixed(2)}px,${(labelY - y).toFixed(2)}px,0)`;
      });
    };
    const measure = () => {
      dimensions.width = viewport.clientWidth;
      dimensions.height = viewport.clientHeight;
      dimensions.scale = Math.min(dimensions.width / 430, dimensions.height / 290);
      dimensions.x = (dimensions.width - 430 * dimensions.scale) / 2;
      dimensions.y = (dimensions.height - 290 * dimensions.scale) / 2;
      dimensions.labels = labels.map((label) => {
        const note = label?.firstElementChild as HTMLElement | null;
        return { width: note?.offsetWidth ?? 140, height: note?.offsetHeight ?? 34 };
      });
      paint();
    };
    const tick = (time: number) => {
      frame = 0;
      if (hovered || focused || !visible || document.hidden) return;
      if (lastTime) elapsed.current += Math.min(time - lastTime, 64);
      lastTime = time;
      paint();
      frame = window.requestAnimationFrame(tick);
    };
    const stop = () => { window.cancelAnimationFrame(frame); frame = 0; lastTime = 0; };
    const resume = () => {
      if (!hovered && !focused && visible && !document.hidden && !frame) {
        lastTime = 0;
        frame = window.requestAnimationFrame(tick);
      }
    };
    const visibility = () => { if (document.hidden) stop(); else resume(); };
    const pointerEnter = (event: PointerEvent) => { if (event.pointerType === 'mouse') { hovered = true; stop(); } };
    const pointerLeave = () => { hovered = false; resume(); };
    const focusIn = () => { focused = true; stop(); };
    const focusOut = (event: FocusEvent) => { focused = event.relatedTarget instanceof Node && illustration.contains(event.relatedTarget); resume(); };

    illustration.dataset.routeAnimated = 'true';
    measure();
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    resize?.observe(viewport);
    labels.forEach((label) => { if (label?.firstElementChild) resize?.observe(label.firstElementChild); });
    const intersection = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) resume(); else stop();
    }, { rootMargin: '80px' });
    intersection?.observe(illustration);
    window.addEventListener('resize', measure);
    document.addEventListener('visibilitychange', visibility);
    illustration.addEventListener('pointerenter', pointerEnter);
    illustration.addEventListener('pointerleave', pointerLeave);
    illustration.addEventListener('focusin', focusIn);
    illustration.addEventListener('focusout', focusOut);
    document.fonts?.ready.then(() => { if (mounted) measure(); });
    resume();
    return () => {
      mounted = false;
      stop();
      resize?.disconnect();
      intersection?.disconnect();
      window.removeEventListener('resize', measure);
      document.removeEventListener('visibilitychange', visibility);
      illustration.removeEventListener('pointerenter', pointerEnter);
      illustration.removeEventListener('pointerleave', pointerLeave);
      illustration.removeEventListener('focusin', focusIn);
      illustration.removeEventListener('focusout', focusOut);
    };
  }, [enabled]);

  return (
    <figure ref={figure} className={styles.sketch} tabIndex={0} aria-label="The project route. Movement pauses while hovered or focused.">
      <span className={styles.sketchTag}>Every stage leaves something useful.</span>
      <div ref={track} className={styles.sketchTrack}>
        <svg className={styles.sketchLine} viewBox="0 0 430 290" fill="none" aria-hidden="true">
          <path ref={path} d={sketchRoute} stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
          <path d={sketchRoute} stroke="var(--cream)" strokeWidth="1.5" strokeDasharray="5 8" />
          <circle cx="48" cy="53" r="16" fill="var(--pink)" stroke="currentColor" strokeWidth="3" />
          <circle cx="305" cy="132" r="16" fill="var(--sky)" stroke="currentColor" strokeWidth="3" />
          <circle cx="126" cy="225" r="16" fill="var(--mint)" stroke="currentColor" strokeWidth="3" />
          <circle cx="376" cy="225" r="16" fill="var(--lemon)" stroke="currentColor" strokeWidth="3" />
        </svg>
        <span ref={(element) => { travellers.current[0] = element; }} className={`${styles.sketchTraveller} ${styles.noteBrief}`}><span className={styles.sketchNote}>A sharper brief</span></span>
        <span ref={(element) => { travellers.current[1] = element; }} className={`${styles.sketchTraveller} ${styles.noteScope}`}><span className={styles.sketchNote}>A written scope</span></span>
        <span ref={(element) => { travellers.current[2] = element; }} className={`${styles.sketchTraveller} ${styles.noteBuild}`}><span className={styles.sketchNote}>A working preview</span></span>
      </div>
      <figcaption className={styles.sketchCaption}>A handover you can use.</figcaption>
    </figure>
  );
}

function BriefExample() {
  return (
    <div className={`${styles.scene} ${styles.briefExample}`}>
      <div className={styles.sceneTopline}><span>Example deliverable</span><span>The starting brief</span></div>
      <blockquote>“Our team retypes the same updates in three places.”</blockquote>
      <dl className={styles.briefNotes}>
        <div><dt>The goal</dt><dd>Capture an update once, then let the right people review it.</dd></div>
        <div><dt>The people</dt><dd>Staff, reviewers and the person maintaining the system.</dd></div>
        <div><dt>The constraints</dt><dd>Existing spreadsheets, access rules and the information that must stay private.</dd></div>
      </dl>
      <details className={styles.questionFold}>
        <summary>Open the questions we would ask</summary>
        <ul>
          <li>Where does the same information get entered twice?</li>
          <li>Who needs to see or change it?</li>
          <li>What would a useful first version let you do?</li>
        </ul>
      </details>
    </div>
  );
}

function ScopeExample() {
  return (
    <div className={`${styles.scene} ${styles.scopeExample}`}>
      <div className={styles.sceneTopline}><span>Example deliverable</span><span>A written boundary</span></div>
      <h3>A first release,<br />with a clear edge.</h3>
      <p className={styles.exampleNote}>Illustrative scope. Try moving a feature into the first release.</p>
      <label className={styles.scopeChoice}>
        <input className={styles.notificationControl} type="checkbox" />
        <span>Include email notifications</span>
      </label>
      <div className={styles.scopeColumns}>
        <div>
          <h4>In this release</h4>
          <ul>
            <li>Request form</li>
            <li>Review queue</li>
            <li>Agreed access roles</li>
            <li className={styles.notificationIn}>Email notifications</li>
          </ul>
        </div>
        <div>
          <h4>For a later decision</h4>
          <ul>
            <li className={styles.notificationLater}>Email notifications</li>
            <li>Historical data import</li>
            <li>Further integrations</li>
          </ul>
        </div>
      </div>
      <p className={styles.scopeFootnote}>A scope change also needs an agreed fee, timing and review point.</p>
    </div>
  );
}

function BuildExample() {
  return (
    <div className={`${styles.scene} ${styles.previewExample}`}>
      <div className={styles.sceneTopline}><span>Example deliverable</span><span>A working preview</span></div>
      <fieldset className={styles.previewControls}>
        <legend>Explore the same screen in different states</legend>
        <div className={styles.stateChoices}>
          <div>
            <input type="radio" name="process-preview" id="process-preview-filled" defaultChecked />
            <label htmlFor="process-preview-filled">With data</label>
          </div>
          <div>
            <input className={styles.emptyControl} type="radio" name="process-preview" id="process-preview-empty" />
            <label htmlFor="process-preview-empty">Empty</label>
          </div>
          <div>
            <input className={styles.errorControl} type="radio" name="process-preview" id="process-preview-error" />
            <label htmlFor="process-preview-error">Error</label>
          </div>
        </div>
      </fieldset>
      <div className={styles.browserFrame}>
        <div className={styles.browserBar}><span aria-hidden="true"><i /><i /><i /></span><span>Illustrative preview</span></div>
        <div className={`${styles.screen} ${styles.filledState}`}>
          <div className={styles.screenHeading}><h3>Team requests</h3><span className={styles.screenLabel}>Review queue</span></div>
          <ul className={styles.requestList}>
            <li><span>Equipment request<small>Operations team</small></span><span className={styles.requestState}>For review</span></li>
            <li><span>Monthly report<small>Reporting team</small></span><span className={styles.requestDraft}>Draft</span></li>
          </ul>
          <p className={styles.screenHelper}>The next action is clear, and each request keeps its context.</p>
        </div>
        <div className={`${styles.screen} ${styles.emptyState}`}>
          <span className={styles.emptySymbol} aria-hidden="true">+</span>
          <h3>No requests yet.</h3>
          <p>A first request starts the queue. The empty state explains what belongs here and what to do next.</p>
          <span className={styles.screenLabel}>A clear starting point</span>
        </div>
        <div className={`${styles.screen} ${styles.errorState}`}>
          <span className={styles.errorHeading}>That request could not be sent.</span>
          <h3>Your entries are kept.</h3>
          <div className={styles.fieldExample}><span>Contact email</span><span>team@example</span><small>Enter a complete email address.</small></div>
          <p>Explain the problem beside the field. Keep the information so someone can correct it and retry.</p>
        </div>
      </div>
      <p className={styles.previewFootnote}>Review the flow, the interface and the places where things can go wrong.</p>
    </div>
  );
}

function HandoverExample() {
  return (
    <div className={`${styles.scene} ${styles.handoverExample}`}>
      <div className={styles.folderTab}>The handover file</div>
      <div className={styles.sceneTopline}><span>Example deliverable</span><span>Ready for the next person</span></div>
      <h3>Leave more<br />than a link.</h3>
      <p className={styles.exampleNote}>Explore the checklist. On a real project, we review these together.</p>
      <fieldset className={styles.handoverList}>
        <legend className={styles.srOnly}>Example handover checklist</legend>
        <label><input type="checkbox" /><span>The agreed workflow has been walked through.</span></label>
        <label><input type="checkbox" /><span>Access and ownership have been agreed.</span></label>
        <label><input type="checkbox" /><span>Setup notes and known limits are documented.</span></label>
        <label><input type="checkbox" /><span>The next steps are clear.</span></label>
      </fieldset>
      <div className={styles.handoverNote}>
        <p className={styles.incompleteNote}>A useful handover makes the work understandable to the people using and maintaining it.</p>
        <p className={styles.completeNote}>Checklist explored. Those are the conversations we bring together before handover.</p>
      </div>
    </div>
  );
}

export default function ProcessJourney() {
  const { enabled } = useSiteMotion();
  const [active, setActive] = useState(0);
  const activeIndex = useRef(0);
  const journey = useRef<HTMLDivElement | null>(null);
  const sections = useRef<Array<HTMLElement | null>>([]);
  const rail = useRef<HTMLElement | null>(null);
  const nodeList = useRef<HTMLOListElement | null>(null);
  const nodes = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    const element = journey.current;
    if (!element) return;
    let frame = 0;
    let dirty = true;
    let mounted = true;
    let viewportHeight = window.innerHeight;
    let bounds: Array<{ top: number; height: number; start: number; end: number }> = [];
    const compact = window.matchMedia('(max-width: 920px)');
    const motionAllowed = enabled && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const measure = () => {
      const scroll = window.scrollY;
      const scrollPadding = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      viewportHeight = window.innerHeight;
      bounds = sections.current.flatMap((section) => {
        if (!section) return [];
        const rectangle = section.getBoundingClientRect();
        const margin = Number.parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
        return [{ top: rectangle.top + scroll, height: rectangle.height, start: rectangle.top + scroll - scrollPadding - margin, end: 0 }];
      });
      bounds.forEach((bound, index) => { bound.end = bounds[index + 1]?.start ?? bound.start + bound.height; });
      const list = nodeList.current;
      const first = nodes.current[0];
      const last = nodes.current[stages.length - 1];
      if (list && first && last) {
        const listRect = list.getBoundingClientRect();
        const firstRect = first.getBoundingClientRect();
        const lastRect = last.getBoundingClientRect();
        list.style.setProperty('--trace-x', `${firstRect.left - listRect.left + firstRect.width / 2}px`);
        list.style.setProperty('--trace-y', `${firstRect.top - listRect.top + firstRect.height / 2}px`);
        list.style.setProperty('--trace-width', `${lastRect.left + lastRect.width / 2 - firstRect.left - firstRect.width / 2}px`);
        list.style.setProperty('--trace-height', `${lastRect.top + lastRect.height / 2 - firstRect.top - firstRect.height / 2}px`);
      }
      dirty = false;
    };
    const update = () => {
      frame = 0;
      if (dirty) measure();
      if (!bounds.length) return;
      const scroll = window.scrollY;
      let current = 0;
      bounds.forEach((bound, index) => { if (scroll + 1 >= bound.start) current = index; });
      const chapterProgress = bounds.map((bound) => clamp((scroll - bound.start) / Math.max(1, bound.end - bound.start)));
      const routeProgress = current === stages.length - 1 ? 1 : (current + chapterProgress[current]) / (stages.length - 1);
      element.style.setProperty('--route-progress', String(motionAllowed ? routeProgress : current / (stages.length - 1)));
      bounds.forEach((bound, index) => {
        const read = motionAllowed ? chapterProgress[index] : index < current ? 1 : 0;
        const reveal = motionAllowed ? clamp((scroll + viewportHeight - bound.top) / Math.max(1, viewportHeight * 0.72)) : 1;
        sections.current[index]?.style.setProperty('--stage-progress', read.toFixed(4));
        sections.current[index]?.style.setProperty('--stage-reveal', reveal.toFixed(4));
        nodes.current[index]?.style.setProperty('--node-progress', read.toFixed(4));
      });
      if (current !== activeIndex.current) {
        activeIndex.current = current;
        setActive(current);
      }
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    const refresh = () => { dirty = true; schedule(); };
    element.dataset.routeReady = 'true';
    element.dataset.routeMotion = motionAllowed ? 'continuous' : 'reduced';
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(refresh);
    sections.current.forEach((section) => { if (section) resize?.observe(section); });
    if (rail.current) resize?.observe(rail.current);
    resize?.observe(element);
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', refresh);
    window.addEventListener('hashchange', refresh);
    compact.addEventListener('change', refresh);
    document.fonts?.ready.then(() => { if (mounted) refresh(); });
    return () => {
      mounted = false;
      resize?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', refresh);
      window.removeEventListener('hashchange', refresh);
      compact.removeEventListener('change', refresh);
      window.cancelAnimationFrame(frame);
    };
  }, [enabled]);

  return (
    <div ref={journey} className={styles.journey}>
      <header className={`container ${styles.hero}`}>
        <div>
          <p className="eyebrow">The HitchHub Tech process</p>
          <h1>A clear route.<br /><span className={styles.titleMark}>A useful result.</span></h1>
          <p className={styles.heroDescription}>Good work leaves a trail of clear decisions. Follow a project from the first question to a handover you can use.</p>
          <a className="button button-primary" href="#project-brief">Explore the route</a>
        </div>
        <RouteSketch />
      </header>

      <div className={`container ${styles.routeLayout}`}>
        <nav ref={rail} className={styles.rail} aria-label="Project stages">
          <p className={styles.railTitle}>Follow the route</p>
          <ol ref={nodeList} className={styles.routeNodes}>
            <li className={styles.trace} aria-hidden="true"><span className={styles.traceFill} /><i className={styles.traceCursor} /></li>
            {stages.map((stage, index) => (
              <li key={stage.id} className={styles.routeNode} style={{ '--stage-color': stage.color } as CSSProperties}>
                <a href={`#${stage.id}`} aria-current={active === index ? 'step' : undefined}>
                  <span ref={(element) => { nodes.current[index] = element; }} className={styles.nodeNumber}>
                    <svg className={styles.nodeRing} viewBox="0 0 64 64" fill="none" aria-hidden="true"><circle cx="32" cy="32" r="29" pathLength="1" /></svg>
                    {index + 1}
                  </span>
                  <span className={styles.nodeText}><strong>{stage.label}</strong><small>{stage.detail}</small></span>
                </a>
              </li>
            ))}
          </ol>
          <p className={styles.railNote}>Pick a stage.<br />See what takes shape.</p>
        </nav>

        <div className={styles.stops}>
          <section ref={(element) => { sections.current[0] = element; }} className={`${styles.stop} ${styles.briefStop}`} id="project-brief" aria-labelledby="brief-heading" tabIndex={-1}>
            <div className={styles.stageCopy}>
              <span className={styles.stageKicker}><span>1</span> Understand the work</span>
              <h2 id="brief-heading">Start with{' '}<br />what matters.</h2>
              <p>Before choosing a platform or drawing a screen, we look at the work: who does it, what information moves and where it gets stuck.</p>
              <p className={styles.stageOutcome}><strong>What takes shape</strong>A shared brief with the goal, the people and the constraints.</p>
            </div>
            <BriefExample />
          </section>

          <section ref={(element) => { sections.current[1] = element; }} className={`${styles.stop} ${styles.scopeStop}`} id="project-scope" aria-labelledby="scope-heading" tabIndex={-1}>
            <div className={styles.stageCopy}>
              <span className={styles.stageKicker}><span>2</span> Agree on the scope</span>
              <h2 id="scope-heading">Decide the edges.{' '}<br />Then build.</h2>
              <p>We agree what is included, what can wait, the platform and the review points. The fee and delivery approach belong in that conversation too.</p>
              <p className={styles.stageOutcome}><strong>What takes shape</strong>A written scope you can refer back to when a new idea appears.</p>
            </div>
            <ScopeExample />
          </section>

          <section ref={(element) => { sections.current[2] = element; }} className={`${styles.stop} ${styles.buildStop}`} id="project-build" aria-labelledby="build-heading" tabIndex={-1}>
            <div className={styles.stageCopy}>
              <span className={styles.stageKicker}><span>3</span> Build and review</span>
              <h2 id="build-heading">Put the work{' '}<br />in your hands.</h2>
              <p>Working previews make a project easier to discuss. We review the interface and the underlying logic together, including the empty and error states that matter.</p>
              <p className={styles.stageOutcome}><strong>What takes shape</strong>A version you can inspect, try and respond to before the agreed release.</p>
            </div>
            <BuildExample />
          </section>

          <section ref={(element) => { sections.current[3] = element; }} className={`${styles.stop} ${styles.handoverStop}`} id="project-handover" aria-labelledby="handover-heading" tabIndex={-1}>
            <div className={styles.stageCopy}>
              <span className={styles.stageKicker}><span>4</span> Check and hand over</span>
              <h2 id="handover-heading">Make the next{' '}<br />step clear.</h2>
              <p>We check the agreed workflow, review the result and document how to use it. The delivered scope, known limits and any further work stay explicit.</p>
              <p className={styles.stageOutcome}><strong>What takes shape</strong>The reviewed deliverable, useful notes and a clear handover.</p>
            </div>
            <HandoverExample />
          </section>
        </div>
      </div>

      <section className={`container ${styles.contactSection}`} aria-labelledby="process-contact-heading">
        <div className={styles.contactShape} aria-hidden="true"><span /><span /><span /></div>
        <div className={styles.contactCopy}>
          <p className="eyebrow">Have a starting point?</p>
          <h2 id="process-contact-heading">Let’s map<br />the first step.</h2>
          <p>Tell us what your team is trying to do, what exists today and where the work gets stuck.</p>
          <div className={styles.contactLinks}><Link className="button button-secondary" href="/contact">Start with a brief</Link><Link className="inline-link" href="/services">Explore what we build</Link></div>
        </div>
      </section>
      <p className={`container ${styles.templateNote}`}>Ready-made <Link href="/templates">templates</Link> have their own defined scope and guides. Custom changes can be discussed as separate work.</p>
    </div>
  );
}
