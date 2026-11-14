# hitchhubtech

The hitchhubtech marketing site, built with Next.js (App Router), TypeScript and Tailwind CSS.

## Design concept

An editorial, "paper and ink" system with one loud accent. Warm paper background,
near-black ink, acid lime and flame orange, with a faint grain. Type is Bricolage
Grotesque (display), Instrument Serif italic (emphasis words and big numerals)
and JetBrains Mono (labels). The logo is two interlocking rings — the "hitch".

- **Hero** — line-by-line masked headline reveal and a live hub graph: nodes
  drift, get pulled toward the cursor, and data packets travel the spokes.
- **Marquee** — tilted lime band of capabilities.
- **Work** — dark indexed list; each row floods lime from the bottom on hover.
- **Process** — four sticky cards that stack as you scroll.
- **Footer** — lime closer with a giant wordmark.

Motion rules: transform/opacity only, `ease-out` curves from `globals.css`,
hover effects gated behind `(hover: hover) and (pointer: fine)` (the `hh:` /
`group-hh:` Tailwind variants), and everything has a `prefers-reduced-motion`
fallback (opacity only).

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Where to edit things

- `data/projects.ts` — **swap in your real shipped projects here.** Six
  placeholder projects are included so the layout has real content to show;
  replace the name, summary, stack, year and headline metric for each one
  with your actual work. Add or remove entries freely — the grid reflows.
- `components/Hero.tsx` — headline and subhead; `components/HubGraph.tsx` — the
  interactive graph (and its 5 capability labels).
- `components/Marquee.tsx` — the capability band (text from `data/projects.ts`).
- `components/Process.tsx` — the 4-step "how we work" section.
- `components/Footer.tsx` — contact email and closing CTA.
- `app/layout.tsx` — page title, meta description, fonts.
- `tailwind.config.js` — color tokens (`paper`, `ink`, `lime`, `flame`)
  if you want to adjust the palette.

## Deploying

This is a standard Next.js app — it deploys as-is to Vercel, Netlify, or any
Node hosting. Run `npm run build && npm run start` to test a production build
locally.

## Note on fonts

The site loads Space Grotesk, Inter and JetBrains Mono from Google Fonts via
`next/font/google`, which fetches at build time — make sure the machine
running `npm run build` / `npm run dev` has normal internet access.
