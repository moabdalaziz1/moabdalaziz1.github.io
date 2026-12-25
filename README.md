# Mohamed Abdulaziz — Portfolio

Personal portfolio, live at **https://moabdalaziz1.github.io**.

Built with React Router (framework mode, static prerendering), React, TypeScript and Tailwind CSS.

## Development

Requires Node.js 22+.

```bash
npm install
npm run dev        # dev server at http://localhost:5173
npm run build      # prerender every page into build/client/
npm run preview    # serve the production build locally
npm run lint       # ESLint
npm run typecheck  # route types + TypeScript
```

## Updating content

All content lives in `app/data/`:

| File | What's in it |
| --- | --- |
| `site.ts` | Name, title, email, social links, CV path, nav links |
| `projects.ts` | Projects and case studies (each one gets its own `/work/<slug>` page automatically) |
| `experience.ts` | Jobs, education, languages |
| `skills.ts` | Skill groups |
| `certificates.ts` | Certifications |

- **New project:** add an entry to `projects.ts`. Put its screenshot in `public/projects/` and set `image: '/projects/<file>'`. Leave `image` out for confidential work to get the styled placeholder instead.
- **New CV:** replace `public/Mohamed-Abdulaziz-CV.pdf`, keeping the file name. Then run `python scripts/cv.py` (it says at the top what it needs), which makes the pictures of it that the site shows. The build fails if you forget.

## Deployment

Every push to `main` is linted, type-checked, built and published to GitHub Pages by `.github/workflows/deploy.yml`. Check progress in the repository's **Actions** tab.

Requires **Settings → Pages → Build and deployment → Source** to be set to **GitHub Actions**.
