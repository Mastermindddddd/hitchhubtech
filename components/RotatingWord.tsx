'use client';

import { useEffect, useState } from 'react';
import { useSiteMotion } from './SiteMotion';

// Cycles a highlighted word. All words share one grid cell so the line keeps
// the width of the longest word and nothing around it reflows.
export default function RotatingWord({ words, interval = 2600 }: { words: { text: string; className: string }[]; interval?: number }) {
  const [i, setI] = useState(0);
  const { enabled } = useSiteMotion();

  useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setI((n) => (n + 1) % words.length);
    }, interval);
    return () => window.clearInterval(id);
  }, [words.length, interval, enabled]);

  const prev = (i - 1 + words.length) % words.length;

  return (
    <span className="inline-grid justify-items-start align-bottom" aria-hidden="true">
      {words.map((w, n) => (
        <span
          key={w.text}
          className={`word col-start-1 row-start-1 inline-block rounded-[0.25em] border-[3px] border-ink px-[0.18em] pb-[0.06em] shadow-[6px_6px_0_var(--ink)] ${w.className}`}
          data-state={n === i ? 'in' : n === prev ? 'out' : 'wait'}
        >
          {w.text}
        </span>
      ))}
    </span>
  );
}
