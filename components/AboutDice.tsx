'use client';

import { useCallback, useEffect, useState, type ComponentType, type CSSProperties } from 'react';
import { useAboutMotion } from './useAboutMotion';
import type { DiceAvalancheProps } from './originkit/DiceAvalanche';
import styles from './AboutHero.module.css';
import diceStyles from './originkit/DiceHost.module.css';

const pips: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const faces = [
  { value: 1, transform: 'rotateY(0deg)' },
  { value: 6, transform: 'rotateY(180deg)' },
  { value: 3, transform: 'rotateY(90deg)' },
  { value: 4, transform: 'rotateY(-90deg)' },
  { value: 2, transform: 'rotateX(90deg)' },
  { value: 5, transform: 'rotateX(-90deg)' },
];
const colors = ['#B9A6FF', '#FF6FB5', '#FFE14D', '#7CF2C1', '#7CC8FF'];
const positions = [
  { size: 62, left: 14, top: 58 },
  { size: 77, left: 36, top: 43 },
  { size: 54, left: 60, top: 68 },
  { size: 68, left: 81, top: 44 },
  { size: 43, left: 42, top: 79 },
];
const initialPoses = positions.map((_, index) => ({ x: -24 + index * 5, y: -30 + index * 17, z: -9 + index * 8, fromX: 0, fromY: 0, fromZ: 0, hop: 60, drift: 0 }));

export default function AboutDice() {
  const { sceneRef, active, allowMotion } = useAboutMotion<HTMLDivElement>();
  const [round, setRound] = useState(0);
  const [poses, setPoses] = useState(initialPoses);
  const [online, setOnline] = useState(true);
  const [requested, setRequested] = useState(false);
  const [gpuReady, setGpuReady] = useState(false);
  const [gpuFailed, setGpuFailed] = useState(false);
  const [Renderer, setRenderer] = useState<ComponentType<DiceAvalancheProps> | null>(null);

  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => { window.removeEventListener('online', sync); window.removeEventListener('offline', sync); };
  }, []);

  useEffect(() => {
    if (active && allowMotion && online) setRequested(true);
    if (!allowMotion || !online) setGpuReady(false);
  }, [active, allowMotion, online]);

  useEffect(() => {
    if (!requested || !allowMotion || !online || gpuFailed || Renderer) return;
    if (!window.isSecureContext || !('gpu' in navigator)) { setGpuFailed(true); return; }
    let mounted = true;
    // The supplied renderer is a separate local chunk; it is not loaded for a static/offline fallback.
    import('./originkit/DiceAvalanche').then((module) => {
      if (mounted) setRenderer(() => module.default);
    }).catch(() => { if (mounted) setGpuFailed(true); });
    return () => { mounted = false; };
  }, [requested, allowMotion, online, gpuFailed, Renderer]);

  const onRendererStatus = useCallback((status: 'ready' | 'unavailable') => {
    setGpuReady(status === 'ready');
    if (status === 'unavailable') setGpuFailed(true);
  }, []);
  const useGpu = Boolean(Renderer && requested && allowMotion && online && !gpuFailed);
  const gpuVisible = useGpu && gpuReady;

  const roll = () => {
    setPoses(previous => previous.map(pose => ({
      fromX: pose.x,
      fromY: pose.y,
      fromZ: pose.z,
      x: pose.x + 720 + Math.floor(Math.random() * 4) * 90,
      y: pose.y + 360 + Math.floor(Math.random() * 4) * 90,
      z: pose.z + 180 + Math.floor(Math.random() * 4) * 90,
      hop: 48 + Math.random() * 36,
      drift: (Math.random() - 0.5) * 30,
    })));
    setRound(previous => previous + 1);
  };

  return (
    <aside className={styles.dicePanel} aria-labelledby="dice-title">
      <div className={styles.diceCopy}>
        <p className="eyebrow">A little room to play</p>
        <h3 id="dice-title">Try another angle.</h3>
        <p>A small studio sketch. Roll the dice for a new arrangement of colour and shape.</p>
        <button className="button button-secondary" type="button" onClick={roll}>{round ? 'Roll again' : 'Roll the dice'}</button>
      </div>
      <div ref={sceneRef} className={styles.diceTray} data-active={active} data-motion={allowMotion} data-renderer={gpuVisible ? 'webgpu' : 'css'} role="group" aria-label="Interactive dice illustration">
        <div className={diceStyles.fallbackLayer} data-hidden={gpuVisible} aria-hidden={gpuVisible} role="img" aria-label="Five colourful six-sided dice arranged on a dark surface">
          <div className={styles.diceFloor} />
        {positions.map((position, index) => {
          const pose = poses[index];
          const style = {
            left: `${position.left}%`, top: `${position.top}%`,
            '--die-size': `${position.size}px`, '--die-color': colors[(index + round) % colors.length],
            '--rx': `${pose.x}deg`, '--ry': `${pose.y}deg`, '--rz': `${pose.z}deg`,
            '--from-x': `${pose.fromX}deg`, '--from-y': `${pose.fromY}deg`, '--from-z': `${pose.fromZ}deg`,
            '--hop': `${pose.hop}px`, '--drift': `${pose.drift}px`, '--delay': `${index * 35}ms`,
          } as CSSProperties;
          return (
            <div key={`${round}-${index}`} className={`${styles.dieSlot} ${round ? styles.dieRolled : ''}`} style={style} aria-hidden="true">
              <span className={styles.dieShadow} />
              <div className={styles.dieTravel}><div className={styles.dieCube}>
                {faces.map(face => <div key={face.value} className={styles.dieFace} style={{ transform: `${face.transform} translateZ(calc(var(--die-size) / 2))` }}>{Array.from({ length: 9 }, (_, cell) => <span key={cell}>{pips[face.value].includes(cell) ? <i /> : null}</span>)}</div>)}
              </div></div>
            </div>
          );
        })}
        </div>
        {useGpu && Renderer ? <div className={diceStyles.gpuLayer}>
          <Renderer
            background="transparent"
            palette="candy"
            font={{ fontFamily: 'Arial', fontWeight: 400 }}
            rows={6}
            fill={36}
            advanced={{ maximum: 48, depth: 2, spacing: 0.38, shake: 0, introHeight: 6, introFade: 0.45 }}
            rollToken={round}
            onStatusChange={onRendererStatus}
          />
        </div> : null}
        <span className={styles.diceCaption} aria-hidden="true">Different sides. Same pieces.</span>
      </div>
    </aside>
  );
}
