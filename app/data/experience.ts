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
    title: 'Front-End Developer',
    period: 'Jul 2024 – Present',
    summary:
      'Building mobile and web products across fintech, logistics and e-learning, with a focus on React Native, Expo and TypeScript.',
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
          'Implemented native threat detection, certificate pinning and Android Keystore token encryption.',
          'Delivered Android 16 KB page-size compatibility and fixed iOS screenshot-protection crashes by replacing the affected integration.',
        ],
      },
      {
        label: 'Releases & CI/CD',
        projectSlug: 'bing',
        points: [
          'Developed and shipped Bing for iOS and Android with React Native and Expo, through App Store and Google Play release.',
          'Worked on Azure DevOps Android builds and Firebase App Distribution pipelines with Fastlane, troubleshooting build timeouts and hosted-agent limits.',
        ],
      },
      {
        label: 'Web',
        projectSlug: 'teu-logistics',
        points: [
          'Built the responsive TEU Logistics web app with API integration.',
          'Enhanced the Vue.js OPD e-learning platform and redesigned its Learner Dashboard.',
        ],
      },
    ],
    stack: ['React Native', 'Expo', 'TypeScript', 'Vue.js', 'Mixpanel', 'Branch.io', 'Azure DevOps', 'Fastlane'],
  },
  {
    company: 'Upwork',
    title: 'Freelance Front-End Developer',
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
