import { drawers } from './drawers';

/** The phone hunt: he looks for his iPhone with its own flashlight, while carrying it. */
export type PlaceId = 'home' | 'work' | 'case' | 'experience' | 'about';

export interface Place {
  id: PlaceId;
  /** A page that has this place. Every case study counts as the same one. */
  path: string;
  page: string;
  /** Completes "He wants to check …". */
  where: string;
  /** What he says after looking. */
  line: string;
}

export const places: Place[] = [
  { id: 'home', path: '/', page: 'Home', where: 'under the laptop', line: 'Not under the laptop. It’s warm, though.' },
  { id: 'work', path: '/work', page: 'Work', where: 'behind the drawers', line: 'Not behind the drawers. I found a biscuit. It’s not from the tin.' },
  { id: 'case', path: '/work/bing', page: 'a case study', where: 'inside this drawer', line: 'Not in this drawer. I checked twice, once with the light on.' },
  { id: 'experience', path: '/experience', page: 'Experience', where: 'under the chair', line: 'Not under the chair. The chair is lower now.' },
  { id: 'about', path: '/about', page: 'About', where: 'in the coffee cup', line: 'Not in the cup. I had to finish it to be sure.' },
];

export const huntLines = {
  invite: 'Help him find his phone',
  start: 'Has anyone seen my phone?',
  everywhere: 'That’s everywhere. Somebody should ring it.',
  ringing: 'His phone lights up. It was under his arm the whole time.',
  secret: 'We never speak of this.',
  sunglasses: 'Now, has anyone seen my sunglasses?',
  collar: 'They’re on his collar.',
};

/** The hiding place on this page, if it has one. */
export function placeAt(pathname: string): Place | undefined {
  const path = pathname.replace(/\/+$/, '') || '/';
  // The AR landing page shows its real screenshot instead of a drawer
  if (drawers.some(({ slug }) => path === `/work/${slug}` && slug !== 'ar-landing-page')) return places.find((place) => place.id === 'case');
  return places.find((place) => place.path === path);
}
