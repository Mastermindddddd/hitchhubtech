# hitchhubtech

The hitchhubtech marketing site, built with Next.js (App Router), TypeScript and Tailwind CSS.

## Design concept

**The site is a transit map.** hitchhubtech hitches systems together, so the
five capabilities are five coloured lines that all run through one
interchange: the hub. The palette is a "signal" set on deep navy (`night`):

| Line | Capability | Colour |
| --- | --- | --- |
| violet | AI / ML systems | `#6D4AFF` |
| sky | Cloud infrastructure | `#1EA7FF` |
| aqua | Data platforms | `#00C2A8` |
| coral | Product engineering | `#FF5E5B` |
| amber | Systems integration | `#FFB224` |

Type is Archivo Expanded with JetBrains Mono for station codes, on a cool
off-white paper. The content column runs to 90rem (1440px).

- **Hero** — headline and intro side by side, then a full-width night panel
  with the network map: lines draw in, white trains run along them, and
  hovering a line or its legend chip brings it forward. Live counts sit
  beside the legend. On phones the map scrolls sideways.
- **Work** — a grid of stations; each row of three is joined by one route
  that draws across as you scroll, and metrics count up.
- **Process** — sticky heading on the left, a vertical route of four stops
  on the right.
- **Footer** — deep violet with a transit "ticket" (From: your idea → To:
  running system) holding the contact email.

Motion rules: transform/opacity (plus SVG stroke draws) only, `--ease-out`
from `globals.css`, hover effects gated behind `(hover: hover) and (pointer:
fine)` (the `hh:` / `group-hh:` Tailwind variants), and opacity-only fallbacks
under `prefers-reduced-motion`. The nav's scroll-progress bar uses CSS
scroll-driven animations and is skipped where unsupported.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Where to edit things

- `data/projects.ts` — **swap in your real shipped projects here.** Each
  project sits on one of the five `lines`; the six included are placeholders.
- `components/MetroMap.tsx` — the hero map (line paths, termini, labels).
- `components/Hero.tsx` — headline, rotating words and intro.
- `components/Process.tsx` — the four stops.
- `components/Footer.tsx` — contact email and closing CTA.
- `tailwind.config.js` + `app/globals.css` — colour tokens for the lines.

## Deploying

This is a standard Next.js app — it deploys as-is to Vercel, Netlify, or any
Node hosting. Run `npm run build && npm run start` to test a production build
locally.

## Note on fonts

The site loads Archivo and JetBrains Mono from Google Fonts via
`next/font/google`, which fetches at build time — make sure the machine
running `npm run build` / `npm run dev` has normal internet access.
