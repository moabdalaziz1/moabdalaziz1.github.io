
export type Platform = 'mobile' | 'web';
export type ProjectKind = 'company' | 'freelance';

export interface Project {
  slug: string;
  title: string;
  platform: Platform;
  kind: ProjectKind;
  /** e.g. "Fintech", shown as a label on cards */
  domain?: string;
  company?: string;
  role: string;
  period?: string;
  summary: string;
  overview: string;
  highlights: { title: string; body: string }[];
  stack: string[];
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
    slug: 'seven-consumer-app',
    title: 'SEVEN Consumer App',
    platform: 'mobile',
    kind: 'company',
    domain: 'Fintech',
    company: 'Uniparticle',
    role: 'Front-End Engineer',
    period: 'Jul 2024 – Present',
    summary:
      'Customer-facing fintech app serving 1M+ users, built with React Native, Expo and TypeScript.',
    overview:
      'SEVEN is a consumer fintech app used by more than a million people. I develop and maintain customer-facing features across the app — from payment flows to analytics, security hardening and the Android release pipeline.',
    highlights: [
      {
        title: 'Partial payments & disbursements',
        body: 'Implemented editable repayment amounts with validation and payment statuses, plus wallet, bank-account and card flows for disbursements.',
      },
      {
        title: 'Analytics & attribution',
        body: 'Integrated Mixpanel to track user events across multiple flows to support user-behavior analysis, and implemented Branch.io deep linking for navigation and attribution.',
      },
      {
        title: 'Mobile security',
        body: 'Shipped security improvements covering native threat detection, certificate pinning and Android Keystore token encryption.',
      },
      {
        title: 'Platform compatibility',
        body: 'Delivered Android 16 KB page-size compatibility updates and fixed iOS screenshot-protection crashes by replacing the affected integration.',
      },
      {
        title: 'Build & delivery',
        body: 'Worked on Azure DevOps Android builds and Firebase App Distribution pipelines with Fastlane, troubleshooting build timeouts and hosted-agent resource limits.',
      },
    ],
    stack: [
      'React Native',
      'Expo',
      'TypeScript',
      'Mixpanel',
      'Branch.io',
      'Azure DevOps',
      'Fastlane',
      'Firebase App Distribution',
    ],
    featured: true,
    confidential: true,
    palette: ['#7C83FF', '#22D3EE'],
  },
  {
    slug: 'bing',
    title: 'Bing',
    platform: 'mobile',
    kind: 'company',
    company: 'Uniparticle',
    role: 'Front-End Engineer',
    summary:
      'Cross-platform mobile app built with React Native and Expo and shipped to the App Store and Google Play.',
    overview:
      'Bing is a mobile app I developed for iOS and Android with React Native and Expo, and took from development through to public release on both stores.',
    highlights: [
      {
        title: 'One codebase, two platforms',
        body: 'Built the app for iOS and Android with React Native and Expo.',
      },
      {
        title: 'Store releases',
        body: 'Managed development through App Store and Google Play release.',
      },
    ],
    stack: ['React Native', 'Expo', 'iOS', 'Android'],
    featured: true,
    confidential: true,
    palette: ['#A78BFA', '#F472B6'],
  },
  {
    slug: 'teu-logistics',
    title: 'TEU Logistics',
    platform: 'web',
    kind: 'company',
    domain: 'Logistics',
    company: 'Uniparticle',
    role: 'Front-End Engineer',
    summary: 'Responsive logistics web app integrated with the company’s APIs.',
    overview:
      'TEU Logistics is a web application for the logistics domain. I built its responsive front end and integrated it with the backend APIs.',
    highlights: [
      {
        title: 'Responsive web app',
        body: 'Built the responsive interface so the app works across desktop, tablet and mobile.',
      },
      {
        title: 'API integration',
        body: 'Connected the front end to the backend APIs that power the app’s data.',
      },
    ],
    stack: ['REST APIs', 'Responsive UI'],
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
    summary: 'Vue.js e-learning platform — feature enhancements and a redesigned Learner Dashboard.',
    overview:
      'OPD is an e-learning platform built with Vue.js. I enhanced the platform and redesigned its Learner Dashboard.',
    highlights: [
      {
        title: 'Learner Dashboard redesign',
        body: 'Redesigned the dashboard learners use to follow their courses and progress.',
      },
      {
        title: 'Platform enhancements',
        body: 'Delivered enhancements across the existing Vue.js platform.',
      },
    ],
    stack: ['Vue.js'],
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
