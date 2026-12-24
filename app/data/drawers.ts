import type { Line } from './lines';

/** One drawer per project: on Home it slides open when he lands on the keyboard. */
export interface Drawer {
  /** Slug of the project in projects.ts. */
  slug: 'bing' | 'seven-consumer-app' | 'teu-logistics' | 'opd-e-learning' | 'ar-landing-page';
  /** Which desk drawer it uses on Home. */
  side: 'left' | 'right';
  /** Under NDA: he won't let anyone open it. The case study is always open. */
  locked?: boolean;
  line: string;
}

// The owner approved every word on the locked drawers. They may only use what the public
// case studies already say. Ask before changing one.
export const drawers: Drawer[] = [
  { slug: 'bing', side: 'right', line: 'I built the booking flow. I still have to wait for a table.' },
  { slug: 'seven-consumer-app', side: 'left', locked: true, line: 'This drawer has screenshot protection. I would know.' },
  { slug: 'teu-logistics', side: 'right', locked: true, line: 'You can request a quote. I’m not allowed to give you one.' },
  { slug: 'ar-landing-page', side: 'left', line: 'From 2023. It still opens.' },
  { slug: 'opd-e-learning', side: 'right', locked: true, line: 'Any questions? I can’t answer them.' },
];

export const getDrawer = (slug: string) => drawers.find((drawer) => drawer.slug === slug);

/** What he says each time someone pulls a locked drawer. Each time he brings something heavier. */
export const pulls: Line[] = [
  { text: 'It’s not stuck. I’m sitting on it.' },
  { text: 'I brought coffee. We could be here a while.' },
  { text: 'This tin has never had biscuits in it. Still heavy.' },
  { text: 'Fine. I brought the chair.' },
];
