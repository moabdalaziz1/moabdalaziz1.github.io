# ZIZU — Portfolio

Personal portfolio of Mohamed Abdalaziz, live at **https://moabdalaziz1.github.io**.

Built with React, TypeScript, Vite, SCSS + Bootstrap, and Motion for animations.

## Development

Requires Node.js 22+.

```bash
npm install
npm run dev        # local dev server at http://localhost:5173
npm run build      # type-check and build into dist/
npm run preview    # serve the production build locally
npm run lint       # ESLint
npm run typecheck  # TypeScript only
```

## Updating content

Projects, certificates, skills and social links live in `src/data/`. Add an entry to the right file (and its image under `src/assets/images/`); the components pick it up automatically.

## Deployment

Every push to `main` is built and published to GitHub Pages by `.github/workflows/deploy.yml`. Check progress in the repository's **Actions** tab; the site updates a minute or two after the run turns green.

This requires **Settings → Pages → Build and deployment → Source** to be set to **GitHub Actions**.
