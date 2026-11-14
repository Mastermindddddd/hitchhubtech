export type Project = {
  id: string;
  node: string;
  name: string;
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
    node: 'N-01',
    name: 'Orbitline',
    category: 'AI / ML',
    summary:
      'A demand-forecasting engine for a regional logistics network, cutting empty-leg routes by predicting freight demand three days out.',
    stack: ['Python', 'PyTorch', 'AWS Sagemaker', 'Kafka'],
    year: '2025',
    metric: { label: 'Empty legs reduced', value: '31%' },
  },
  {
    id: 'fieldmesh',
    node: 'N-02',
    name: 'Fieldmesh',
    category: 'Cloud infra',
    summary:
      'Multi-region infrastructure for an agritech sensor fleet, syncing 40,000 field devices through a single resilient control plane.',
    stack: ['Go', 'Kubernetes', 'Terraform', 'MQTT'],
    year: '2025',
    metric: { label: 'Devices online', value: '40k' },
  },
  {
    id: 'ledgerline',
    node: 'N-03',
    name: 'Ledgerline',
    category: 'Data platform',
    summary:
      'A real-time reconciliation pipeline for a payments processor, collapsing a two-day close into a same-day automated review.',
    stack: ['Rust', 'ClickHouse', 'dbt', 'Airflow'],
    year: '2024',
    metric: { label: 'Close time', value: '2d → 4h' },
  },
  {
    id: 'co-pilot-desk',
    node: 'N-04',
    name: 'Deskline Copilot',
    category: 'AI / ML',
    summary:
      'An assistive layer inside a support team\u2019s helpdesk that drafts replies from prior tickets and internal docs, reviewed before sending.',
    stack: ['TypeScript', 'Claude API', 'pgvector', 'Next.js'],
    year: '2024',
    metric: { label: 'First-reply time', value: '-58%' },
  },
  {
    id: 'routecast',
    node: 'N-05',
    name: 'Routecast',
    category: 'Product engineering',
    summary:
      'A dispatcher console rebuilt from a 15-year-old desktop tool into a live, map-first web app used by 300 dispatchers daily.',
    stack: ['React', 'Mapbox GL', 'GraphQL', 'PostgreSQL'],
    year: '2023',
    metric: { label: 'Daily active dispatchers', value: '300' },
  },
  {
    id: 'signalwell',
    node: 'N-06',
    name: 'Signalwell',
    category: 'Data platform',
    summary:
      'A patient-flow monitoring layer for a hospital network, surfacing bed and staffing bottlenecks four hours before they hit capacity.',
    stack: ['Python', 'Snowflake', 'dbt', 'Looker'],
    year: '2023',
    metric: { label: 'Lead time on bottlenecks', value: '4h' },
  },
];

export const capabilities = [
  'AI / ML systems',
  'Cloud infrastructure',
  'Data platforms',
  'Product engineering',
  'Systems integration',
];
