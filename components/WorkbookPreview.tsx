'use client';
import { useState } from 'react';
const views = [{ id: 'jobs', label: 'Jobs sheet', src: '/templates/job-payment-tracker/jobs-preview.png', width: 2756, height: 811, alt: 'HitchHub Tech Jobs sheet with clearly labelled fictional example jobs, recorded payments, balances and data checks.' }, { id: 'payments', label: 'Payments sheet', src: '/templates/job-payment-tracker/payments-preview.png', width: 1643, height: 811, alt: 'HitchHub Tech Payments sheet showing fictional partial-payment entries and allocation checks.' }];
export default function WorkbookPreview() {
  const [selected, setSelected] = useState(0);
  const view = views[selected];
  return <section className="workbook-preview"><div className="preview-controls" role="group" aria-label="Workbook sheet preview">{views.map((item, i) => <button type="button" key={item.id} onClick={() => setSelected(i)} aria-pressed={i === selected} className={i === selected ? 'selected' : ''}>{item.label}</button>)}</div><div className="workbook-image-frame" tabIndex={0} role="region" aria-label="Scrollable workbook preview"><img src={view.src} alt={view.alt} width={view.width} height={view.height} /></div><div className="preview-caption"><span>Fictional demonstration records. The supplied workbook starts clean. Scroll the image sideways to see all columns.</span><a className="inline-link" href={view.src} target="_blank" rel="noreferrer">Open a larger preview</a></div></section>;
}
