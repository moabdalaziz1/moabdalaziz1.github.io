/** Desk drawers on Home. One slides open each time he lands on the keyboard. */
export interface Drawer {
  /** Slug of the project in projects.ts. */
  slug: 'bing' | 'ar-landing-page';
  line: string;
}

export const drawers: Drawer[] = [
  { slug: 'bing', line: 'I built the booking flow. I still have to wait for a table.' },
  { slug: 'ar-landing-page', line: 'From 2023. It still opens.' },
];
