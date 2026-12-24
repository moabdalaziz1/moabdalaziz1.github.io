import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { FiX } from 'react-icons/fi';
import { huntLines, placeAt, places } from '../data/hunt';
import { canDraw, prefersStill } from '../lib/draw';
import { finishHunt, stopHunt, useHunt } from '../lib/hunt';
import type { Outfit } from '../scene/body';
import type { Guide } from '../scene/guide';
import { Flashlight } from './Flashlight';

type Ending = 'ringing' | 'secret' | 'sunglasses';

const action =
  'inline-flex min-h-10 shrink-0 items-center rounded-md bg-ink px-3 text-sm font-medium text-paper transition-colors hover:bg-[#7a4300]';

/** On Contact he keeps the hoodie on for once: the last joke needs the sunglasses on its collar. */
const outfitFor = (pathname: string): Outfit => (pathname.startsWith('/work') ? 'plaid' : 'hoodie');

/** Shows the visitor the hiding place on this page. */
function goThere() {
  const spot = [...document.querySelectorAll<HTMLElement>('[data-hiding]')].find((element) => element.offsetParent);
  spot?.scrollIntoView({ block: 'center', behavior: prefersStill() ? 'auto' : 'smooth' });
  spot?.focus({ preventScroll: true });
}

/** How far the hunt is, where to go next, and a small version of him standing on top. */
export default function HuntBar({ onClose }: { onClose: () => void }) {
  const { pathname } = useLocation();
  const { found } = useHunt();
  const [ending, setEnding] = useState<Ending | null>(null);
  const container = useRef<HTMLDivElement>(null);
  const guide = useRef<Guide | null>(null);
  const bar = useRef<HTMLElement>(null);
  /** The visitor is using the hunt's own buttons, so the keyboard should stay with them. */
  const following = useRef(false);
  const outfit = outfitFor(pathname);
  const latestOutfit = useRef(outfit);
  const checked = useRef(found.length);
  const place = placeAt(pathname);
  const next = places.find(({ id }) => !found.includes(id));
  // On Home the big version of him does the searching
  const alone = pathname !== '/';
  const onContact = pathname.startsWith('/contact');

  useEffect(() => {
    if (!alone || !canDraw()) return;
    let cancelled = false;
    import('../scene/guide').then(
      ({ Guide }) => {
        if (!cancelled && container.current) guide.current = new Guide(container.current, prefersStill(), latestOutfit.current);
      },
      () => {},
    );
    return () => {
      cancelled = true;
      guide.current?.dispose();
      guide.current = null;
    };
  }, [alone]);

  useEffect(() => {
    latestOutfit.current = outfit;
    void guide.current?.dress(outfit);
  }, [outfit]);

  // The button that was just pressed is often gone afterwards. The next one takes over the focus.
  useEffect(() => {
    if (found.length > checked.current) following.current = true;
    checked.current = found.length;
    const lost = !document.activeElement || document.activeElement === document.body || document.activeElement.matches(':disabled');
    if (following.current && lost) bar.current?.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true });
    following.current = false;
  }, [found.length, pathname, ending]);

  useEffect(() => {
    if (ending !== 'ringing' && ending !== 'secret') return;
    const timer = setTimeout(
      () => {
        if (ending === 'secret') guide.current?.searchAgain();
        setEnding(ending === 'ringing' ? 'secret' : 'sunglasses');
      },
      ending === 'ringing' ? 4200 : 4500,
    );
    return () => clearTimeout(timer);
  }, [ending]);

  const ring = () => {
    guide.current?.ring();
    setEnding('ringing');
    finishHunt();
  };

  let text: string;
  let button = null;
  const go = (to: string, label: string) => (
    <Link to={to} className={action}>
      {label}
    </Link>
  );
  if (ending) {
    text = ending === 'ringing' ? huntLines.ringing : ending === 'secret' ? `“${huntLines.secret}”` : `“${huntLines.sunglasses}” (${huntLines.collar})`;
  } else if (!next) {
    text = `“${huntLines.everywhere}”`;
    button = onContact ? (
      <button type="button" onClick={ring} className={action}>
        Ring his phone
      </button>
    ) : (
      go('/contact', 'Go to Contact')
    );
  } else if (place && !found.includes(place.id)) {
    text = `He wants to check ${place.where}.`;
    button = (
      <button type="button" onClick={goThere} className={action}>
        Take me there
      </button>
    );
  } else {
    const left = places.length - found.length;
    // On Home he says his line himself, in the speech bubble
    if (place && (alone || !canDraw())) text = `“${place.line}”`;
    else text = `${left} ${left === 1 ? 'place' : 'places'} to go.`;
    button = go(next.path, `Next: ${next.page}`);
  }

  return (
    <>
      {!ending && <Flashlight guide={guide} />}
      {/* Keeps the end of the page reachable above the bar */}
      <div className="h-28" aria-hidden />
      {/* On a wide Home it sits at the top, because the drawers and their labels are at the bottom */}
      <section
        ref={bar}
        onClick={() => (following.current = true)}
        aria-label="The phone hunt"
        className={`paper fixed inset-x-2 bottom-2 z-40 flex items-center gap-3 rounded-md px-3 py-2 sm:right-6 sm:bottom-6 sm:left-auto sm:w-[27rem] sm:px-4 sm:py-3 ${alone ? '' : 'lg:top-20 lg:bottom-auto'}`}
      >
        {alone && <div ref={container} className="pointer-events-none absolute right-10 bottom-full -mb-1.5 h-28 w-28 sm:h-44 sm:w-44" />}
        <div className="min-w-0 flex-1">
          <p aria-live="polite" className="text-sm leading-snug font-medium">
            {text}
          </p>
          <p className="text-xs">
            Places checked: {found.length} of {places.length}
          </p>
        </div>
        {button}
        <button
          type="button"
          aria-label={ending ? 'Close' : 'Stop the phone hunt'}
          onClick={() => {
            if (!ending) stopHunt();
            onClose();
          }}
          className="-mr-1 inline-flex h-10 w-8 shrink-0 items-center justify-center text-lg hover:text-[#7a4300]"
        >
          <FiX aria-hidden />
        </button>
      </section>
    </>
  );
}
