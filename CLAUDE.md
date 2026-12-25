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
- `npm run phone` — serve `build/client/` to phones on the same network, with a speed meter that reports back to the terminal (`scripts/phone.mjs`; build first)
- `npm run lint` — ESLint flat config
- `npm run typecheck` — `react-router typegen && tsc` (generates `./+types/*` route types first)

There is no test suite.

## Deployment

`.github/workflows/deploy.yml` runs lint, typecheck and build on every push to `main`, and publishes `build/client` with `actions/deploy-pages`. The Pages source must be "GitHub Actions". A Netlify site is also linked to the repo from the Netlify dashboard; its PR checks fail and are not part of deployment.

## Architecture

- `react-router.config.ts` lists the prerendered paths: the static pages plus one `/work/<slug>` per entry in `app/data/projects.ts`. Its `buildEnd` hook copies `__spa-fallback.html` to `404.html` (GitHub Pages serves it for unknown URLs, and the client then renders the `*` route) and writes `sitemap.xml`. Because the config imports `projects.ts`, that file must not import assets. That's why project screenshots live in `public/projects/` and are referenced as string paths.
- `app/routes.ts` declares the routes; route modules are in `app/routes/`. Each exports `meta` built with `pageMeta()` from `app/lib/meta.ts`, which sets the title, description, canonical URL (with a trailing slash) and OG/Twitter tags.
- `app/root.tsx` is the HTML shell (header, footer, JSON-LD, google-site-verification meta) and the ErrorBoundary. An inline script in `<head>` removes `dark` when the visitor saved the light theme. `<html>` defaults to `class="dark"`.
- `app/data/*` holds all content; `site.ts` is the single source for name, email, links and the CV path. Company projects (`kind: 'company'`, `confidential: true`) are under NDA: no screenshots or public links. Their case studies show a short NDA label instead. The sentence in each drawer (`app/data/drawers.ts`) says what the project is, and may only use what the public case studies already say.
- Styling: theme tokens are CSS variables in `app/app.css` (`:root` = light, "his room in the morning", when he wears sunglasses; `.dark` = the same room at night, the default), exposed to Tailwind via `@theme inline` as `bg-bg`, `bg-surface`, `border-line`, `text-fg`, `text-muted`, `text-accent`, `text-on-accent` (text on an accent fill; never `text-white`) and so on. Use these tokens, not raw colors. Type is Lalezar for headings (one weight, so no `font-bold`) and Rubik for text; both cover Arabic. The helpers `.container-page`, `.card`, `.link` and `.paper` (a paper label) and `.engraved` (names cut into the drawers) are defined there too. No gradients, glows, pills or card grids: projects are `<Drawers>`, other lists are ruled `<Row>`s, page titles are in `<RoomHeader>`.
- The owner calls the character Zizo (زيزو).
- The desk on Home: `app/data/drawers.ts` lists one drawer per project, left to right, and every drawer opens. `HomeHero` has a real button per drawer, which `Stage` (`app/scene/stage.ts`) lays over the drawer's front (the project's name is engraved there in 3D by `engraving()` in `paint.ts`), plus the paper card of the open one. The `FIRST` drawer shakes until a visitor opens any drawer. His laptop (`screen.ts`) always shows the same room live, never a project. He comes in through the window on a rope (`rope.ts`, `ENTRANCE` in `actor.ts`), always looks at the visitor (the camera), never at the pointer. Visitors can't grab or throw him. He is the guide and never speaks: `actor.guide()` walks him along the front of the desk to point at the open drawer. After moving furniture, retake `app/assets/still/*` and `app/assets/drawers/*` (see `character/README.md`).
- The other pages are corners of the same room: `<RoomHeader page title>` draws the wall and the edge of the desk in CSS (`.room-wall`, `.room-desk`), with the page's title and first words on the wall, and `<Corner>` puts him on that desk. `app/scene/corner.ts` runs it (`useScene` loads it), `app/scene/doors.ts` has one arrival per page (`seat` makes him sit, `hangs` is for things on the wall), and both use `SmallScene` (`small.ts`) and `props.ts`. It loads only when visible, and the page is complete without it.
- Opening a project zooms into its drawer: a view transition (`enterDrawer()` in `app/lib/enter.ts`, `into-drawer` in `app.css`) over the page that is already there. Off with reduced motion.
- The pizza box and its slices are only on Home. `app/lib/pizza.ts` counts the slices of one visit (session storage). `app/scene/pizza.ts` has the box, the delivery on the rope, the slice in his hand and its cheese; the `eat` move in `moves.ts` owns the timing (`BITES`, `SNAP`). Below the drawers, `<Ride>` keeps a lane free on the right (`.ride` in `app.css`), where `app/scene/ride.ts` lets him down on a rope as the visitor scrolls, eating.
- Every case study has the same entrance (`rope` in `doors.ts`): down on a swing (`swing.ts`, also used by the ride), eating pizza with his right hand and holding the rope with the left (`treat` move). He doesn't wave there. Seen from the front, his right hand is `handL`. On wide screens his picture goes up to the top of the wall (`.room-corner-tall`); on phones the rope hangs from a beam.
- He waves only on Home and on About (`waves` in `doors.ts`), one time, with his left hand: the `wave` move, with the open hand of `hand.ts`.
- Coffee: on Work he sits on the rim of a big cup, on Experience on his chair, with a small cup in his hand (`coffee` move, `cup` in `doors.ts`). `drink()` in `moves.ts` works out where his hand has to be so that the rim touches his lips, and `Mug` (`mug.ts`) hangs the cup on that hand by its handle: change `CUP_IN_HAND`, not the poses.
- The CV: every link to `site.resumeUrl` lets a roller blind down with the CV on it instead of downloading (`CvLinks.tsx` catches the clicks, `CvCurtain.tsx` is the `<dialog>`, `.cv` in `app.css`). Its sheets turn like paper, and the download button is on its bar. The links stay real links to the file. The pictures (`app/assets/cv/`) and text (`app/data/cv.json`) are made from the PDF by `scripts/cv.py`: run it after every change to the PDF, or the build fails.
- Small moments: `app/lib/moments.ts` passes on what visitors do (theme, closing the CV) to whichever scene is on the page, and he reacts without words. `app/data/lines.ts` has the text for screen readers and the contact form.
- Big screens: from 1536px wide the root font size in `app.css` grows with the window (like zooming out), so the whole page grows instead of leaving empty sides. Give sizes in rem, not px. `PIXELS` in `stage.ts` limits how much of a 4K screen is drawn.
- The logo (`Logo.tsx`) is Zizo's head as a sticker. His sunglasses are on in the light theme and up in his hair at night, and hovering moves them (`.logo-shades`). `public/favicon.svg`, `favicon-32.png` and `apple-touch-icon.png` are the same drawing. The name next to it (`Wordmark.tsx`) is Shrikhand as outlines, with "ziz" in the accent color.
- Speed on phones: nothing may freeze the page. `Stage.build()` builds the room in steps, `warmUp()` (`warm.ts`) compiles every shader and uploads every texture before the first frame, so things that show up later must already be in the scene. The laptop's film uses the same shaders as the page (see `screen.ts`). Below 768px the film is smaller and slower, shadows are drawn every other frame, and the room holds still when only a strip of it is in view.
- Animation: nothing fades in on scroll or load. Motion belongs to the 3D character and to drawers sliding open on hover, and stays behind `prefers-reduced-motion`. Don't hide content with JS-driven initial `opacity: 0`.
- Contact form (`app/components/ContactForm.tsx`): React Hook Form + Yup, sent with `emailjs.send`. The EmailJS template variables are `name`, `email` and `message`; the IDs are public by design.

## Content Workflow

When you update a case study, job title, skills list, experience entry or domain list, make the same change everywhere it appears:

- the site: `app/data/*` and any route copy in `app/routes/*` that repeats it (the home, about and experience pages restate the summary and domain list)
- the CV: `public/Mohamed-Abdulaziz-CV.pdf`, then `python scripts/cv.py`
- LinkedIn: write a ready-to-paste draft of the affected sections

Finish by listing every file and surface you changed. Don't try to read LinkedIn automatically, because it blocks scraping. Ask the owner to paste in their current LinkedIn text instead.
