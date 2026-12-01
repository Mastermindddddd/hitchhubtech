'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useAboutMotion } from './useAboutMotion';
import styles from './AboutHero.module.css';

type Vec3 = [number, number, number];
type Point = [number, number];
type Tile = { center: Vec3; corners: Vec3[]; color: Vec3 };
type Facet = { points: Point[]; center: Point; depth: number; fill: string; edge: string };

const palette = ['#B9A6FF', '#7CF2C1', '#FFE14D', '#FF6FB5', '#7CC8FF', '#FF8A3D'];
const initialView = { yaw: 0.35, pitch: -0.24 };
const introSeconds = 4.5;

function normalize([x, y, z]: Vec3): Vec3 {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

// A Fibonacci distribution gives this original plate construction an even spread.
function makeTiles(): Tile[] {
  return Array.from({ length: 168 }, (_, index) => {
    const y = 1 - 2 * (index + 0.5) / 168;
    const ring = Math.sqrt(1 - y * y);
    const longitude = index * Math.PI * (3 - Math.sqrt(5));
    const center: Vec3 = [Math.cos(longitude) * ring, y, Math.sin(longitude) * ring];
    const axis: Vec3 = Math.abs(y) > 0.88 ? [1, 0, 0] : [0, 1, 0];
    const tangent = normalize(cross(axis, center));
    const bitangent = cross(center, tangent);
    const corners = Array.from({ length: 6 }, (_, corner) => {
      const angle = corner * Math.PI / 3 + Math.PI / 6;
      const u = Math.cos(angle) * 0.157;
      const v = Math.sin(angle) * 0.157;
      return normalize([
        center[0] + tangent[0] * u + bitangent[0] * v,
        center[1] + tangent[1] * u + bitangent[1] * v,
        center[2] + tangent[2] * u + bitangent[2] * v,
      ]);
    });
    const color = palette[(index * 13 + Math.floor(index / 11)) % palette.length];
    return { center, corners, color: [1, 3, 5].map(start => parseInt(color.slice(start, start + 2), 16)) as Vec3 };
  });
}

const tiles = makeTiles();

function rotate([x, y, z]: Vec3, yaw: number, pitch: number): Vec3 {
  const side = x * Math.cos(yaw) + z * Math.sin(yaw);
  const back = z * Math.cos(yaw) - x * Math.sin(yaw);
  const vertical = y * Math.cos(pitch) - back * Math.sin(pitch);
  const depth = y * Math.sin(pitch) + back * Math.cos(pitch);
  return [side * Math.cos(-0.18) - vertical * Math.sin(-0.18), side * Math.sin(-0.18) + vertical * Math.cos(-0.18), depth];
}

function facetScene(width: number, height: number, yaw: number, pitch: number): Facet[] {
  const radius = Math.min(width, height) * 0.34;
  const project = ([x, y, z]: Vec3): Point => {
    const perspective = 3.8 / (3.8 - z);
    return [width / 2 + x * radius * perspective, height * 0.47 + y * radius * perspective];
  };
  return tiles.flatMap(tile => {
    const normal = rotate(tile.center, yaw, pitch);
    if (normal[2] < -0.06) return [];
    const light = Math.max(0, normal[0] * -0.32 + normal[1] * -0.46 + normal[2] * 0.83);
    const brightness = 0.48 + light * 0.54;
    const tint = (factor: number) => `rgb(${tile.color.map(channel => Math.round(Math.min(255, channel * factor))).join(',')})`;
    return [{
      points: tile.corners.map(corner => project(rotate(corner, yaw, pitch))),
      center: project(normal),
      depth: normal[2],
      fill: tint(brightness),
      edge: tint(brightness * 0.5),
    }];
  }).sort((a, b) => a.depth - b.depth);
}

const fallbackFacets = facetScene(420, 420, initialView.yaw, initialView.pitch);

function fillPolygon(context: CanvasRenderingContext2D, points: Point[], fill: string) {
  context.beginPath();
  points.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
  context.closePath();
  context.fillStyle = fill;
  context.fill();
}

export default function AboutGlobeFallback() {
  const { sceneRef, active } = useAboutMotion<HTMLDivElement>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const view = useRef({ ...initialView });
  const elapsed = useRef(0);
  const drag = useRef<{ x: number; y: number; pointer: number } | null>(null);
  const paint = useRef(() => {});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const root = sceneRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!root || !canvas || !context) return;

    let width = 0;
    let height = 0;
    let ratio = 1;
    let frame = 0;
    let previous = 0;

    const draw = () => {
      if (!width || !height) return;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      const radius = Math.min(width, height) * 0.34;
      const x = width / 2;
      const y = height * 0.47;

      context.save();
      context.strokeStyle = 'rgba(202,211,246,.22)';
      context.lineWidth = 1;
      context.beginPath();
      context.ellipse(x, y, radius * 1.3, radius * 0.43, -0.28, 0, Math.PI * 2);
      context.stroke();
      const shadow = context.createRadialGradient(x, y + radius * 1.12, 0, x, y + radius * 1.12, radius * 0.9);
      shadow.addColorStop(0, 'rgba(0,0,0,.8)');
      shadow.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = shadow;
      context.beginPath();
      context.ellipse(x, y + radius * 1.13, radius * 0.9, radius * 0.2, 0, 0, Math.PI * 2);
      context.fill();

      const body = context.createRadialGradient(x - radius * 0.3, y - radius * 0.35, 0, x, y, radius * 1.1);
      body.addColorStop(0, '#303547');
      body.addColorStop(1, '#0b0d13');
      context.fillStyle = body;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();

      for (const facet of facetScene(width, height, view.current.yaw, view.current.pitch)) {
        fillPolygon(context, facet.points, facet.edge);
        const inset = facet.points.map(([px, py]): Point => [facet.center[0] + (px - facet.center[0]) * 0.9, facet.center[1] + (py - facet.center[1]) * 0.9]);
        fillPolygon(context, inset, facet.fill);
        context.beginPath();
        context.moveTo(...inset[0]);
        context.lineTo(...inset[1]);
        context.lineTo(...inset[2]);
        context.strokeStyle = `rgba(255,255,255,${0.06 + Math.max(0, facet.depth) * 0.18})`;
        context.lineWidth = 0.8;
        context.stroke();
      }
      context.restore();
    };

    const tick = (now: number) => {
      frame = 0;
      if (!active || elapsed.current >= introSeconds || drag.current) return;
      const delta = previous ? Math.min((now - previous) / 1000, 0.04) : 0;
      previous = now;
      elapsed.current += delta;
      view.current.yaw += delta * 0.23;
      draw();
      if (elapsed.current < introSeconds) frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!active || frame || elapsed.current >= introSeconds || drag.current) return;
      previous = 0;
      frame = requestAnimationFrame(tick);
    };

    const resize = () => {
      width = root.clientWidth;
      height = root.clientHeight;
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      draw();
      setReady(true);
      start();
    };

    paint.current = draw;
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    resize();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      paint.current = () => {};
    };
  }, [active, sceneRef]);

  const turn = (yaw: number, pitch = 0) => {
    elapsed.current = introSeconds;
    view.current.yaw += yaw;
    view.current.pitch = Math.max(-1.05, Math.min(1.05, view.current.pitch + pitch));
    paint.current();
  };

  const reset = () => {
    view.current = { ...initialView };
    elapsed.current = introSeconds;
    paint.current();
  };

  const pointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    elapsed.current = introSeconds;
    drag.current = { x: event.clientX, y: event.clientY, pointer: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const pointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const last = drag.current;
    if (!last || last.pointer !== event.pointerId) return;
    turn((event.clientX - last.x) * 0.009, (event.clientY - last.y) * -0.007);
    drag.current = { x: event.clientX, y: event.clientY, pointer: event.pointerId };
  };

  const pointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointer !== event.pointerId) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, [number, number]> = { ArrowLeft: [-0.18, 0], ArrowRight: [0.18, 0], ArrowUp: [0, -0.14], ArrowDown: [0, 0.14] };
    if (moves[event.key]) {
      event.preventDefault();
      turn(...moves[event.key]);
    } else if (event.key === 'Home') {
      event.preventDefault();
      reset();
    }
  };

  return (
    <div className={styles.globePanel}>
      <div className={styles.sceneHeading}><span>Colour. Shape. Perspective.</span><span className={styles.swatches} aria-hidden="true">{palette.slice(0, 4).map(color => <i key={color} style={{ background: color }} />)}</span></div>
      <div ref={sceneRef} className={styles.globeStage} role="group" aria-label="Interactive faceted colour globe" aria-describedby="globe-help" tabIndex={0} onKeyDown={keyDown} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onLostPointerCapture={() => { drag.current = null; }}>
        <svg className={styles.globeFallback} viewBox="0 0 420 420" aria-hidden="true" data-ready={ready}>
          <circle cx="210" cy="197" r="143" fill="#161a25" />
          {fallbackFacets.map((facet, index) => <polygon key={index} points={facet.points.map(point => point.join(',')).join(' ')} fill={facet.fill} stroke="#171b26" strokeWidth="2" />)}
        </svg>
        <canvas ref={canvasRef} className={styles.globeCanvas} aria-hidden="true" />
        <span className={styles.globeStamp} aria-hidden="true">A different angle.</span>
      </div>
      <div className={styles.sceneFooter}>
        <p id="globe-help">Drag to turn. Arrow keys work too.</p>
        <div className={styles.sceneControls}><button type="button" onClick={() => turn(Math.PI / 4)}>Rotate view</button><button type="button" onClick={reset}>Reset view</button></div>
      </div>
    </div>
  );
}
