/** One drawer per project, in his desk on Home and in the cabinet on Work. */
export interface Drawer {
  /** Slug of the project in projects.ts. */
  slug: 'bing' | 'seven-consumer-app' | 'teu-logistics' | 'opd-e-learning' | 'ar-landing-page';
  /** Under NDA: the drawer opens, but there's nothing of the real product in it. */
  locked?: boolean;
  line: string;
}

// The owner approved every word on the locked drawers. They may only use what the public
// case studies already say. Ask before changing one.
/** From left to right, as they are in his desk. */
export const drawers: Drawer[] = [
  { slug: 'opd-e-learning', locked: true, line: 'Any questions? I can’t answer them.' },
  { slug: 'ar-landing-page', line: 'From 2023. It still opens.' },
  { slug: 'bing', line: 'I built the booking flow. I still have to wait for a table.' },
  { slug: 'seven-consumer-app', locked: true, line: 'This drawer has screenshot protection. I would know.' },
  { slug: 'teu-logistics', locked: true, line: 'You can request a quote. I’m not allowed to give you one.' },
];

export const getDrawer = (slug: string) => drawers.find((drawer) => drawer.slug === slug);

/** The one next to him. It moves until somebody opens a drawer. */
export const FIRST: Drawer['slug'] = 'bing';
