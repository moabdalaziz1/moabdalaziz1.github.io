# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Multi-page personal portfolio built with React Router v7 in **framework mode** (`ssr: false` plus `prerender`), React 19, strict TypeScript and Tailwind CSS v4. It's a static site on GitHub Pages at https://moabdalaziz1.github.io (a user site, so the base path is `/`). Content comes from the owner's CV (`public/Mohamed-Abdulaziz-CV.pdf`). Don't invent metrics, dates or claims that aren't in it.

## Planning

Save plan files in this repo's `docs/plans/` (`plansDirectory` in `.claude/settings.json`), never in the user-level `~/.claude` folder.

## Commands

- `npm run dev` — dev server on http://localhost:5173
- `npm run build` — `react-router build`; prerenders every page into `build/client/`
- `npm run preview` — serve `build/client/`
- `npm run lint` — ESLint flat config
- `npm run typecheck` — `react-router typegen && tsc` (generates `./+types/*` route types first)

There is no test suite.

## Deployment

`.github/workflows/deploy.yml` runs lint, typecheck and build on every push to `main`, and publishes `build/client` with `actions/deploy-pages`. The Pages source must be "GitHub Actions". A Netlify site is also linked to the repo from the Netlify dashboard; its PR checks fail and are not part of deployment.

## Architecture

- `react-router.config.ts` lists the prerendered paths: the static pages plus one `/work/<slug>` per entry in `app/data/projects.ts`. Its `buildEnd` hook copies `__spa-fallback.html` to `404.html` (GitHub Pages serves it for unknown URLs, and the client then renders the `*` route) and writes `sitemap.xml`. Because the config imports `projects.ts`, that file must not import assets. That's why project screenshots live in `public/projects/` and are referenced as string paths.
- `app/routes.ts` declares the routes; route modules are in `app/routes/`. Each exports `meta` built with `pageMeta()` from `app/lib/meta.ts`, which sets the title, description, canonical URL (with a trailing slash) and OG/Twitter tags.
- `app/root.tsx` is the HTML shell (header, footer, JSON-LD, google-site-verification meta) and the ErrorBoundary. An inline script in `<head>` adds the `js` class and removes `dark` when the visitor saved the light theme. `<html>` defaults to `class="dark"`.
- `app/data/*` holds all content; `site.ts` is the single source for name, email, links and the CV path. Company projects (`kind: 'company'`, `confidential: true`) are under NDA: no screenshots or public links. `ProjectVisual` renders a gradient placeholder for them.
- Styling: theme tokens are CSS variables in `app/app.css` (`:root` = light, `.dark` = dark), exposed to Tailwind via `@theme inline` as `bg-bg`, `bg-surface`, `border-line`, `text-fg`, `text-muted`, `text-accent` and so on. Use these tokens, not raw colors. The helpers `.container-page`, `.card` and `.eyebrow` are defined there too.
- Animation: above-the-fold content uses the CSS `animate-rise` utility. Below-the-fold content uses `<Reveal>`, which runs on IntersectionObserver and only hides content under `.js` when motion is allowed. Don't reintroduce JS-driven initial `opacity: 0`: it stays invisible for reduced-motion users after hydration.
- Contact form (`app/components/ContactForm.tsx`): React Hook Form + Yup, sent with `emailjs.send`. The EmailJS template variables are `name`, `email` and `message`; the IDs are public by design.

## Content Workflow

When you update a case study, job title, skills list, experience entry or domain list, make the same change everywhere it appears:

- the site: `app/data/*` and any route copy in `app/routes/*` that repeats it (the home, about and experience pages restate the summary and domain list)
- the CV: `public/Mohamed-Abdulaziz-CV.pdf`
- LinkedIn: write a ready-to-paste draft of the affected sections

Finish by listing every file and surface you changed. Don't try to read LinkedIn automatically, because it blocks scraping. Ask the owner to paste in their current LinkedIn text instead.
