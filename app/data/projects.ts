
export type Platform = 'mobile' | 'web';
export type ProjectKind = 'company' | 'freelance';

/**
 * Any copy string that starts with "TODO:" is a placeholder for the owner to
 * fill in. It renders as a dashed callout (components/Copy.tsx) and the build
 * prints a warning while any remain, so they don't reach recruiters unnoticed.
 */
export interface CaseStudy {
  /** Problem or goal: paragraphs shown after the overview (often empty: the overview says it). */
  problem: string[];
  /** My role and what I owned. */
  role: string;
  owned: string[];
  /** One technical challenge and how it was solved. */
  challenge: { title: string; context: string[]; solution: string[] };
  outcome: string[];
  /** Optional detail, collapsed by default at the end of the case study. */
  deepDive?: {
    id: string;
    eyebrow: string;
    title: string;
    intro: string;
    groups: { title: string; points: string[] }[];
  };
}

export interface Project {
  slug: string;
  title: string;
  platform: Platform;
  kind: ProjectKind;
  /** e.g. "Fintech", shown as a label on cards */
  domain?: string;
  /** Short line under the summary on the case study (e.g. a name disambiguation). */
  note?: string;
  company?: string;
  role: string;
  period?: string;
  summary: string;
  overview: string;
  /** "What I built" cards, for projects without a case study (the case study lists this in `owned`). */
  highlights?: { title: string; body: string }[];
  stack: string[];
  /** Public links shown as buttons on the case study (store listings, product site). */
  links?: { label: string; href: string; kind: 'web' | 'app-store' | 'google-play' }[];
  /** Shown under the tech stack on the case study (e.g. a TODO for missing tools). */
  stackNote?: string;
  caseStudy?: CaseStudy;
  image?: string;
  demoUrl?: string;
  repoUrl?: string;
  featured?: boolean;
  /** Company work under NDA: no screenshots or public links. */
  confidential?: boolean;
  /** Two colors for the placeholder visual of confidential projects. */
  palette?: [string, string];
}

export const projects: Project[] = [
  {
    slug: 'bing',
    title: 'Bing',
    platform: 'mobile',
    kind: 'company',
    domain: 'Food & dining',
    company: 'Uniparticle',
    role: 'Front-End Engineer',
    period: 'Jul 2025 – Mar 2026',
    summary:
      'Restaurant discovery and table-booking app for iOS and Android, in Arabic and English. I led it from early setup to release on the App Store and Google Play.',
    note: 'Not Microsoft Bing: Bing (Bing Hub) is a restaurant discovery and reservation app in Egypt.',
    links: [
      { label: 'App Store', href: 'https://apps.apple.com/eg/app/bing/id6758341192', kind: 'app-store' },
      { label: 'Google Play', href: 'https://play.google.com/store/apps/details?id=com.binghub.bingapp', kind: 'google-play' },
      { label: 'Website', href: 'https://www.binghub.net/', kind: 'web' },
    ],
    overview:
      'Bing helps people in Egypt find restaurants nearby and book a table in a few taps, in Arabic or English. Booking a table is the core of the app, so the reservation flow had to be fast and reliable on both iOS and Android.',
    stack: [
      'React Native',
      'Expo',
      'TypeScript',
      'TanStack Query',
      'Expo Router',
      'Redux Toolkit',
      'React Hook Form',
      'i18n / RTL',
      'Firebase Cloud Messaging',
    ],
    caseStudy: {
      problem: [],
      role: 'Front-End Engineer at Uniparticle and the app’s lead developer. I joined at the initial setup, built nearly all of the features, and took the app to both stores.',
      owned: [
        'The reservation flow: branch, date and time, guests, then review, with live slot availability.',
        'Restaurant discovery: search with filters, restaurant pages with menus and reviews, offers and favourites.',
        'Arabic and English with full right-to-left support, plus sign-in with OTP and Face ID or Touch ID.',
        'App Store Connect and Google Play Console set up from scratch, with release signing and store releases.',
      ],
      challenge: {
        title: 'Keeping time slots accurate',
        context: [
          'Availability depends on the branch and the date, and it can change between loading the slots and confirming. A slot that looked free could already be taken.',
        ],
        solution: [
          'Loaded slots per branch and date with TanStack Query, and showed unavailable slots as disabled rather than hiding them.',
          'Re-checked the chosen slot with the server before the user could continue.',
          'Cleared the time when the date changes, opened on the current half of the day, and added “Notify me” for full slots.',
        ],
      },
      outcome: ['Bing is live on the App Store and Google Play in Egypt, in Arabic and English, and has had follow-up releases since launch.'],
      deepDive: {
        id: 'reservations',
        eyebrow: 'Core flow',
        title: 'How the reservation flow works',
        intro: 'A three-step booking flow with a shared Next button, then a review screen. Guests can browse freely and sign in when they start a booking.',
        groups: [
          {
            title: 'The steps',
            points: [
              'Branch (nearest first, with distance and travel time) → date (a 7-day strip or a 30-day calendar) → time (AM or PM, unavailable slots disabled) → guests (1–12 or a custom number) → review with the cancellation policy.',
            ],
          },
          {
            title: 'After booking',
            points: [
              'Bookings move from under review to approved, completed or cancelled. Customers see them in Upcoming and Past tabs, can cancel with a reason, and can rate a past visit.',
            ],
          },
          {
            title: 'Loading, empty and error states',
            points: [
              'Skeleton loaders, empty states and pull to refresh on every list, the server’s message when a request fails, and a return to sign-in when the session expires.',
            ],
          },
        ],
      },
    },
    featured: true,
    palette: ['#A78BFA', '#F472B6'],
  },
  {
    slug: 'seven-consumer-app',
    title: 'SEVEN Consumer App',
    platform: 'mobile',
    kind: 'company',
    domain: 'Fintech',
    company: 'Uniparticle',
    role: 'Front-End Engineer',
    period: 'May 2025 – Present',
    summary:
      'Customer-facing fintech app serving 1M+ users, built with React Native, Expo and TypeScript.',
    overview:
      'SEVEN is a consumer fintech app used by more than a million people. The goal was to keep shipping customer-facing features, like flexible repayments, new ways to receive money and better analytics, without putting money flows at risk.',
    stack: [
      'React Native',
      'Expo',
      'TypeScript',
      'TanStack Query',
      'Redux Toolkit',
      'React Hook Form',
      'Mixpanel',
      'Branch.io',
      'Azure DevOps',
      'Fastlane',
      'Firebase App Distribution',
    ],
    caseStudy: {
      problem: [],
      role: 'Front-End Engineer at Uniparticle, one of several engineers on the app since May 2025, working with a QA engineer who tests every change before release.',
      owned: [
        'Partial repayments: customers can pay part of what is due, with live validation, released behind a remote flag with the existing flow kept as a fallback.',
        'Disbursements to a mobile wallet, a bank account or a card.',
        'Mixpanel funnel tracking, and Branch.io deep linking and attribution.',
        'New-device OTP verification and OTP confirmation for purchases.',
        'An Azure DevOps pipeline that builds Android test builds with Fastlane and delivers them through Firebase App Distribution.',
      ],
      challenge: {
        title: 'An iOS 26 crash caused by screenshot protection',
        context: [
          'On iOS 26, the app’s screenshot protection sent the view hierarchy into endless recursion whenever the app went to the background. Customers returning to the app saw it restart from the splash screen.',
        ],
        solution: [
          'Traced the crash with lldb and documented the root cause.',
          'Replaced the iOS integration with an open-source library that protects the root view’s contents instead of the whole window.',
          'Made it work under React Native’s New Architecture by calling its native module directly and patching its podspec.',
        ],
      },
      outcome: [
        'These features shipped to more than a million users, and on iOS 26 the app no longer restarts when customers switch back to it, with screenshots still blocked.',
      ],
      deepDive: {
        id: 'payments',
        eyebrow: 'Deep dive',
        title: 'Partial repayments & disbursements',
        intro: 'Both flows move real money, so the work focused on validating input before it reaches the server and on releasing changes without disturbing the flow customers already use.',
        groups: [
          {
            title: 'Partial repayments',
            points: [
              'The amount is validated as the customer types. Paying less than the full amount asks for confirmation, and each instalment then shows what has been paid and what remains.',
            ],
          },
          {
            title: 'Choosing what to pay',
            points: ['The app limits which dues can be selected, and in what order, so every payment applies to a valid set of instalments.'],
          },
          {
            title: 'Releasing safely',
            points: [
              'The new journey runs alongside the existing one, with its own navigation and cached data. A remote flag decides which one each customer sees, so it can be turned on or rolled back without an app release.',
            ],
          },
          {
            title: 'Disbursements',
            points: ['Customers can send money to a mobile wallet, a bank account or a card. Each option can be switched on or off remotely.'],
          },
        ],
      },
    },
    featured: true,
    confidential: true,
    palette: ['#7C83FF', '#22D3EE'],
  },
  {
    slug: 'teu-logistics',
    title: 'TEU Logistics',
    platform: 'web',
    kind: 'company',
    domain: 'Logistics',
    company: 'Uniparticle',
    role: 'Front-End Engineer',
    period: 'Sep 2024 – Jul 2025',
    summary: 'Container-shipping web portal: request-a-quote flow, dashboard and shipment tracking.',
    overview:
      'TEU Logistics is a web portal for container shipping, where customers search ship schedules, request freight quotes and track their shipments.',
    stack: ['React', 'JavaScript', 'Redux Toolkit', 'React Router', 'React Hook Form', 'MUI', 'Axios', 'Google Maps', 'SCSS'],
    caseStudy: {
      problem: [
        'A freight quote needs a whole shipment described: ports, services, trucking, containers and cargo. As one long form, that is hard to fill in, especially on a phone.',
        'Customers usually start from a ship schedule they found, and once a quote is sent they need to follow it and the shipment that comes out of it.',
      ],
      role: 'Front-End Engineer at Uniparticle. I took over the request-a-quote form and rebuilt it, and built the customer pages around it.',
      owned: [
        'A multi-step quote form whose steps change with the services chosen, with port search that loads more results as you scroll.',
        'Starting a quote from a ship schedule: the form is pre-filled, and going back restores the earlier search.',
        'The dashboard, showing active shipments and requests, with loading skeletons and empty states.',
        'Search history, which reopens the schedule results behind an earlier search, sortable by price, departure and arrival.',
        'A shipment-tracking map built on Google Maps, showing ports, the route and the vessel’s current position.',
      ],
      challenge: {
        title: 'A form that changes shape',
        context: [
          'Choosing a trucking service adds a whole step, choosing insurance makes the invoice value required, and containers are rows the user adds and removes.',
        ],
        solution: [
          'Each step has its own URL, and its state lives in the parent page, so moving back and forth keeps every input.',
          'The list of steps and the progress bar are worked out from the selected services.',
          'Fields are enabled and required only when their service is selected, and on submit the container rows are turned into the list the API expects.',
        ],
      },
      outcome: [
        'Customers can go from a ship schedule to a submitted quote request in a few steps on desktop or mobile, then follow it from the dashboard.',
      ],
      deepDive: {
        id: 'portal',
        eyebrow: 'Deep dive',
        title: 'Inside the portal',
        intro: 'How the quote flow is laid out, and how the dashboard, search history and tracking map work.',
        groups: [
          {
            title: 'Quote: shipping & trucking',
            points: [
              'Ports, shipping line and services, with an invoice value only when insurance is chosen.',
              'A trucking step for origin and destination, shown only when a trucking service is selected.',
            ],
          },
          {
            title: 'Quote: cargo & submit',
            points: [
              'A readiness date that can’t be in the past, the commodity, a dangerous-cargo flag and container rows (type, count and weight).',
              'Submitting sends a cleaned-up request and ends on a screen with the request number.',
            ],
          },
          {
            title: 'Dashboard & search history',
            points: [
              'The dashboard shows active shipments and requests, with skeletons while data loads and clear empty states.',
              'Search history brings back the results of an earlier schedule search, so they can be compared again without a new search.',
            ],
          },
          {
            title: 'Shipment-tracking map',
            points: [
              'Tracking points are matched to port locations, and events are sorted to find where the vessel is now.',
              'Sea and land legs are drawn as separate lines, and each port shows its confirmed and estimated dates.',
            ],
          },
        ],
      },
    },
    featured: true,
    confidential: true,
    palette: ['#22D3EE', '#34D399'],
  },
  {
    slug: 'opd-e-learning',
    title: 'OPD E-Learning Platform',
    platform: 'web',
    kind: 'company',
    domain: 'E-learning',
    company: 'Uniparticle',
    role: 'Front-End Engineer',
    period: 'Dec 2024 – Feb 2025',
    summary: 'Nuxt and Vue.js e-learning platform: a redesigned Learner Dashboard and secure file uploads.',
    overview:
      'OPD is an e-learning platform built with Nuxt and Vue.js, in English and Arabic. I joined its existing codebase to add features and redesign the Learner Dashboard.',
    stack: ['Nuxt', 'Vue.js', 'Vuex', 'Vuetify', 'Axios', 'i18n'],
    caseStudy: {
      problem: [],
      role: 'Front-End Engineer at Uniparticle, working in an existing Nuxt and Vue.js codebase.',
      owned: [
        'The redesigned Learner Dashboard and a new All Courses page with sorting, connected to the backend APIs.',
        'Lesson features: media questions with selection limits, required questions and editable PDF text.',
        'A testimonials carousel, and fixes across lessons, discussions and certificates.',
      ],
      challenge: {
        title: 'Keeping cloud credentials out of the browser',
        context: ['File uploads used the AWS SDK directly in the front end, so the credentials shipped with the app.'],
        solution: [
          'The backend now issues a presigned URL for each file, and the browser uploads to it directly, with type and size checks and a progress bar.',
          'The AWS SDK was removed from the client.',
        ],
      },
      outcome: ['Learners get a redesigned dashboard and course catalogue, and file uploads no longer expose cloud credentials in the browser.'],
    },
    confidential: true,
    palette: ['#F5A524', '#F472B6'],
  },
  {
    slug: 'ar-landing-page',
    title: 'AR Landing Page',
    platform: 'web',
    kind: 'freelance',
    company: 'Upwork client',
    role: 'Freelance Front-End Engineer',
    period: 'May 2023',
    summary: 'Responsive marketing landing page built from a client design for an Upwork client.',
    overview:
      'A landing page delivered to an Upwork client: the design converted into a responsive, fast-loading page.',
    highlights: [
      {
        title: 'Design to code',
        body: 'Converted the client’s design into a responsive page with HTML, CSS and Bootstrap.',
      },
    ],
    stack: ['HTML', 'CSS', 'Bootstrap'],
    image: '/projects/bootstrap.png',
    demoUrl: 'https://bootstrap-website-11.netlify.app/',
    repoUrl: 'https://github.com/moabdalaziz1/Bootstrap-website',
  },
];

export const getProject = (slug: string | undefined) => projects.find((p) => p.slug === slug);
