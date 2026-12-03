import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import SiteMotion from '@/components/SiteMotion';
import './globals.css';
const display = localFont({ src: './fonts/unbounded-latin.woff2', variable: '--font-display', display: 'swap', weight: '200 900' });
const sans = localFont({ src: './fonts/dm-sans-latin.woff2', variable: '--font-sans', display: 'swap', weight: '100 1000' });
export const metadata: Metadata = {
  title: { default: 'HitchHub Tech | Interfaces, systems and practical digital tools', template: '%s | HitchHub Tech' },
  description: 'HitchHub Tech combines UI engineering, full-stack development and data tools. Explore our services and carefully prepared Excel templates.',
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${display.variable} ${sans.variable}`}><body className="antialiased"><SiteMotion><a className="skip-link" href="#main">Skip to content</a><Nav /><main id="main" tabIndex={-1}>{children}</main><Footer /></SiteMotion></body></html>;
}
