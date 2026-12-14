# Consistent domain list: fintech, dining, logistics, e-learning

## Context
While comparing LinkedIn with the site and CV, the domain list turned out to differ from place to place:
- **CV summary and the site's Home and About pages:** "fintech, e-commerce and logistics". "e-commerce" doesn't describe any of the projects.
- **Experience page:** "fintech, logistics and e-learning". This leaves out Bing, your flagship app, which the site already labels "Food & dining".

You asked for the CV change and whether to add Bing's domain. **Yes: add it.** Bing is the project that best shows you leading an app from setup to release, so its domain belongs in the list. Everywhere will use one list: **fintech, dining, logistics, and e-learning**. It's "dining" rather than "food & dining" because the longer form doesn't fit the CV line without reflowing the paragraph.

## Changes
**Site:** replace the domain phrase in each of these places. The CV and the Uniparticle summary on the Experience page keep the comma before "and"; the Home, About and Experience page intros follow the site's style without it.
- `app/routes/home.tsx:80-81`: "…across fintech, e-commerce and logistics." becomes "…across fintech, dining, logistics and e-learning."
- `app/routes/about.tsx:31`: "…across fintech, e-commerce and logistics." becomes "…across fintech, dining, logistics and e-learning."
- `app/routes/experience.tsx:30`: "across fintech, logistics and e-learning" becomes "across fintech, dining, logistics and e-learning"
- `app/data/experience.ts:17` (the Uniparticle summary): the same change.

**CV** (`public/Mohamed-Abdulaziz-CV.pdf`): redraw only summary line 2. "e-commerce, and logistics. Focused on React Native, Expo, and TypeScript, with hands-on experience" becomes "dining, logistics, and e-learning. Focused on React Native, Expo, and TypeScript, with hands-on experience".
- The new text is about 23 pt longer. Line 2 currently ends about 34 pt before the right margin, so it still fits on one line and nothing else moves.
- Method: the same steps as before. Redact the line, redraw it with `insert_htmlbox` in Carlito at its original baseline (read from the span origin), then run `fixcmap.py`. Scripts run from `scratchpad/run` so the scratchpad's `inspect.py` doesn't get in the way.
- Check: still 2 pages, all other text unchanged, and a before/after crop.

**Word copy** (`Documents/Mohamed_Abdulaziz_Resume.docx`): the same text change in the summary paragraph, after taking a backup.

**LinkedIn (for you to paste):** the About text suggested earlier gets the same list, "fintech, dining, logistics, and e-learning".

## Verification
1. `npm run lint`, `npm run typecheck` and `npm run build`.
2. Search the app and the CV text for "e-commerce" and expect no matches.
3. Run the preview server with `check.cjs`.
4. Commit when you ask. Merging to `main` deploys the site.
