import type { Drawer } from '../data/drawers';
import { Corner } from './Corner';

// Pictures of the 3D drawers on Home, taken from the real scene (see character/README.md)
const pictures = import.meta.glob<string>('../assets/drawers/*.webp', { eager: true, query: '?url', import: 'default' });

/** A look into the project's desk drawer, with what he says about it. */
export function InsideDrawer({ drawer, className = '' }: { drawer: Drawer; className?: string }) {
  const night = pictures[`../assets/drawers/${drawer.slug}-night.webp`];
  const morning = pictures[`../assets/drawers/${drawer.slug}-morning.webp`];
  return (
    <figure className={className}>
      <Corner key={drawer.slug} page="case" />
      {/* A hidden lazy image isn't downloaded, so only the current theme's picture is */}
      {night && <img src={night} alt="" width={720} height={480} loading="lazy" className="hidden w-full rounded-sm dark:block" />}
      {morning && <img src={morning} alt="" width={720} height={480} loading="lazy" className="w-full rounded-sm dark:hidden" />}
      <figcaption className="paper relative mx-4 -mt-8 px-4 py-3 text-center text-balance">“{drawer.line}”</figcaption>
    </figure>
  );
}
