# OPD case study (short)

## Context
The OPD entry in `app/data/projects.ts` still has 6 TODOs. You want it kept very short. Its main job is to show that you've worked with Vue.js and Nuxt.

**What the repo shows** (`C:\Users\Ahmed Fahim\de-opd-manager`):
- **Stack:** Nuxt 2, Vue 2, Vuex (`store/`), Vuetify, @nuxtjs/axios and @nuxtjs/i18n (English and Arabic).
- **Your commits:** 54 commits, from Dec 2024 to Feb 2025, on a codebase other developers started in 2021.
- **Learner Dashboard and All Courses pages** (`b82616b5`, `8ebcef76`, `4009ee42`): a new dashboard UI, an All Courses page with sorting, course cards and a testimonials carousel.
- **Lesson authoring and learner fixes:** media questions with selection limits, required questions, editable PDF text, video behaviour, certificate download, and discussion media.
- **Secure file uploads** (`93b48068`, `31184951`): the browser uploaded files with the AWS SDK and credentials shipped in the front end. You moved this to presigned URLs issued by the backend, with type and size checks and upload progress, and removed the AWS SDK from the client.

## Changes: `app/data/projects.ts`, OPD entry only
This is shorter than TEU: 3 owned bullets, a 2-bullet challenge, a one-sentence outcome and no deep dive.

- **`period`:** `'Dec 2024 – Feb 2025'`
- **`summary`:** Nuxt and Vue.js e-learning platform: a redesigned Learner Dashboard and secure file uploads.
- **`overview`:** OPD is an e-learning platform built with Nuxt and Vue.js, in English and Arabic. I joined an existing codebase to add features and redesign the Learner Dashboard.
- **`stack`:** Nuxt, Vue.js, Vuex, Vuetify, Axios, i18n
- **`problem`:** `[]`. The overview already says it.
- **`role`:** Front-End Engineer at Uniparticle, working in an existing Nuxt/Vue codebase.
- **`owned`:**
  - The redesigned Learner Dashboard and a new All Courses page with sorting, connected to the backend APIs.
  - Lesson features: media questions with selection limits, required questions and editable PDF text.
  - A testimonials carousel and fixes across lessons, discussions and certificates.
- **`challenge`:** "Keeping cloud credentials out of the browser"
  - **Context:** File uploads used the AWS SDK directly in the front end, so the credentials shipped with the app.
  - **Solution:** The backend now issues a presigned URL for each file, and the browser uploads to it directly with type and size checks and a progress bar. The AWS SDK was removed from the client.
- **`outcome`:** Learners get a redesigned dashboard and course catalogue, and file uploads no longer expose cloud credentials in the browser.- **Remove all 6 TODOs.**

No CV change: the CV's OPD bullet already says "Enhanced the Vue.js OPD e-learning platform and redesigned its Learner Dashboard." The Experience bullet stays the same.

## Verification
1. `npm run lint`, `npm run typecheck` and `npm run build`. The build should report 0 TODOs in `projects.ts`.
2. Run the preview server with `check.cjs` (no overflow and no console errors in either theme, at all widths), and screenshot `/work/opd-e-learning`.
3. Show you the diff, then commit when you ask.
