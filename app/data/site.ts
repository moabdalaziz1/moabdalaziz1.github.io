export const site = {
  name: 'Mohamed Abdulaziz',
  /** Nickname the previous site was indexed under; kept so searches for it still match. */
  alias: 'Zizu',
  title: 'Front-End Engineer',
  focus: 'React Native · React.js · TypeScript',
  location: 'Cairo, Egypt',
  email: 'moabdalaziz6116@gmail.com',
  url: 'https://moabdalaziz1.github.io',
  resumeUrl: '/Mohamed-Abdulaziz-CV.pdf',
  github: 'https://github.com/moabdalaziz1',
  linkedin: 'https://www.linkedin.com/in/mohamed-abdulaziz-2a9606236/',
  /** First professional role (Upwork, Mar 2023); drives the "N+ years" figure. */
  careerStart: new Date(2023, 2, 1),
};

export function yearsOfExperience(now = new Date()): number {
  const ms = now.getTime() - site.careerStart.getTime();
  return Math.max(1, Math.floor(ms / (365.25 * 24 * 60 * 60 * 1000)));
}

export const navLinks = [
  { to: '/work', label: 'Work' },
  { to: '/experience', label: 'Experience' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
] as const;
