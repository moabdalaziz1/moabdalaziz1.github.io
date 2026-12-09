# Plan: Premium multi-page redesign of the portfolio, content from the updated CV

## Context
The Vite + TypeScript migration is merged (PR #1 → `main` @ `e0a85bd`) and auto-deploys to GitHub Pages. The site's content and look are from 2022–23 and present Mohamed as a junior web developer: 2021 practice landing pages, Bootstrap styling, and a single scrolling page. The updated CV (`src/assets/CV.pdf`, modified and not yet committed) shows his current profile instead:
- Front-End Engineer, 3+ years, focused on **React Native / Expo / TypeScript**.
- **Uniparticle (Jul 2024 – now)**: SEVEN Consumer App (1M+ users, fintech payments, Mixpanel, Branch.io, security hardening, Android 16 KB), the Bing app shipped to the App Store and Google Play, CI/CD with Azure DevOps, Fastlane and Firebase App Distribution, the TEU Logistics web app, and a redesign of the Vue.js OPD e-learning platform.
- **Upwork freelance (Mar 2023 – Aug 2024)**, education, certifications, languages, and grouped skills.

Goal: a professional, premium site that presents him as a mobile and web engineer, split into real pages that recruiters can link to directly.

User decisions:
- Look: **Midnight + Indigo**, dark by default with a light toggle.
- Pages: **Home, Work (+ a detail page per project), Experience, About, Contact**.
- Company projects: **text-only case studies**, because of NDA (no screenshots or store links).
- Identity: **use the CV's name and LinkedIn URL; show only GitHub, LinkedIn and email**. The phone number stays off the site.

Work happens on a new branch, `redesign-multipage`. The live site changes only when that branch is merged.

## Step 0: Keep plans inside the project (user request)
- Add `"plansDirectory": "docs/plans"` to the project's `.claude/settings.json`, creating the file if it doesn't exist. From then on, Claude Code writes plan files to `docs/plans/` in this repo instead of `~/.claude/plans/`.
- Copy this plan to `docs/plans/redesign-multipage.md` and commit it with the redesign. Copy the earlier Vite + TypeScript migration plan to `docs/plans/vite-typescript-migration.md` for the record.
- `docs/` sits outside the app source, so the build doesn't pick it up and it is never deployed.

## Design system
| Token | Dark (default) | Light |
|---|---|---|
| bg | `#0B0D17` | `#F7F8FC` |
| surface (cards) | `#141826` | `#FFFFFF` |
| border | `#232838` | `#E3E6EF` |
| text / muted | `#E8EAF2` / `#9097AD` | `#0E1124` / `#5A6078` |
| accent | `#7C83FF` (indigo) | `#4F55E0` |
| accent-2 | `#22D3EE` (cyan, tags/details) | `#0891B2` |

- Fonts: **Space Grotesk** for headings and **Inter** for body text, self-hosted through `@fontsource-variable/*` (no request to Google Fonts).
- Feel: lots of whitespace, a 1200px max-width container, 1px hairline borders, 16px card radius, a soft indigo radial glow behind the hero, and a subtle grain/grid background. Cards lift slightly on hover.
- Motion (`motion/react`, already installed): short fade-and-rise reveals and page transitions only. All of it is turned off under `prefers-reduced-motion`. **The 2-second loader screen is removed**, because it delays every visit.
- The theme toggle stores the choice in `localStorage`. An inline script in `<head>` applies it before first paint, so the page doesn't flash the wrong theme.

## Tech changes
- **Styling: Tailwind CSS v4** (`tailwindcss` + `@tailwindcss/vite`) with the tokens above in `@theme` in `app/app.css`. Remove Bootstrap, `sass`, every `.scss` file, `_variables.scss` and `_mixins.scss`. Dark mode uses `@custom-variant dark (&:where(.dark, .dark *))`.
- **Routing: React Router v7 in framework mode with static prerendering** (`@react-router/dev`, `react-router.config.ts` with `ssr: false` and `prerender`). Every page, including each `/work/:slug`, is generated as its own HTML file. This means GitHub Pages serves real pages with their own title and meta tags, and works without the usual single-page-app 404 hack.
  - Structure: `app/root.tsx` (html shell, theme script, nav, footer), `app/routes.ts`, and `app/routes/{home,work,work-detail,experience,about,contact,not-found}.tsx`. Each route exports `meta` (title, description, OG tags).
  - `prerender()` returns the static paths plus one `/work/<slug>` per project from `app/data/projects.ts`.
  - A catch-all `*` route renders a styled 404 page. A postbuild step copies the prerendered 404 HTML to `404.html`; check the exact output filename during implementation.
  - The build output moves from `dist/` to `build/client/`. Update `.github/workflows/deploy.yml` (`upload-pages-artifact` path) and `.gitignore` to match.
- **Contact form:** switch Formik to **React Hook Form + Yup resolver**, which is the stack listed on his CV. Keep `@emailjs/browser` and the same service, template and key IDs, plus the sent/failed states already in `src/components/Form/Form.tsx`.
- **Remove** `formik`, `typewriter-effect` and `react-icons/fa` brand icons that are no longer used. Keep `react-icons` for tech and brand logos (`si`).
- **CV:** move it to `public/Mohamed-Abdulaziz-CV.pdf`, so it has a stable public link (`/Mohamed-Abdulaziz-CV.pdf`) for the Download CV buttons and for recruiters.
- **SEO:** add `public/sitemap.xml` listing every route and point `robots.txt` at it. Update the JSON-LD `Person`: name "Mohamed Abdulaziz", jobTitle "Front-End Engineer", and `sameAs` set to GitHub plus the CV's LinkedIn URL. Keep the google-site-verification meta tag in `root.tsx`.

## Pages & content (taken only from the CV; no invented metrics)
**Shared layout**
- Sticky, slightly translucent header: "MA" monogram, nav links (Work · Experience · About · Contact), theme toggle, and a "Download CV" button. On mobile, a full-screen sheet menu.
- Footer: email, GitHub, LinkedIn, © year.

**`/` Home**
- Hero: "Mohamed Abdulaziz" plus the headline *"Front-End Engineer building mobile & web apps used by 1M+ people."* A one-line summary from the CV (React Native, Expo, TypeScript; fintech, e-commerce, logistics). Buttons: **View work** and **Download CV**.
- Stats row: **3+ years** · **1M+ users** (SEVEN) · **iOS & Android** releases shipped · **4** company products.
- Featured work: three cards (SEVEN Consumer App, Bing, TEU Logistics) linking to their case studies.
- Experience teaser: the current role at Uniparticle, linking to `/experience`.
- Tech strip with logos (React Native, Expo, TypeScript, React, Next.js, Vue).
- Closing call to action: "Let's build something", linking to `/contact`.

**`/work`**
- Filter chips: All · Mobile · Web · Freelance · Personal. Cards in a grid.
- Company case studies (text-only, with a placeholder visual):
  - **SEVEN Consumer App** (Mobile, fintech): partial payments and disbursements, wallet, bank and card flows, Mixpanel, Branch.io, security hardening (threat detection, certificate pinning, Keystore), Android 16 KB, iOS screenshot-protection fix. Stack: React Native, Expo, TS.
  - **Bing** (Mobile): built and shipped to the App Store and Google Play, with release management.
  - **TEU Logistics** (Web): responsive web app with API integration.
  - **OPD e-learning** (Web, Vue.js): enhancements and a Learner Dashboard redesign.
  - **Mobile CI/CD**: Azure DevOps, Fastlane and Firebase App Distribution pipelines. This could be a card or folded into SEVEN; decide when writing the copy.
- Freelance: AR landing page (Upwork client).
- Personal: Flight Booking, Prayer Times, Modern Bank, with existing screenshots, live demos and repos.
- The 2021 Hsoub practice pages (company, e-commerce, youtuby, LP agency, LP mobile app, LP product) go into a collapsed "Early work (2021)" list. Their screenshots stay out of the main grid so the grid looks current.

**`/work/:slug` case study template**
- Title, a one-line summary, and a meta row (company · role · period · platform).
- Visual: real screenshot if there is one, otherwise a styled placeholder with a gradient, monogram and device-frame outline.
- Sections: "Overview", "What I built" (CV bullets expanded into short paragraphs), "Tech stack" (chips), and links (only for personal projects).
- Previous/next project links at the bottom.
- `Project` type: `slug`, `category`, `company?`, `period`, `summary`, `highlights[]`, `stack[]`, `image?`, `demoUrl?`, `repoUrl?`, `featured?`, `confidential?`.

**`/experience`** vertical timeline
- Uniparticle (Jul 2024 – Present), all CV bullets grouped as Product features · Analytics & growth · Security · Releases & CI/CD · Web, with links to the matching case studies.
- Upwork Freelance (Mar 2023 – Aug 2024).
- Education: CS (IT), Kafr Elsheikh, 2022.

**`/about`**
- Photo (existing `zizu1.jpeg`/`zizu2.jpg`) and a short professional bio from the CV summary. "Years of experience" is calculated from Jul 2022 rather than hard-coded.
- Skills grouped exactly as on the CV: Mobile · Web · Data & forms · Tools & delivery · Testing · AI-assisted development.
- Certifications: the existing four, reusing the images in `src/assets/images/certificates/` and their credential links.
- Languages: Arabic (native), English (professional).
- Download CV button.

**`/contact`**
- Short intro, the form (name, email, message), and the email address as a `mailto:` link, plus GitHub and LinkedIn. No phone number.

## Files
- New: `app/` (root, routes, components, data, `app.css`), `react-router.config.ts`, `public/sitemap.xml`, `public/Mohamed-Abdulaziz-CV.pdf`.
- Rewritten data (from CV): `app/data/{projects,experience,skills,certificates,site}.ts`. `site.ts` holds the name, title, email, socials and résumé path in one place.
- Reused assets: `src/assets/images/**` (moved to `app/assets/`), the EmailJS IDs and sent/failed states from `src/components/Form/Form.tsx`, and the certificate data from `src/data/certificatesData.ts`.
- Removed: `src/` (after moving its content), `index.html` (replaced by `app/root.tsx`), all SCSS, Bootstrap, and the old `vite.config.ts` contents (now the React Router + Tailwind plugins).
- Updated: `.github/workflows/deploy.yml` (artifact path `build/client`), `package.json` scripts (`dev: react-router dev`, `build: react-router build`, `typecheck: react-router typegen && tsc`), `tsconfig*`, `eslint.config.js`, `.gitignore`, `README.md`, `CLAUDE.md`.

## Verification
1. `npm run typecheck`, `npm run lint` and `npm run build` pass. `build/client/` contains `index.html`, `work/index.html`, `work/<slug>/index.html` for every project, `experience/`, `about/`, `contact/`, `404.html`, the sitemap and the CV PDF.
2. Each generated HTML file has its own `<title>`, description and OG tags.
3. `npx serve build/client` (or `vite preview`) in a browser:
   - Every nav link works, and opening a deep URL like `/work/seven-consumer-app` directly loads correctly.
   - An unknown URL shows the 404 page.
   - The theme toggle works, persists after reload, and doesn't flash on load.
   - The mobile menu works at 375px.
   - Work filters work.
   - Download CV downloads the new PDF.
   - The contact form validates and sends a real test email.
4. Check reduced motion (OS setting) and keyboard navigation (visible focus rings, menu closes with Esc).
5. Lighthouse on the home page: aim for 90+ in performance, accessibility, best practices and SEO.
6. After merging to `main`: the Actions deploy is green, and https://moabdalaziz1.github.io plus a deep link both load.

## Notes for the user
- Case-study text is written only from CV facts. Mohamed should review the copy for the company projects (SEVEN, Bing, TEU, OPD) to confirm it's all fine to say publicly.
- The Netlify deploy previews on this repo will still fail (Node 18, wrong output folder). Disconnecting Netlify from this repo is still the recommendation.

## Implementation notes (where the build differs from the plan)
- **Animations:** the `motion` package was removed. JS-driven reveals shipped `opacity: 0` in the prerendered HTML and stayed invisible for reduced-motion users after hydration. Above-the-fold content now uses a CSS `animate-rise` utility. `<Reveal>` uses IntersectionObserver and only hides content under `html.js` when motion is allowed.
- **Project screenshots:** these live in `public/projects/` and are referenced as string paths, because `react-router.config.ts` imports `projects.ts` at build time and can't load image imports.
- **Sitemap:** it's generated in `buildEnd` from the same page list, not kept as a static file.
- **Mobile CI/CD:** it's folded into the SEVEN case study and the Experience page, not a separate card.
- **"Years of experience":** counted from Mar 2023 (first role, Upwork), matching the CV's "3+ years".
- **Contact form:** it uses `emailjs.send` with the form values (no form ref). The template variables are unchanged.
- **Content gaps to fill in later:** the CV doesn't name the TEU Logistics stack, or Bing's domain and dates, so those case studies stick to what the CV says.
