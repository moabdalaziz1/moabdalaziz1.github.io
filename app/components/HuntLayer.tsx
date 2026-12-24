import { Suspense, lazy } from 'react';
import { useHunt } from '../lib/hunt';

const HuntBar = lazy(() => import('./HuntBar'));

/** Above all pages, so the hunt survives moving between them. Loads nothing until somebody starts it. */
export function HuntLayer() {
  const { state, ending } = useHunt();
  if (state !== 'on' && !ending) return null;
  return (
    <Suspense>
      <HuntBar />
    </Suspense>
  );
}
