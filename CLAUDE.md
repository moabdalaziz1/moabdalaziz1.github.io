# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Single-page personal portfolio: React 19 + TypeScript (strict) + Vite, styled with SCSS + Bootstrap 5 CSS, animated with Motion (`motion/react`, formerly framer-motion). Live at https://moabdalaziz1.github.io (a GitHub *user* site, so Vite `base` is `/`).

## Commands

- `npm run dev` — dev server on http://localhost:5173
- `npm run build` — `tsc -b` then `vite build` into `dist/`
- `npm run preview` — serve `dist/` locally
- `npm run lint` — ESLint flat config (`eslint.config.js`)
- `npm run typecheck` — `tsc -b` only

There is no test suite.

## Deployment

`.github/workflows/deploy.yml` runs lint + build on every push to `main` and publishes `dist/` with `actions/deploy-pages`. The repo's Pages source must be set to "GitHub Actions". The old `gh-pages` branch / `npm run deploy` flow is gone; don't reintroduce it, and don't commit `dist/` or `build/`.

## Architecture

- `index.html` (repo root, Vite entry) holds all SEO metadata: OG/Twitter tags with absolute `https://moabdalaziz1.github.io/` URLs, JSON-LD, google-site-verification. `public/` holds files served as-is (favicon, og-image, robots.txt).
- `src/main.tsx` → `src/App.tsx`, which renders a 2-second `Loader`, then a scroll progress bar, `Navbar`, and the sections in order (`Header`, `Certificates`, `Skills`, `Portfolio`, `Contact`). No router: navigation scrolls to section element ids.
- `src/sections/` = page sections; `src/components/` = reusable pieces. Both have an `index.ts` barrel: import from `components/index` / `sections/index`, and add new exports there. Each component folder has its own `.scss`.
- `src/data/*` hold all content as typed arrays (`Project`, `Certificate`, `Skill`, `SocialLink`, `NavItem` in `src/types.ts`). Content edits normally only touch these files. `Skill` is a discriminated union on `isImg` (react-icon vs image logo).
- `src/data/listItemData.ts` drives the navbar. Its `sectionId`s must match the section element ids and stay in page order: `Navbar` uses them both to scroll and to compute the active link on scroll.
- `src/Contexts/Context.ts` has two contexts provided in `App.tsx`. Consume them through `useLoadMore()` (visible certificate/project counts for the "explore more" buttons) and `useAnimate()` (shared motion props for cards). Both hooks throw outside their provider.
- Desktop/mobile nav switch (`NavItems` vs `Sidebar`) uses `matchMedia('(min-width: 768px)')` via `useSyncExternalStore` in `Navbar`.
- Styling: SCSS modules use `@use '../../variables' as *;` / `@use '../../mixins' as *;` (not `@import`). Globals are in `src/_variables.scss` and `src/_mixins.scss`. `body` has `text-transform: capitalize` globally.
- Contact form (`components/Form/Form.tsx`): Formik + Yup, sent with `@emailjs/browser`. The EmailJS service/template/public-key IDs are constants in that file; they are public by design.
- `src/vite-env.d.ts` adds a module declaration for uppercase `.PNG` imports (project screenshots).
