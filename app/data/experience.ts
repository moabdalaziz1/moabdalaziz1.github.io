export interface Role {
  company: string;
  title: string;
  period: string;
  location?: string;
  summary: string;
  groups: { label: string; points: string[]; projectSlug?: string }[];
  stack: string[];
}

export const roles: Role[] = [
  {
    company: 'Uniparticle',
    title: 'Front-End Engineer',
    period: 'Jul 2024 – Present',
    summary:
      'Building mobile and web products across fintech, dining, logistics and e-learning, with a focus on React Native, Expo and TypeScript.',
    groups: [
      {
        label: 'Product features',
        projectSlug: 'seven-consumer-app',
        points: [
          'Develop and maintain the SEVEN Consumer App, contributing customer-facing features to a product serving 1M+ users.',
          'Implemented partial payment and disbursement enhancements: editable repayment amounts, validation, payment statuses, and wallet, bank account and card flows.',
        ],
      },
      {
        label: 'Analytics & growth',
        points: [
          'Integrated Mixpanel to track user events across multiple flows, supporting user-behavior analysis.',
          'Implemented Branch.io deep linking for navigation and attribution.',
        ],
      },
      {
        label: 'Security & stability',
        points: [
          'Built new-device OTP verification and OTP confirmation for purchases, and tuned how the app responds to insecure and rooted devices.',
          'Fixed an iOS 26 crash caused by screenshot protection by replacing the affected integration, and rotated the SSL certificate pins for a certificate renewal.',
        ],
      },
      {
        label: 'Releases & CI/CD',
        projectSlug: 'bing',
        points: [
          'Led Bing, a restaurant reservation app, from early setup to App Store and Google Play release, including setting up App Store Connect and Google Play Console.',
          'Set up the Azure DevOps Android pipeline with Fastlane and Firebase App Distribution, splitting it into cached jobs to fix build timeouts and hosted-agent resource limits.',
        ],
      },
      {
        label: 'Web',
        projectSlug: 'teu-logistics',
        points: [
          'Rebuilt the multi-step request-a-quote flow for the TEU Logistics shipping portal and built its dashboard, search history and shipment-tracking map.',
          'Enhanced the Nuxt and Vue.js OPD e-learning platform and redesigned its Learner Dashboard.',
        ],
      },
      {
        label: 'Ownership & engineering practice',
        points: [
          'Often the only mobile developer on SEVEN and Bing, owning features from implementation to release.',
          'Designed SEVEN’s new repayment journey to run alongside the existing one behind a remote flag, so it could be switched on or rolled back without an app release, and centralized the payment API endpoints.',
          'Wrote SEVEN’s architecture and handoff documentation (data flow, setup, validation and key decisions) and an Android release-security guide.',
        ],
      },
    ],
    stack: ['React Native', 'Expo', 'TypeScript', 'Vue.js', 'Mixpanel', 'Branch.io', 'Azure DevOps', 'Fastlane'],
  },
  {
    company: 'Upwork',
    title: 'Freelance Front-End Engineer',
    period: 'Mar 2023 – Aug 2024',
    location: 'Remote',
    summary: 'Delivered front-end work for clients on Upwork.',
    groups: [
      {
        label: 'Client work',
        projectSlug: 'ar-landing-page',
        points: [
          'Converted Figma designs into responsive web applications.',
          'Improved website performance for client projects.',
          'Earned consistent 5-star client feedback.',
        ],
      },
    ],
    stack: ['React.js', 'JavaScript', 'HTML', 'CSS', 'Tailwind CSS', 'Bootstrap'],
  },
];

export const education = {
  degree: 'B.Sc. Computer Science (Information Technology)',
  school: 'Kafr Elsheikh University',
  year: '2022',
};

export const languages = [
  { name: 'Arabic', level: 'Native' },
  { name: 'English', level: 'Professional proficiency' },
];
