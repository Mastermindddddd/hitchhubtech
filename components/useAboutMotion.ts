'use client';

import { useEffect, useRef, useState } from 'react';
import { useSiteMotion } from './SiteMotion';

/** Keep the About illustrations still when they cannot be seen. */
export function useAboutMotion<T extends HTMLElement>({ requireFocus = true }: { requireFocus?: boolean } = {}) {
  const sceneRef = useRef<T>(null);
  const { enabled } = useSiteMotion();
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(true);

  useEffect(() => {
    const element = sceneRef.current;
    if (!element) return;

    let inView = false;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => setReduced(preference.matches);
    const syncVisibility = () => setVisible(inView && !document.hidden && (!requireFocus || document.hasFocus()));
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncVisibility();
    }, { threshold: 0.12 });

    syncPreference();
    observer.observe(element);
    preference.addEventListener('change', syncPreference);
    document.addEventListener('visibilitychange', syncVisibility);
    window.addEventListener('focus', syncVisibility);
    window.addEventListener('blur', syncVisibility);

    return () => {
      observer.disconnect();
      preference.removeEventListener('change', syncPreference);
      document.removeEventListener('visibilitychange', syncVisibility);
      window.removeEventListener('focus', syncVisibility);
      window.removeEventListener('blur', syncVisibility);
    };
  }, [requireFocus]);

  const allowMotion = enabled && !reduced;
  return { sceneRef, active: visible && allowMotion, allowMotion };
}
