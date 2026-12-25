import { useEffect, useRef } from 'react';
import { canDraw, prefersStill, stopDrawing, whenIdle } from '../lib/draw';

interface Scene {
  dispose(): void;
}

/**
 * Loads a small 3D scene once somebody can see its place on the page. Put the returned ref on that place.
 * `load` has to stay the same between renders, or the scene starts again.
 */
export function useScene(load: (container: HTMLElement, still: boolean) => Promise<() => Scene>) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let scene: Scene | null = null;
    let cancelled = false;
    let cancelIdle = () => {};
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      cancelIdle = whenIdle(() => {
        if (!canDraw()) return;
        load(element, prefersStill())
          .then((start) => {
            if (!cancelled) scene = start();
          })
          // Without him the page is still complete
          .catch(stopDrawing);
      });
    });
    seen.observe(element);
    return () => {
      cancelled = true;
      seen.disconnect();
      cancelIdle();
      scene?.dispose();
    };
  }, [load]);

  return container;
}
