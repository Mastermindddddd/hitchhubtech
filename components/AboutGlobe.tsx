'use client';

import { Component, useCallback, useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import ColorHexaSphere from './vendor/ColorHexaSphere';
import AboutGlobeFallback from './AboutGlobeFallback';
import { useAboutMotion } from './useAboutMotion';
import styles from './AboutHero.module.css';

const initialView = { startAngle: 18, tiltX: 20 };
const palette = ['#FF6FB5', '#FF8A3D', '#7CC8FF', '#7CF2C1', '#FFE14D', '#B9A6FF'];

class HexaBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? <AboutGlobeFallback /> : this.props.children;
  }
}

export default function AboutGlobe() {
  const { sceneRef, active, allowMotion } = useAboutMotion<HTMLDivElement>({ requireFocus: false });
  const [canvasSupported, setCanvasSupported] = useState<boolean | null>(null);
  const [view, setView] = useState(initialView);
  const [epoch, setEpoch] = useState(0);
  const [ready, setReady] = useState(false);
  const markReady = useCallback(() => setReady(true), []);
  const markUnavailable = useCallback(() => setCanvasSupported(false), []);

  useEffect(() => {
    try {
      setCanvasSupported(Boolean(document.createElement('canvas').getContext('2d')));
    } catch {
      setCanvasSupported(false);
    }
  }, []);

  const advanced = useMemo(() => ({
    ...view,
    spinDps: 36,
    centerY: 48,
    minTile: 26,
    maxTile: 90,
    weightMagenta: 18,
    weightRed: 12,
    weightCyan: 16,
    weightMint: 18,
    weightLime: 14,
    weightOrange: 8,
    weightGold: 14,
  }), [view]);

  const turn = (yaw: number, pitch = 0) => {
    setView(previous => ({ startAngle: previous.startAngle + yaw, tiltX: Math.max(-65, Math.min(65, previous.tiltX + pitch)) }));
  };

  const reset = () => {
    setReady(false);
    setView(initialView);
    setEpoch(previous => previous + 1);
  };

  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, [number, number]> = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] };
    if (moves[event.key]) {
      event.preventDefault();
      turn(...moves[event.key]);
    } else if (event.key === 'Home') {
      event.preventDefault();
      reset();
    }
  };

  return (
    <div ref={sceneRef} className={styles.hexaHost}>
      {!allowMotion || canvasSupported !== true ? <AboutGlobeFallback /> : (
        <HexaBoundary>
          <div className={styles.globePanel}>
            <div className={styles.sceneHeading}><span>Colour. Shape. Perspective.</span><span className={styles.swatches} aria-hidden="true">{palette.slice(0, 4).map(color => <i key={color} style={{ background: color }} />)}</span></div>
            <div className={styles.globeStage} role="group" aria-label="Interactive faceted colour globe" aria-describedby="globe-help" tabIndex={0} onKeyDown={keyDown}>
              <div className={styles.hexaCanvas} data-ready={ready} aria-hidden="true">
                <ColorHexaSphere key={epoch} active={active} onReady={markReady} onUnavailable={markUnavailable} speed={18} pulse={38} density={6} sphereSize={76} dragSensitivity={42} hoverBoost={0} background="transparent" colors={{ magenta: palette[0], red: palette[1], cyan: palette[2], mint: palette[3], lime: palette[4], orange: palette[1], gold: palette[5] }} advanced={advanced} style={{ minWidth: 0, minHeight: 0, touchAction: 'pan-y' }} />
              </div>
              <span className={styles.globeStamp} aria-hidden="true">A different angle.</span>
            </div>
            <div className={styles.sceneFooter}>
              <p id="globe-help">Drag to turn. Arrow keys work too.</p>
              <div className={styles.sceneControls}><button type="button" onClick={() => turn(45)}>Rotate view</button><button type="button" onClick={reset}>Reset view</button></div>
            </div>
          </div>
        </HexaBoundary>
      )}
    </div>
  );
}
