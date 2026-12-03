import type { SVGProps, ReactNode } from 'react';
type Name = 'code' | 'layers' | 'data' | 'sheet' | 'check' | 'spark' | 'menu' | 'close' | 'mail' | 'globe' | 'grid' | 'pause' | 'play';
const paths: Record<Name, ReactNode> = {
  code: <path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-14-2 18" />,
  layers: <path d="m12 3 10 6-10 6L2 9l10-6Zm-9 10 9 5 9-5M3 17l9 5 9-5" />,
  data: <><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0" /></>,
  sheet: <><rect x="4" y="2" width="16" height="20" rx="3" /><path d="M4 8h16M4 14h16M10 8v14" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  spark: <path d="m12 2 2.7 7.3L22 12l-7.3 2.7L12 22l-2.7-7.3L2 12l7.3-2.7L12 2Z" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  mail: <><rect x="2" y="4" width="20" height="16" rx="3" /><path d="m3 6 9 7 9-7" /></>,
  globe: <><circle cx="12" cy="12" r="10" /><ellipse cx="12" cy="12" rx="4" ry="10" /><path d="M2 12h20" /></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></>,
  pause: <path d="M9 4v16M15 4v16" />,
  play: <path d="m8 4 12 8-12 8V4Z" />,
};
export default function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: Name }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}
