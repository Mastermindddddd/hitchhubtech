export type Tone = 'lav' | 'mint' | 'lemon' | 'pink' | 'sky' | 'orange';

// Tailwind needs full class names, so map tones here.
export const toneBg: Record<Tone, string> = {
  lav: 'bg-lav',
  mint: 'bg-mint',
  lemon: 'bg-lemon',
  pink: 'bg-pink',
  sky: 'bg-sky',
  orange: 'bg-orange',
};

export type Project = {
  id: string;
  name: string;
  tone: Tone;
  category: string;
  summary: string;
  stack: string[];
  year: string;
  metric: { label: string; value: string };
};

// Placeholder portfolio data — swap in hitchhubtech's real shipped projects.
export const projects: Project[] = [
  {
    id: 'orbitline',
    name: 'Orbitline',
    tone: 'lav',
    category: 'AI / ML',
    summary:
      'A demand-forecasting engine for a regional logistics network that predicts freight three days out.',
    stack: ['Python', 'PyTorch', 'Kafka'],
    year: '2025',
    metric: { label: 'fewer empty legs', value: '31%' },
  },
  {
    id: 'fieldmesh',
    name: 'Fieldmesh',
    tone: 'mint',
    category: 'Cloud',
    summary:
      'One resilient control plane syncing an agritech fleet of field sensors across regions.',
    stack: ['Go', 'Kubernetes', 'MQTT'],
    year: '2025',
    metric: { label: 'devices online', value: '40k' },
  },
  {
    id: 'ledgerline',
    name: 'Ledgerline',
    tone: 'lemon',
    category: 'Data',
    summary:
      'Real-time reconciliation for a payments processor that turned a two-day close into a same-day review.',
    stack: ['Rust', 'ClickHouse', 'dbt'],
    year: '2024',
    metric: { label: 'close, down from 2 days', value: '4h' },
  },
  {
    id: 'deskline',
    name: 'Deskline',
    tone: 'pink',
    category: 'AI / ML',
    summary:
      'An assistant inside a support helpdesk that drafts replies from past tickets and docs, reviewed before sending.',
    stack: ['TypeScript', 'Claude API', 'pgvector'],
    year: '2024',
    metric: { label: 'faster first reply', value: '58%' },
  },
  {
    id: 'routecast',
    name: 'Routecast',
    tone: 'sky',
    category: 'Product',
    summary:
      'A 15-year-old desktop dispatch tool rebuilt as a live, map-first web app.',
    stack: ['React', 'Mapbox GL', 'GraphQL'],
    year: '2023',
    metric: { label: 'dispatchers daily', value: '300' },
  },
  {
    id: 'signalwell',
    name: 'Signalwell',
    tone: 'orange',
    category: 'Integration',
    summary:
      'A patient-flow layer joining a hospital network’s bed, staffing and admissions systems.',
    stack: ['Python', 'Snowflake', 'FHIR'],
    year: '2023',
    metric: { label: 'earlier warning on bottlenecks', value: '4h' },
  },
];
