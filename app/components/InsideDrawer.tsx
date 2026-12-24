import type { Drawer } from '../data/drawers';
import { useHunt } from '../lib/hunt';
import { Corner } from './Corner';
import { LookButton } from './HidingPlace';

// Pictures of the 3D drawers on Home, taken from the real scene (see character/README.md)
const pictures = import.meta.glob<string>('../assets/drawers/*.webp', { eager: true, query: '?url', import: 'default' });

/** A look into the project's desk drawer, with what he says about it. */
export function InsideDrawer({ drawer, className = '' }: { drawer: Drawer; className?: string }) {
  const night = pictures[`../assets/drawers/${drawer.slug}-night.webp`];
  const morning = pictures[`../assets/drawers/${drawer.slug}-morning.webp`];
  const { state, found } = useHunt();
  const checked = found.includes('case');
  const picture = (
    <>
      {/* A hidden lazy image isn't downloaded, so only the current theme's picture is */}
      {night && <img src={night} alt="" width={720} height={480} loading="lazy" className="hidden w-full rounded-sm dark:block" />}
      {morning && <img src={morning} alt="" width={720} height={480} loading="lazy" className="w-full rounded-sm dark:hidden" />}
    </>
  );
  return (
    <figure className={className}>
      <Corner key={drawer.slug} page="case" />
      {state === 'on' ? (
        <LookButton id="case" label="Look inside this drawer" className="block w-full">
          {picture}
        </LookButton>
      ) : (
        picture
      )}
      <figcaption className={`paper relative mx-4 px-4 py-3 text-center text-balance ${state === 'on' && !checked ? 'mt-2' : '-mt-8'}`}>“{drawer.line}”</figcaption>
    </figure>
  );
}
