import { useEffect, useRef, useState } from 'react';
import type { Line } from '../data/lines';
import { canDraw, prefersStill, stopDrawing, whenIdle } from '../lib/draw';
import { useHunt } from '../lib/hunt';
import { onMoment } from '../lib/moments';
import type { Corner as CornerScene } from '../scene/corner';
import type { DoorId } from '../scene/doors';
import { SpeechBubble } from './SpeechBubble';

/** Next to him, or above him on wide screens where the page's text is next to him. */
const BESIDE = 'right-[88%] bottom-8 sm:bottom-1/2';
const LOW = 'right-[88%] bottom-8 sm:bottom-2';
const ABOVE = `${BESIDE} lg:right-0 lg:bottom-full`;
const bubbleAt: Record<DoorId, string> = {
  work: `${LOW} lg:right-0 lg:bottom-full`,
  case: ABOVE,
  experience: LOW,
  about: `${BESIDE} lg:right-[62%] lg:*:max-w-44`,
  contact: BESIDE,
  lost: BESIDE,
};

/**
 * His corner of a page, standing on whatever comes next. It takes no space of its own, so the page looks the
 * same with or without him; the page only leaves some room above that edge.
 */
export function Corner({ page, className = '' }: { page: DoorId; className?: string }) {
  const { state, ending } = useHunt();
  // During the hunt he's busy on the bar at the bottom, and there's only one of him
  const away = state === 'on' || ending;
  return <div className={`relative z-10 ${className}`}>{!away && <Inside page={page} />}</div>;
}

function Inside({ page }: { page: DoorId }) {
  const container = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState<Line | null>(null);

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
            scene = new Corner({ container: element, page, still: prefersStill(), onSay: setLine });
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
    <div className="absolute right-0 bottom-0 h-30 w-40 sm:h-48 sm:w-64">
      <div ref={container} className="absolute inset-0" />
      <div aria-live="polite" className={`absolute ${bubbleAt[page]}`}>
        <SpeechBubble line={line} className="relative max-w-36 sm:max-w-60" />
      </div>
    </div>
  );
}
