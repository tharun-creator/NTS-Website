# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Marketing site for NTS Blenders and Distillers (Goa spirits maker): a React 18 + Vite + Tailwind SPA, deployed as static files on Vercel. There is no backend.

## Commands

```bash
npm ci
npm run dev             # Vite dev server
npm run build           # vite build, then per-route HTML + sitemap
npm run build:vercel    # build + SEO validation (what Vercel runs)
npm run validate:seo    # needs an existing dist/
npm run preview         # serve dist/
```

There are no tests, linter or type check. Verify with `npm run build:vercel` and by checking the page in a browser.

## Routing

- No router library. `src/App.jsx` switches on `window.location.pathname`; links are plain `<a href>` and reload the page.
- The home page is composed inside `App.jsx`, with its own inline header and mobile menu. Other pages use `components/SiteHeader.jsx`. A navigation change usually needs both, plus `FooterRedesign.jsx`.
- `AgeGate` is mounted separately by each page component.

## SEO pipeline

`scripts/generate-seo-pages.mjs` writes static HTML for every entry in `src/data/seoRoutes.js`, replacing the whole `<head>` of the built `index.html`.

- **Head tags live in three places:** `index.html` (dev and source), `setPageSeo` in `src/lib/seo.js` (client), and `createHead` in the generate script (production HTML). A tag added only to `index.html` does not reach production.
- **New page:** add it to `App.jsx` and `seoRoutes.js`.
- **New product:** add it to `productCollectionItems` in `src/data/siteData.js` and add its URL to `public/llms.txt`, or validation fails.
- `seo.js`, `seoRoutes.js` and `siteData.js` are imported by Node scripts, so keep them free of JSX, asset imports, the `@` alias and unguarded browser globals. Keep `.js` extensions on their imports.
- The sitemap in `dist/` is generated; `public/sitemap.xml` is overwritten at build.

## Product data

Product lists are duplicated. `siteData.js` drives the collection page, detail pages and SEO. The home page carousel (`SpiritCarousel.jsx`) has its own hardcoded `PRODUCTS` array. Update both.

## Animation

- Several systems coexist: GSAP (`components/motion/`: `Reveal`, `ClipReveal`, `useScrub`), framer-motion, CSS in `index.css`, and a `data-parallax-speed` scroll handler in `App.jsx`.
- Entrance animations should wait on `onPageReady` (`motion/pageReady.js`), so they play after the page loader and age gate. Respect `prefersReducedMotion`.

## Styling

- Tailwind plus a large global `src/index.css` (about 4,700 lines). Search it for existing class names and responsive overrides before adding styles. The same goes for `src/experience/experience.css`: search it before naming a new class, because reusing a name silently restyles the other element.
- Color token names in `tailwind.config.js` are legacy: `mustard`, `maroon`, `cream`, `gold` and others now resolve to black, white or orange `#E9542E`. Check the hex value, not the name.
- The root Markdown docs (`DESIGN*.md`, `system.md`, `palette.md`, `context.md`, `project_overview.md`) disagree with each other and partly describe an older cream/maroon theme or another brand's site. Trust the code.

## Easy to get wrong

- Not every component is used. Check imports before editing one (for example, `BottleCarousel`, `BottleStage3D` and `Portfolio` are not imported anywhere).
- The home page email form (`Newsletter.jsx`) only validates and shows a success message; nothing is sent. `google-apps-script.js` is an example that is not wired up.
