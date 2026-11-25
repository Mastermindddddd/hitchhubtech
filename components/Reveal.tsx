'use client';

import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from 'react';

type Props = {
  children: ReactNode;
  /** stagger offset in ms — use multiples of 100 for title → body → actions */
  delay?: number;
  as?: ElementType;
  className?: string;
  /** starting rotation in degrees; the element settles to 0 */
  tilt?: number;
};

export default function Reveal({ children, delay = 0, as: Tag = 'div', className, tilt = 0 }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      data-reveal
      data-in={on}
      style={{ '--d': `${delay}ms`, '--r': `${tilt}deg` } as CSSProperties}
      className={className}
    >
      {children}
    </Tag>
  );
}
