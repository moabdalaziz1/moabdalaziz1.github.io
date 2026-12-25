import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { happen } from '../lib/moments';
import { visit } from '../lib/pizza';

/** Notices when a visitor opens a page or downloads the CV. Draws nothing. */
export function Moments() {
  const { pathname } = useLocation();
  useEffect(() => visit(pathname), [pathname]);
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('a[download]')) happen('cv');
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
  return null;
}
