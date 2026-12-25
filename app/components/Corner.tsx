import { useEffect, useRef } from 'react';
import { canDraw, prefersStill, stopDrawing, whenIdle } from '../lib/draw';
import { onMoment } from '../lib/moments';
import type { Corner as CornerScene } from '../scene/corner';
import type { DoorId } from '../scene/doors';

/** Where he is on a page, on the desk of its RoomHeader. The page looks complete without him, too. */
export function Corner({ page }: { page: DoorId }) {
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

  // Wide screens: next to the words. Phones: below them. Either way his feet are on the desk that comes next
  return <div ref={container} className="room-corner" />;
}
