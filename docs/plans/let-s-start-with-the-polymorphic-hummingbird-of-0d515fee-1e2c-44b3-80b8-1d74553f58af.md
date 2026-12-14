# TEU Logistics case study

## Context
The TEU entry in `app/data/projects.ts` is mostly TODOs: the stack note, the problem, one owned bullet, the challenge and the outcome. The repo (`C:\Users\Ahmed Fahim\teu2-web`) gives enough to fill all of them, centred on the request-quote flow.

The case study keeps the short format used for Bing and SEVEN: about 250 visible words and a collapsed deep dive. It stays confidential and NDA-safe:
- No client, carrier or tracking-provider names.
- No pricing tiers or search limits.
- No API field names.

**Authorship from git.** You made 96 of the repo's 202 commits, between Sep 2024 and Jul 2025. Another developer scaffolded the quote form in Jul 2024 (the first API hook-up). Commit `6de6fc8` ("request-quotation-form done") is your rewrite of every step. Blame shows you wrote most of the Shipping step, the Cargo step and the port autocomplete. The Trucking and Other steps are mostly the other developer's. The copy therefore says **rebuilt/owned**, not "built from scratch".

## Changes: `app/data/projects.ts`, TEU entry only

**`summary`:** Container-shipping web portal. I owned its request-a-quote flow.

**`overview`:** TEU Logistics is a web portal for container shipping. Customers use it to search ship schedules, request freight quotes and track shipments. I owned the request-a-quote flow and built the schedules-to-quote hand-off, the dashboard and the shipment-tracking map.

**`period`:** add `'Sep 2024 – Jul 2025'`, if the `Project` type has the field, as Bing does.

**`stack`:** React, JavaScript, Redux Toolkit, React Router, React Hook Form, MUI, Axios, Google Maps, SCSS. Remove `stackNote`.

**`problem` (2 lines):**
1. Getting a freight quote means describing a whole shipment: ports, services, trucking, containers and cargo. One long form is hard to fill in, especially on a phone.
2. Customers usually start from a ship schedule they found, and they shouldn't have to type that information again.

**`role`:** Front-End Engineer at Uniparticle. I took over the quote form and rebuilt it, and built most of the customer-facing pages around it.

**`owned`, 5 one-liners.** The request-quote flow and the other pages get equal weight, as you asked.
- **Request a quote:** a multi-step form whose steps (3 or 4) depend on the services chosen, with port search that autocompletes from the server and loads more results as you scroll.
- **Schedules to quote:** picking a ship schedule pre-fills the quote, and going back restores the user's search.
- **Dashboard:** the customer's overview, with loading skeletons.
- **Search history:** past schedule searches the user can revisit.
- **Shipment-tracking map** (Google Maps): ports with confirmed and estimated dates, the sea and land route, and the vessel's current position.

**`challenge`:** "A form that changes shape"
- **Context:** Picking a trucking service adds a whole step, and picking insurance makes the invoice value required. Container details are a list of rows the user can add and remove.
- **Solution:**
  - Each step's state lives in the parent page and is shared through the router's outlet context, so each step has its own URL and the user can move back and forth without losing input.
  - The step list and the "x/4 steps" progress are worked out from the selected services.
  - Fields are enabled or required only when their service is selected. Container rows are flattened into the API's container list on submit, and empty optional fields are removed.

**`outcome` (1 sentence):** Customers can go from a ship schedule to a submitted quote request in a few steps on desktop or mobile, and get a request number at the end.

**`deepDive`** (eyebrow "Deep dive", title "Inside the portal"), 3 short groups, 2–3 bullets each, using the same pattern as SEVEN:
1. **Request-quote steps:**
   - Shipping: ports, services, and invoice value only when insurance is chosen.
   - Trucking: only when a trucking service is chosen.
   - Cargo: readiness date with no past dates, and container rows (type, count, weight).
   - Submit: a cleaned-up payload, a redirect to login when the session expires, and a success screen with the request number.
2. **Dashboard & search history:**
   - The dashboard summarises requests and shipments, with skeletons while loading.
   - Search history lists earlier schedule searches so the user can run them again.
3. **Shipment-tracking map:**
   - Route points are matched to port locations.
   - Tracking events are sorted to find the vessel's current position.
   - Sea and land legs are drawn as separate lines, and info windows show confirmed versus estimated dates.

I'll check the dashboard and history details against the repo files before writing them, so nothing is guessed.

**`overview`:** It also names the dashboard, search history and tracking map. The total stays at about 250 visible words, like Bing and SEVEN.

**Experience:** in the Uniparticle Web bullet in `app/data/experience.ts`, change "Built the responsive TEU Logistics web app with API integration." to "Rebuilt the multi-step request-a-quote flow for the TEU Logistics shipping portal and built its dashboard, search history and shipment-tracking map."

The CV is not changed in this step. Changing the CV line would be a separate, explicit request.

## Out of scope
OPD, the senior-level-work TODO in Experience, and pushing the branch.

## Verification
1. `npm run lint`, `npm run typecheck` and `npm run build`. The build's TODO warning count should drop by the 5 TEU TODOs.
2. Start the preview server and run `scratchpad/shots-tool/check.cjs`: no overflow and no console errors at 375, 500 and 1280 px, in both themes.
3. Screenshot `/work/teu-logistics` with the deep dive open and closed, then show you the diff before committing.
