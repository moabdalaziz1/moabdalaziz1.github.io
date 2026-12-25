import { useEffect, useRef } from 'react';
import { canDraw, prefersStill, stopDrawing, whenIdle } from '../lib/draw';
import { onMoment } from '../lib/moments';
import type { Corner as CornerScene } from '../scene/corner';
import type { DoorId } from '../scene/doors';

/**
 * His corner of a page, standing on whatever comes next. It takes no space of its own, so the page looks the
 * same with or without him; the page only leaves some room above that edge.
 */
export function Corner({ page, className = '' }: { page: DoorId; className?: string }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let scene: CornerScene | null = null;
    let cancelled = false;
    let stopAnswering = () => {};
    let cancelIdle = () => {};
    // He arrives when somebody can see him arrive
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      cancelIdle = whenIdle(() => {
        if (!canDraw()) return;
        import('../scene/corner')
          .then(({ Corner }) => {
            if (cancelled) return;
            scene = new Corner({ container: element, page, still: prefersStill() });
            if (import.meta.env.DEV) Object.assign(window, { corner: scene });
            stopAnswering = onMoment((moment) => scene?.answer(moment));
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
      stopAnswering();
      scene?.dispose();
    };
  }, [page]);

  return (
    <div className={`relative z-10 ${className}`}>
      <div ref={container} className="absolute right-0 bottom-0 h-30 w-40 sm:h-48 sm:w-64" />
    </div>
  );
}
