---
name: ship-site
description: Check, commit, push, open a PR and verify the live GitHub Pages deploy of this portfolio
---
1. Run `npm run lint`, `npm run typecheck` and `npm run build`, the same checks as `.github/workflows/deploy.yml`. Fix any errors before going on.
2. Show `git status` and `git diff --stat`. Write a commit message in this repo's style: a plain sentence for the subject (no `feat:` prefix), then a short body that says why. End it with the attribution line from the system reminder.
3. Commit and push the current branch.
4. If not on `main`, run `gh pr create --fill`. If gh is missing or not signed in, print the compare URL (`https://github.com/moabdalaziz1/moabdalaziz1.github.io/compare/<branch>?expand=1`) and stop: the site only deploys from `main`.
5. On `main`, wait for the deploy workflow (`gh run watch` if gh works; otherwise poll the live site for a few minutes). Then curl https://moabdalaziz1.github.io and the changed pages, and confirm the new text is there. Remember the trailing slash on page URLs, for example `/work/`.
