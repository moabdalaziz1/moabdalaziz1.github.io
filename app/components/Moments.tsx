import { useEffect } from 'react';
import { happen } from '../lib/moments';

/** Notices when a visitor downloads the CV. Draws nothing. */
export function Moments() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('a[download]')) happen('cv');
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
  return null;
}
