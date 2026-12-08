# Plan: Modernize portfolio (Vite + TypeScript) with auto-deploy to GitHub Pages

> Status: done. Merged to `main` in PR #1 (commit `570a8f2`, merge `e0a85bd`).

## Context
The portfolio (https://moabdalaziz1.github.io, repo `moabdalaziz1.github.io`) runs on Create React App 5, which is deprecated, and uses dependencies from 2022/23 (React 18, framer-motion 8, react-router 6, emailjs-com, Yup 0.32). The user wants it updated and moved to TypeScript.

**Answer to "does pushing update the live site?": No, not right now.** The live site is served from the `gh-pages` branch (last updated 2025-04-29 by `npm run deploy` → `gh-pages -d build`). Pushing to `main` only stores the source code. The repo's root has no `index.html`, so Pages cannot be serving `main`.
After this plan, every push to `main` builds and deploys automatically through GitHub Actions.

Decisions (confirmed with the user): Vite, auto-deploy on push, keep the same design and content but fix fragile code during the port.

## Work happens on a branch
Create a `modernize-vite-ts` branch. The live site stays untouched until the branch is merged and the Pages source is switched.

## Steps

### 1. Tooling swap (CRA → Vite + TS)
- Remove `react-scripts`, `gh-pages`, `web-vitals`, the unused `@testing-library/*` deps, the unused `react-router-dom`, and the `eslintConfig` block in package.json.
- Add the latest stable versions of `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`, ESLint flat config (`typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`), matching the `npm create vite@latest -- --template react-ts` scaffold.
- Upgrade runtime deps to the latest stable versions: `react`/`react-dom`, `bootstrap` 5.3, `react-icons`, `formik`, `yup` (v1), `sass`, `typewriter-effect`. Replace `framer-motion` with `motion` (`import { motion, useScroll, useSpring } from "motion/react"`). Replace `emailjs-com` with `@emailjs/browser`.
- New scripts: `dev` (vite), `build` (`tsc -b && vite build`), `preview`, `lint`, `typecheck` (`tsc -b --noEmit`).
- Add `vite.config.ts` (react plugin, `base: '/'` because this is a user site), `tsconfig.json` / `tsconfig.app.json` / `tsconfig.node.json` with `strict: true`, and `src/vite-env.d.ts` (`/// <reference types="vite/client" />` covers `.png/.PNG/.jpg/.webp/.pdf` imports; add a `*.PNG` module declaration if the uppercase extension isn't covered).
- Move `public/index.html` → root `index.html`: replace `%PUBLIC_URL%/` with the absolute `https://moabdalaziz1.github.io/` for OG/Twitter/JSON-LD URLs and `/` for the favicon. Add `<div id="root"></div><script type="module" src="/src/main.tsx"></script>`. Keep all SEO meta, including the google-site-verification tag.
- Run `git rm -r --cached build` and stop ignoring `package-lock.json` (CI needs it for `npm ci`). Add `dist/` to `.gitignore`.

### 2. TypeScript conversion
- `src/index.js` → `src/main.tsx`. Drop the `bootstrap.bundle.min` JS import, because no component uses Bootstrap JS (no `data-bs-*`). Keep the CSS import.
- Rename every `.jsx` → `.tsx` and `.js` → `.ts` under `src/components`, `src/sections`, `src/data`, `src/Contexts`. Keep the folder-per-component and barrel `index.ts` pattern.
- Add `src/types.ts` with the data shapes: `Project` (id, title, coverImg, usedSkills, for, date, pageLink, githubRepoLink), `Certificate`, `Skill` (icon is a `ReactNode`/`IconType`), `SocialLink`, `NavItem`. Type each `src/data/*` array with these.
- Contexts (`src/Contexts/Context.ts`): type `LoadMoreContext` as `{ next: {certificates:number; projects:number}; setNext: Dispatch<SetStateAction<…>> }` and `AnimateContext` with motion prop types. Add small `useLoadMore()` / `useAnimate()` hooks that throw when used outside the provider, so consumers don't need `!` or `undefined` checks. Use them in `Portfolio`, `Certificates`, `Project`, `Certificate`, `AboutMe`.
- Type component props (`{ item: Project }`, `{ handleClick: (e: MouseEvent<HTMLUListElement | HTMLAnchorElement>) => void }`, etc.).

### 3. Fixes made during the port (no visual change)
- **Navbar** (`src/components/Navbar/Navbar.tsx`): it currently runs `document.querySelectorAll` during render and toggles classes by hand. Replace this with an `activeId` state, computed in a scroll listener added once (`useEffect` with `[]`), and pass it down so `ListItem` sets the `active` class. Track `isDesktop` through a `resize` listener / `matchMedia('(min-width: 768px)')` instead of reading `window.innerWidth` once at render.
- **UpButton**: it adds a new scroll listener on every render. Move the listener into `useEffect` with cleanup.
- **Form**: use `@emailjs/browser` `sendForm(service, template, form, { publicKey })`, await it, show "sent" only on success, and show an error message otherwise. Remove the fake `setTimeout`. Type the `useRef<HTMLFormElement>(null)`. The EmailJS IDs stay in code: the public key is meant to be public, and the site can't keep secrets anyway.
- **App**: the loader `setTimeout` gets a cleanup.
- **SCSS**: change `@import` to `@use '../../variables' as *;` / `@use '../../mixins' as *;`, because Sass `@import` is deprecated and warns in current Sass.

### 4. Auto-deploy workflow
Add `.github/workflows/deploy.yml`:
- Trigger: `push` to `main` + `workflow_dispatch`.
- Job `build`: `actions/checkout`, `actions/setup-node` (Node 22, npm cache), `npm ci`, `npm run lint`, `npm run build`, `actions/configure-pages`, `actions/upload-pages-artifact` (path `dist`).
- Job `deploy`: `needs: build`, `permissions: pages: write, id-token: write`, `environment: github-pages`, `actions/deploy-pages`.
- Add `concurrency: { group: pages, cancel-in-progress: false }`.

**One manual step for the user after merging:** GitHub → repo Settings → Pages → Build and deployment → Source: **GitHub Actions**. Until then the old `gh-pages` branch keeps serving the current site. The `gh-pages` branch can be deleted once the Actions deploy has been confirmed working.

### 5. Docs
Update `CLAUDE.md` with the new commands, the TS layout, and the deploy flow. Replace the CRA boilerplate `README.md` with a short project README (dev/build/deploy).

## Verification
1. `npm run typecheck` and `npm run lint`: no errors.
2. `npm run build` succeeds, and `npm run preview` serves `dist/` locally. Compare it in a browser with the live site: loader, scroll progress bar, navbar active-link highlighting on scroll and on click, mobile sidebar (resize the window below 768px, which also checks the resize fix), "load more" on certificates and projects, the CV download link, Typewriter, the up button, and contact form validation messages.
3. Send one test message through the contact form from the preview and confirm it arrives in EmailJS.
4. Check that `dist/index.html` contains the OG tags, the absolute og-image URL, and the google-site-verification meta tag.
5. After merging and switching the Pages source: the Actions run finishes green, https://moabdalaziz1.github.io serves the new build (hard refresh), and a small follow-up commit to `main` shows up live within a few minutes. This confirms pushing now updates the site.
