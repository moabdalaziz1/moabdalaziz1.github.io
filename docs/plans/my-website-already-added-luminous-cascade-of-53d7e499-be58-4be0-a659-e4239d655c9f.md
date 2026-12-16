# Move the Search Console property from the work account to the personal account

## Context

The site `https://moabdalaziz1.github.io/` is verified in Google Search Console (GSC) under the owner's work Google account, through the meta tag in [app/root.tsx:40](../../app/root.tsx#L40) (`google-site-verification` = `Yq2aw…96g`). The owner wants the personal account to own it and the work account removed.

Note: which account owns the property has **no effect on Google's index or ranking**. Moving it will not refresh stale results on its own. What does help is a verified owner (any account) submitting the sitemap, asking Google to re-index the pages, and using the outdated-content tool. Those are steps 4–5 below.

Search Console data belongs to the property, not to the account, so the personal account sees the full history once it is verified. There's no need to delete and re-add anything to keep the data.

A github.io site can't use DNS (domain property) verification, and every verification token is tied to one account. So the personal account needs its own meta tag token, which means one code change and one deploy.

## Steps

### 1. Owner, in the personal Google account (manual)
✅ Done. Personal token: `4oSE9mxxkXHGYjy9SAALNQSvxLxqot8zvRt9lIhTUOY`. Leave the GSC Verify dialog open (or come back to it later); don't click Verify until step 3.

### 2. Claude: swap the verification token (code)
- [app/root.tsx:40](../../app/root.tsx#L40): change `content="Yq2awWSSlHJz0XaEge9YirVuxAA-TcV1ttwe4EZE96g"` to `content="4oSE9mxxkXHGYjy9SAALNQSvxLxqot8zvRt9lIhTUOY"`. Remove the work token entirely, so the work account loses verification automatically.
- No other files need to change. CLAUDE.md mentions the meta tag but not the token value.
- Ship using the `ship-site` skill: lint, typecheck, build, check that `build/client/index.html` contains the new token, then commit, push/PR, and confirm the live page serves it (`curl -s https://moabdalaziz1.github.io/ | grep google-site-verification`).

### 3. Owner, in the personal account: verify (manual)
Once the live page shows the new tag, click **Verify** in GSC.

### 4. Owner, in the personal account: refresh the index (manual)
- Sitemaps → submit `https://moabdalaziz1.github.io/sitemap.xml` (written by `buildEnd` in `react-router.config.ts`).
- URL Inspection → run **Request indexing** for `/` and each main page (about, experience, work, contact, plus the `/work/<slug>` pages).
- If results show old titles or snippets for pages that no longer exist or have changed: use Google's **Refresh Outdated Content** tool (search.google.com/search-console/remove-outdated-content), or GSC → Removals for URLs that should be dropped.
- Re-crawling usually takes a few days to a couple of weeks.

### 5. Owner, in the work account: remove access (manual)
- GSC → the property → Settings → **Ownership verification** → unverify the work account's method (it fails anyway once the tag is gone). Then Settings → **Users and permissions**: remove any remaining work users.
- Or simply: property selector → **Remove property** in the work account. This only removes it from that account's view; the personal account's verification is unaffected.
- Do step 5 only after step 3 succeeds.

## Verification
- `npm run lint && npm run typecheck && npm run build` pass; `build/client/index.html` contains `4oSE9mxx…` and not `Yq2aw…`.
- The live site serves the new tag (curl check above).
- In the personal account, GSC shows "Ownership verified" and the sitemap status is "Success".
- In the personal account, Settings → Users and permissions lists no work account.
