# Replace the "Senior-level work" TODO in Experience

## Context
The last TODO on the site is the "Senior-level work" group in `app/data/experience.ts`.

**Your answers:**
- Architecture decisions and documentation apply.
- There were no code reviews or mentoring, because you were usually the only mobile developer on SEVEN and Bing.
- If nothing applied, the group would be removed.

Two items do apply, so the group stays with a more accurate label. Working as the only mobile developer replaces "code reviews", which isn't mentioned.

**Evidence from git:**
- **Bing:** the base setup (Redux, React Query, Axios, Husky) was made by another developer in Jun 2025, so the copy does **not** claim you designed Bing's architecture.
- **SEVEN architecture:** your "Installments flow switcher" PRs (6305, 6430) run the new repayment journey alongside the old one behind a remote flag. You also moved the payment-method API calls to centralised endpoints.
- **SEVEN docs:**
  - `67200308`: CLAUDE.md, an 822-line HANDOFF.md (architecture and data flow, how to run and validate, decisions and constraints) and updates to project.md.
  - `87da4588`: `docs/android-release-security.md`.

## Change: `app/data/experience.ts`, the last Uniparticle group
Label: **"Ownership & engineering practice"** (replaces "Senior-level work"). Points:
1. Often the only mobile developer on SEVEN and Bing, owning features from implementation to release.
2. Designed SEVEN's new repayment journey to run alongside the existing one behind a remote flag, so it could be switched on or rolled back without an app release, and centralised the payment API endpoints.
3. Wrote SEVEN's architecture and handoff documentation (data flow, setup, validation and key decisions) and an Android release-security guide.

The group has no `projectSlug`, because it covers several projects. This removes the last TODO on the site.

**Not changed:** the CV and the case studies. Adding these points to the CV would be a separate request.

## Verification
1. `npm run lint`, `npm run typecheck` and `npm run build`. The build should print no TODO warnings at all.
2. Run the preview server with `check.cjs` (no overflow and no console errors in either theme), and screenshot `/experience`.
3. Show you the diff, then commit when you ask.
