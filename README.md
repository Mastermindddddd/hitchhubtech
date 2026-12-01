# HitchHub Tech

Next.js App Router site for the HitchHub Tech team. This version extends the original cream and pastel design, overlapping-disc logo, bold typography, ink outlines, hard shadows and floating hero tiles.

## Run locally

```powershell
npm ci
npm run dev -- --hostname 127.0.0.1 --port 8845
```

Open http://127.0.0.1:8845. For a production check, stop the development server, then run `npm run build` and `npm run start -- --hostname 127.0.0.1 --port 8845`.

The original Unbounded and DM Sans fonts are bundled with their OFL licences in `app/fonts`. Next.js is pinned to 14.2.35.

## Pages and behaviour

- Home: floating tiles, rotating headline and an angled ticker. “Stuff we’ve shipped” displays the six original projects with their delivery years and reported figures.
- Services: interactive workbench, a frosted ticker showing the eight service families and an iridescent ring that responds to the visitor.
- Process: an animated route, continuous scroll progress and interactive examples of each deliverable.
- About: the Color Hexa Sphere rotates while visible and responds to dragging. The dice use the browser's WebGPU support with a CSS tray as a fallback. Both provide reduced-motion views.
- Templates: one carefully prepared Excel product, with a product detail page and actual fictional workbook previews.
- Mobile navigation supports Escape. Decorative animations respect the device's reduced-motion setting.
- Contact buttons open the visitor's email app addressed to hello@hitchhubtech.com. There is no submitted contact form or mailing list backend.

The product is a preview at a proposed R149. Checkout and paid delivery are not connected, and there is no functional Buy button. Customer workbooks and ZIP files must stay outside `public`; only fictional preview images belong in the website source.

## Product scope

The first product is the HitchHub Tech Job & Payment Tracker: 500 jobs, 1,500 payment entries, ZAR, manual entry and visible checks. Customer files are supplied separately from this website source. The workbook passed 125 checks in Windows desktop Excel 16.0. Formula cells are unprotected; other spreadsheet apps and Excel versions are unverified. The guide describes its fixed capacity and limits.

## Editing

- `components/Hero.tsx`, `HeroArt.tsx`, `RotatingWord.tsx`: original hero and motion.
- `components/Nav.tsx`, `Footer.tsx`: navigation and team branding.
- `components/SiteMotion.tsx`: motion preference and cursor handling.
- `components/HeroAccent.tsx`: the Templates hero illustration.
- `data/projects.ts` and `data/services.ts`: the project evidence and service catalogue.
- `data/templates.ts`: first product information.
- `components/WorkbookPreview.tsx`: fictional workbook sheet previews.
- `app/globals.css`: original palette extended across the new pages.

The work cards use abstract illustrations alongside the original project descriptions, technology stacks, years and results.
