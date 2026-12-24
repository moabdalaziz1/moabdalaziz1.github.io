import { Suspense, lazy, useState } from 'react';
import { useHunt } from '../lib/hunt';

const HuntBar = lazy(() => import('./HuntBar'));

/** Above all pages, so the hunt survives moving between them. Loads nothing until somebody starts it. */
export function HuntLayer() {
  const { state } = useHunt();
  // The ending plays on after the hunt is saved as done
  const [open, setOpen] = useState(false);
  if (state === 'on' && !open) setOpen(true);
  if (state === 'off' && open) setOpen(false);
  if (!open) return null;
  return (
    <Suspense>
      <HuntBar onClose={() => setOpen(false)} />
    </Suspense>
  );
}
