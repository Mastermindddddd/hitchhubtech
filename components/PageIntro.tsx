import type { ReactNode } from 'react';
import HeroAccent from './HeroAccent';

type PageIntroProps = {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
  visual?: 'code' | 'sheets';
};

export default function PageIntro({ eyebrow, title, description, children, visual }: PageIntroProps) {
  return (
    <section className="page-intro section">
      <div className={visual ? 'container page-intro-grid' : 'container'}>
        <div className="page-intro-copy">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="display-title">{title}</h1>
          <p className="text-lead">{description}</p>
          {children ? <div className="page-actions">{children}</div> : null}
        </div>
        {visual ? <HeroAccent variant={visual} /> : null}
      </div>
    </section>
  );
}
