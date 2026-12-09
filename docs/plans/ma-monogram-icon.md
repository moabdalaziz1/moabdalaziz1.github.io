# New "MA" monogram icon for favicon and header

## Context
The browser tab still uses the old icon from the first portfolio: `public/favicon.svg`, a navy square with an Arial "Z". The header logo is the text "MA" on an indigo square (`app/components/Header.tsx`). The two don't match, and neither looks designed. The goal is one professional, simple, high-quality mark used everywhere. The owner chose an **MA monogram**: M and A drawn as one geometric line, where the M's last stroke becomes the A, in white on an indigo→cyan gradient tile.

## Design
- 64×64 `viewBox`, a rounded-square tile (`rx≈14`), and a linear gradient from top-left to bottom-right in the site accents: `#4F55E0` (light accent) → `#22D3EE` (dark accent-2). A brand mark stays the same in both themes, so fixed hex colors are fine here.
- The monogram is one white `<path>` with a stroke of about 6, `stroke-linecap="round"` and `stroke-linejoin="round"`, with no fill and no `<text>`, so it renders the same everywhere without fonts. Rough geometry: the M's left stem rises, a diagonal falls to a valley, rises to a shared apex, and the M's second diagonal carries on down as the A's left leg. The A's right leg drops from the apex, and a short crossbar finishes the A. Optical balance: centered with about 12px padding, readable at 16px.
- Iterate: render to PNG at 16, 32 and 180px, view the images, and adjust the coordinates until it reads cleanly as "MA" at 16px.

## Changes
1. **`app/components/Logo.tsx`** (new): a `Logo` component that renders the inline SVG (tile + path). It takes a `className`, and `useId()` gives the gradient a unique id. It is `aria-hidden`, because the header link already has an `aria-label`.
2. **`public/favicon.svg`**: overwrite it with the same SVG, standalone.
3. **PNG fallbacks**: render `public/apple-touch-icon.png` (180×180, square tile without rounding, since iOS rounds it) and `public/favicon-32.png` with a one-off `npx @resvg/resvg-js-cli` run (or a scratchpad script) outside the project, so no new dependency is added.
4. **`app/root.tsx`** `links`: keep the SVG icon, then add `{ rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' }` and `{ rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }`.
5. **`app/components/Header.tsx`**: replace the "MA" text `<span>` with `<Logo className="h-9 w-9 ... shadow / group-hover:rotate-[-6deg]" />`, keeping the existing hover tilt and accent glow.
6. **`app/data/site.ts`**: remove `shortName`, which is no longer used.

## Out of scope
`public/og-image.png`, the social-share preview, is a screenshot of the *old* site and still says "Front-End Developer". It should be replaced, but that's a separate task.

## Verification
- View the rendered PNGs (16/32/180) to check how the mark looks.
- `npm run lint`, `npm run typecheck` and `npm run build` pass.
- `npm run dev`: the header logo looks right in dark and light themes and tilts on hover, and the tab shows the new favicon (hard refresh).
