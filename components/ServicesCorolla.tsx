'use client';

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useSiteMotion } from './SiteMotion';
import styles from '@/app/services/corolla.module.css';

type Point = { x: number; y: number; z: number };
type Face = { points: Point[]; normal: Point; depth: number; petal: number; front: boolean };
type Interaction = { x: number; y: number; hoverX: number; hoverY: number; targetX: number; targetY: number; hovered: boolean; focused: boolean; dragging: boolean; pointer: number; lastX: number; lastY: number };
const count = 28;
const capsule = Array.from({ length: 26 }, (_, index) => {
  const half = index < 13;
  const angle = (half ? -Math.PI / 2 : Math.PI / 2) + (index % 13) / 12 * Math.PI;
  return { u: (half ? .44 : -.44) + Math.cos(angle) * .122, v: Math.sin(angle) * .122 };
});
const petals = Array.from({ length: count }, (_, index) => index);
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function normal(a: Point, b: Point, c: Point): Point {
  const u = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
  const v = { x: c.x - a.x, y: c.y - a.y, z: c.z - a.z };
  const n = { x: u.y * v.z - u.z * v.y, y: u.z * v.x - u.x * v.z, z: u.x * v.y - u.y * v.x };
  const length = Math.hypot(n.x, n.y, n.z) || 1;
  return { x: n.x / length, y: n.y / length, z: n.z / length };
}

function geometry(time: number, tiltX: number, tiltY: number): Face[] {
  const faces: Face[] = [];
  const sx = Math.sin(tiltX), cx = Math.cos(tiltX), sy = Math.sin(tiltY), cy = Math.cos(tiltY);
  for (let petal = 0; petal < count; petal++) {
    const angle = petal / count * Math.PI * 2 + time * .055;
    const twist = Math.sin(angle - time * .085) * 1.43 + Math.cos(time * .22 + angle * 2) * .13;
    const ca = Math.cos(angle), sa = Math.sin(angle), ct = Math.cos(twist), st = Math.sin(twist);
    const transform = (u: number, v: number, z: number): Point => {
      const tangent = v * ct - z * st;
      const depth = v * st + z * ct;
      const x = (1.035 + u) * ca - tangent * sa;
      const y = (1.035 + u) * sa + tangent * ca;
      const ry = y * cx - depth * sx, rz = y * sx + depth * cx;
      return { x: x * cy + rz * sy, y: ry, z: -x * sy + rz * cy };
    };
    const front = capsule.map(p => transform(p.u, p.v, .046));
    const back = capsule.map(p => transform(p.u, p.v, -.046));
    const add = (points: Point[], isFront: boolean) => {
      const n = normal(points[0], points[1], points[2]);
      if (n.z <= .015) return;
      faces.push({ points, normal: n, depth: points.reduce((sum, p) => sum + p.z, 0) / points.length, petal, front: isFront });
    };
    add(front, true);
    add([...back].reverse(), true);
    for (let i = 0; i < capsule.length; i++) {
      const next = (i + 1) % capsule.length;
      add([front[i], back[i], back[next], front[next]], false);
    }
  }
  return faces.sort((a, b) => a.depth - b.depth);
}

function draw(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, input: Interaction) {
  ctx.clearRect(0, 0, width, height);
  const scale = Math.min(width * .28, height * .37);
  const cx = width * .5, cy = height * .515;
  const tiltX = -.21 + Math.sin(time * .23) * .13 + input.x + input.hoverY * .14;
  const tiltY = .12 + Math.cos(time * .19) * .13 + input.y + input.hoverX * .18;
  const project = (p: Point) => {
    const perspective = 4.8 / (4.8 - p.z);
    return { x: cx + p.x * scale * perspective, y: cy + p.y * scale * perspective };
  };
  const glow = ctx.createRadialGradient(cx, cy, scale * .25, cx, cy, scale * 1.6);
  glow.addColorStop(0, 'rgba(124,200,255,.025)'); glow.addColorStop(.6, 'rgba(185,166,255,.045)'); glow.addColorStop(1, 'rgba(185,166,255,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height);
  const faces = geometry(time, tiltX, tiltY);
  for (const face of faces) {
    const points = face.points.map(project);
    ctx.beginPath(); ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.closePath();
    const light = clamp(face.normal.x * -.3 + face.normal.y * -.4 + face.normal.z * .8, 0, 1);
    if (face.front) {
      const start = points[0], end = points[Math.floor(points.length / 2)];
      const gradient = ctx.createLinearGradient(start.x, start.y, end.x + 1, end.y + 1);
      const hue = 232 + Math.sin(face.petal * .7 + time * .15) * 24;
      gradient.addColorStop(0, `hsl(${hue} 74% ${39 + light * 25}%)`);
      gradient.addColorStop(.22, `hsl(${hue + 9} 82% ${52 + light * 22}%)`);
      gradient.addColorStop(.58, `hsl(${hue - 13} 85% ${48 + light * 22}%)`);
      gradient.addColorStop(.69, `hsl(${155 + Math.sin(face.petal + time) * 22} 55% ${57 + light * 14}%)`);
      gradient.addColorStop(.75, `hsl(${317 + Math.cos(face.petal + time * .3) * 23} 75% ${58 + light * 14}%)`);
      gradient.addColorStop(.82, `hsl(${hue + 13} 79% ${46 + light * 20}%)`);
      gradient.addColorStop(1, `hsl(${hue - 10} 82% ${39 + light * 18}%)`);
      ctx.fillStyle = gradient;
    } else {
      const hue = 9 + face.normal.x * 25 + Math.sin(face.petal * .5 + time * .2) * 22;
      ctx.fillStyle = `hsl(${hue} ${48 + light * 25}% ${27 + light * 42}%)`;
    }
    ctx.fill();
    ctx.lineWidth = face.front ? .65 : .3;
    ctx.strokeStyle = face.front ? `rgba(255,224,232,${.2 + light * .45})` : 'rgba(255,191,159,.16)';
    ctx.stroke();
  }
}

export default function ServicesCorolla({ embedded = false }: { embedded?: boolean }) {
  const id = useId();
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const render = useRef<() => void>(() => {});
  const phase = useRef(.9);
  const input = useRef<Interaction>({ x: 0, y: 0, hoverX: 0, hoverY: 0, targetX: 0, targetY: 0, hovered: false, focused: false, dragging: false, pointer: -1, lastX: 0, lastY: 0 });
  const [ready, setReady] = useState(false);
  const { enabled } = useSiteMotion();

  useEffect(() => {
    const element = canvas.current, host = stage.current;
    if (!element || !host) return;
    const ctx = element.getContext('2d', { alpha: true });
    if (!ctx) return;
    let frame = 0, visible = true, previous = 0, width = 0, height = 0;
    const paint = (timestamp: number) => {
      frame = 0;
      const dt = previous ? Math.min((timestamp - previous) / 1000, .05) : 0;
      previous = timestamp;
      const value = input.current;
      const auto = enabled && visible && !document.hidden && !value.hovered && !value.focused && !value.dragging;
      if (auto) phase.current += dt;
      value.hoverX += (value.targetX - value.hoverX) * .12;
      value.hoverY += (value.targetY - value.hoverY) * .12;
      if (!enabled) value.hoverX = value.hoverY = value.targetX = value.targetY = 0;
      draw(ctx, width, height, phase.current, value);
      if (visible && (auto || Math.abs(value.hoverX - value.targetX) + Math.abs(value.hoverY - value.targetY) > .002)) frame = requestAnimationFrame(paint);
    };
    const request = () => { if (!frame) { previous = 0; frame = requestAnimationFrame(paint); } };
    render.current = request;
    const resize = () => {
      const bounds = host.getBoundingClientRect();
      width = bounds.width; height = bounds.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      element.width = Math.round(width * dpr); element.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, width, height, phase.current, input.current);
      setReady(true);
      request();
    };
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(host);
    const visibilityObserver = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) request(); else { cancelAnimationFrame(frame); frame = 0; previous = 0; }
    }, { threshold: .06 });
    visibilityObserver.observe(host);
    const documentVisibility = () => {
      if (document.hidden) { cancelAnimationFrame(frame); frame = 0; previous = 0; }
      else if (visible) request();
    };
    document.addEventListener('visibilitychange', documentVisibility);
    resize();
    return () => { cancelAnimationFrame(frame); sizeObserver.disconnect(); visibilityObserver.disconnect(); document.removeEventListener('visibilitychange', documentVisibility); render.current = () => {}; };
  }, [enabled]);

  const reset = useCallback(() => {
    input.current.x = input.current.y = 0;
    input.current.targetX = input.current.targetY = 0;
    phase.current = .9;
    render.current();
  }, []);

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const value = input.current;
    if (value.dragging && value.pointer === event.pointerId) {
      value.y += (event.clientX - value.lastX) * .008;
      value.x = clamp(value.x + (event.clientY - value.lastY) * .008, -.85, .85);
      value.lastX = event.clientX; value.lastY = event.clientY;
      render.current();
    } else if (enabled && event.pointerType === 'mouse') {
      const bounds = event.currentTarget.getBoundingClientRect();
      value.targetX = clamp((event.clientX - bounds.left) / bounds.width * 2 - 1, -1, 1);
      value.targetY = clamp((event.clientY - bounds.top) / bounds.height * 2 - 1, -1, 1);
      render.current();
    }
  };
  const end = (event: PointerEvent<HTMLDivElement>) => {
    const value = input.current;
    if (value.pointer !== event.pointerId) return;
    value.dragging = false; value.pointer = -1;
    event.currentTarget.removeAttribute('data-dragging');
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    render.current();
  };
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'ArrowLeft') input.current.y -= .15;
    else if (event.key === 'ArrowRight') input.current.y += .15;
    else if (event.key === 'ArrowUp') input.current.x = clamp(input.current.x - .15, -.85, .85);
    else if (event.key === 'ArrowDown') input.current.x = clamp(input.current.x + .15, -.85, .85);
    else if (event.key === 'Home') reset();
    else return;
    event.preventDefault(); render.current();
  };

  return <section id="petal-ring" className={`${styles.section} ${embedded ? styles.embedded : ''}`} aria-label="HitchHub Tech interactive material study"><div className="container"><div ref={stage} className={styles.stage} data-ready={ready || undefined} tabIndex={0} role="group" aria-label="Interactive iridescent petal ring" aria-describedby={`${id}-instructions`} onKeyDown={keys} onFocus={() => { input.current.focused = true; render.current(); }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) { input.current.focused = false; render.current(); } }} onPointerEnter={() => { input.current.hovered = true; render.current(); }} onPointerLeave={() => { input.current.hovered = false; input.current.targetX = input.current.targetY = 0; render.current(); }} onPointerMove={move} onPointerDown={event => { if ((event.target as HTMLElement).closest('button')) return; const value = input.current; value.dragging = true; value.pointer = event.pointerId; value.lastX = event.clientX; value.lastY = event.clientY; event.currentTarget.setAttribute('data-dragging', 'true'); event.currentTarget.setPointerCapture(event.pointerId); render.current(); }} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={event => { if (input.current.pointer === event.pointerId) { input.current.dragging = false; input.current.pointer = -1; event.currentTarget.removeAttribute('data-dragging'); render.current(); } }}>
    <div className={styles.atmosphere} aria-hidden="true" />
    <svg className={styles.fallback} viewBox="0 0 640 520" aria-hidden="true"><defs><linearGradient id={`${id}-face`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#b9a6ff" /><stop offset=".57" stopColor="#7c9cff" /><stop offset=".7" stopColor="#7cf2c1" /><stop offset=".8" stopColor="#ff6fb5" /><stop offset="1" stopColor="#6b74c9" /></linearGradient></defs><g transform="translate(320 260) rotate(-12)">{petals.map(index => <g key={index} transform={`rotate(${index * 360 / count}) scale(${.25 + Math.abs(Math.sin(index / count * Math.PI * 2)) * .75} 1)`}><rect x="-20" y="-224" width="44" height="151" rx="22" fill="#dc8c75" /><rect x="-23" y="-228" width="44" height="151" rx="22" fill={`url(#${id}-face)`} stroke="#f9bcae" strokeWidth="1.3" /></g>)}</g></svg>
    <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
    <div className={styles.topline}><span className={styles.identity}><i />HITCHHUB TECH / {embedded ? 'SERVICES' : 'MOTION STUDY'}</span><button type="button" className={styles.reset} onClick={reset} aria-label="Reset petal ring orientation"><span aria-hidden="true">↺</span>Reset view</button></div>
    <div className={styles.bottomline}><div className={styles.caption}><strong>{embedded ? 'Every layer, connected.' : 'Iridescent petal ring'}</strong></div><div className={styles.instructions} id={`${id}-instructions`}><span className={styles.dragIcon} aria-hidden="true">↔</span><span>Drag to turn the ring.<br /><span>Arrow keys adjust · Home resets</span></span></div></div>
  </div></div></section>;
}
