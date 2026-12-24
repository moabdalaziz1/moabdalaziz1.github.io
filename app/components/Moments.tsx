import { useEffect } from 'react';
import { awayTitle } from '../data/lines';
import { happen } from '../lib/moments';

/** Shorter than this and the visitor didn't really leave. */
const AWAY = 4000;

/** Notices when visitors leave the tab, come back, or download the CV. Draws nothing. */
export function Moments() {
  useEffect(() => {
    const abort = new AbortController();
    const { signal } = abort;
    let title = '';
    let left = 0;
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) {
          title = document.title;
          left = performance.now();
          document.title = awayTitle;
        } else if (title) {
          // Another page may have set its own title in the meantime
          if (document.title === awayTitle) document.title = title;
          title = '';
          if (performance.now() - left > AWAY) happen('back');
        }
      },
      { signal },
    );
    document.addEventListener(
      'click',
      (event) => {
        if (event.target instanceof Element && event.target.closest('a[download]')) happen('cv');
      },
      { signal },
    );
    return () => abort.abort();
  }, []);
  return null;
}
