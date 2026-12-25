import { lazy, Suspense, useEffect, useState } from 'react';
import { site } from '../data/site';
import { happen } from '../lib/moments';

const load = () => import('./CvCurtain');
const CvCurtain = lazy(load);

/** The link to the CV that this event is about. The one on the curtain itself just downloads. */
const cvLink = ({ target }: Event) =>
  target instanceof Element ? target.closest(`a[href="${site.resumeUrl}"]:not(dialog a)`) : null;

/**
 * Every link to the CV on the site lets the curtain with the CV down. They are still real links to the file:
 * without JavaScript, or in a new tab, they do what links do.
 */
export function CvLinks() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Gets it ready while the visitor is on their way to the button
    const prepare = (event: Event) => void (cvLink(event) && load().catch(() => {}));
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !cvLink(event)) return;
      event.preventDefault();
      load().then(
        () => setOpen(true),
        () => window.location.assign(site.resumeUrl),
      );
    };
    document.addEventListener('pointerover', prepare, { passive: true });
    document.addEventListener('focusin', prepare);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('pointerover', prepare);
      document.removeEventListener('focusin', prepare);
      document.removeEventListener('click', onClick);
    };
  }, []);

  if (!open) return null;
  return (
    <Suspense>
      <CvCurtain
        onClosed={() => {
          setOpen(false);
          // And behind the curtain he turns out to have a copy as well
          happen('cv');
        }}
      />
    </Suspense>
  );
}
