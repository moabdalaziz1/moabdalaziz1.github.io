# Show only real work on the Work page

## Context
The Work page gives course and self-study projects the same weight as shipped products: three personal projects (Flight Booking, Prayer Times, Modern Bank) get full cards and case-study pages, and there is an "Early work (2021)" list of six Hsoub course projects. The owner finds these unimpressive. The page should show the actual work (4 company products + the AR Landing Page for an Upwork client) and mention practice projects in one line that links to GitHub.

## Changes

### `app/data/projects.ts`
- Delete the three `kind: 'personal'` entries (`flight-booking`, `prayer-times`, `modern-bank`).
- Delete the `earlyWork` export.
- Narrow `ProjectKind` to `'company' | 'freelance'`.

Removing the entries also drops their `/work/<slug>` prerendered pages and sitemap URLs automatically, through `react-router.config.ts`. Prev/next navigation in `work-detail.tsx` reads `projects`, so it adjusts too.

### `app/components/ProjectCard.tsx`
- Remove `personal` from `kindLabel` (required once the type narrows).

### `app/routes/work.tsx`
- Remove the `personal` filter chip.
- Replace the `<details>` "Early work" block with one short note below the grid, styled with existing tokens (`text-muted`, `hover:text-accent`), e.g.:
  > Outside work I build small practice projects to try new tools. They're on [GitHub](site.github).
  Import `site` from `../data/site` and use an icon such as `FiGithub`. Drop the now-unused `FiChevronDown` and `FiExternalLink` imports.
- Update the meta description: drop "plus freelance and personal projects" and say "plus freelance client work".
- Update the SectionHeading description: "...at work and for clients" instead of "...for clients, and on my own".

### `public/projects/`
- Delete the unused screenshots `flight-booking.png`, `prayer-time.png` and `bank.png`. Keep `bootstrap.png` for the AR page.

Certificates on the About page (Coursera/Hsoub) stay as they are; they are credentials, not projects.

## Verification
- `npm run lint`, `npm run typecheck` and `npm run build` all pass.
- The build has no `build/client/work/flight-booking` (or the other two), and `sitemap.xml` lists only 5 project URLs.
- `npm run dev`, then on /work: the filters are All · Mobile · Web · Company · Freelance with correct counts, 5 cards, and the GitHub note at the bottom. On the AR Landing Page detail page, prev/next wrap correctly.
