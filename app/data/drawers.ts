/** One drawer per project, in his desk on Home and in the cabinet on Work. */
export interface Drawer {
  /** Slug of the project in projects.ts. */
  slug: 'bing' | 'seven-consumer-app' | 'teu-logistics' | 'opd-e-learning' | 'ar-landing-page';
  /** Under NDA: the drawer opens, but there's nothing of the real product in it. */
  locked?: boolean;
  /** What the project is, in one sentence. */
  line: string;
}

// These may only use what the public case studies already say (projects.ts).
/** From left to right, as they are in his desk. */
export const drawers: Drawer[] = [
  { slug: 'opd-e-learning', locked: true, line: 'An e-learning platform in English and Arabic.' },
  { slug: 'ar-landing-page', line: 'A client’s design, built as a fast, responsive page.' },
  { slug: 'bing', line: 'Finds restaurants in Egypt and books a table in a few taps.' },
  { slug: 'seven-consumer-app', locked: true, line: 'A fintech app that more than a million people use.' },
  { slug: 'teu-logistics', locked: true, line: 'Ship schedules, freight quotes and shipment tracking in one portal.' },
];

export const getDrawer = (slug: string) => drawers.find((drawer) => drawer.slug === slug);

/** The one next to him. It moves until somebody opens a drawer. */
export const FIRST: Drawer['slug'] = 'bing';
