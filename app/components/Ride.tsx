import type { ReactNode } from 'react';
import { useScene } from './useScene';

const load = async (container: HTMLElement, still: boolean) => {
  const { Ride } = await import('../scene/ride');
  return () => {
    const scene = new Ride(container, still);
    if (import.meta.env.DEV) Object.assign(window, { ride: scene });
    return scene;
  };
};

/** The part of Home where he comes down next to the page while you scroll. The page keeps a lane free for him. */
export function Ride({ children }: { children: ReactNode }) {
  const container = useScene(load);
  return (
    <div className="ride">
      <div className="ride-lane" aria-hidden>
        <div ref={container} className="ride-view" />
      </div>
      {children}
    </div>
  );
}
