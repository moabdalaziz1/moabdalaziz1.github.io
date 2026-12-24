import { useEffect, useRef, type RefObject } from 'react';
import { prefersStill } from '../lib/draw';
import { torch } from '../lib/hunt';
import type { Guide } from '../scene/guide';

const REACH = 190;

/**
 * The light of his phone. It follows the pointer, a tap or the keyboard focus, and on touch screens it wanders
 * by itself. The blending in app.css keeps text readable in it.
 */
export function Flashlight({ guide }: { guide: RefObject<Guide | null> }) {
  const beam = useRef<HTMLDivElement>(null);
  const spot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const still = prefersStill();
    const touch = window.matchMedia('(hover: none)').matches;
    const abort = new AbortController();
    const { signal } = abort;
    const goal = { x: window.innerWidth * 0.62, y: window.innerHeight * 0.28 };
    const at = { ...goal };
    // What the keyboard, or the bar, sent the light to. Followed while the page scrolls.
    let target: HTMLElement | null = null;
    let wanderFrom = touch && !still ? 0 : Infinity;
    let frame = 0;
    let last = performance.now();

    const point = (x: number, y: number) => {
      target = null;
      goal.x = x;
      goal.y = y;
      if (touch && !still) wanderFrom = performance.now() + 2500;
    };
    window.addEventListener('pointermove', (event) => event.pointerType !== 'touch' && point(event.clientX, event.clientY), { signal });
    window.addEventListener('pointerdown', (event) => point(event.clientX, event.clientY), { signal, passive: true });
    document.addEventListener(
      'focusin',
      (event) => {
        if (event.target instanceof HTMLElement && event.target.matches(':focus-visible, [data-hiding]')) target = event.target;
      },
      { signal },
    );

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (target?.isConnected) {
        const rect = target.getBoundingClientRect();
        goal.x = rect.left + rect.width / 2;
        goal.y = rect.top + rect.height / 2;
      } else if (now > wanderFrom) {
        goal.x = window.innerWidth * (0.5 + 0.36 * Math.sin(now * 0.0006));
        goal.y = window.innerHeight * (0.42 + 0.24 * Math.sin(now * 0.00043));
      }
      const blend = still ? 1 : 1 - Math.exp(-dt * 12);
      at.x += (goal.x - at.x) * blend;
      at.y += (goal.y - at.y) * blend;
      if (guide.current) Object.assign(guide.current.aim, at);

      const from = torch.origin;
      if (spot.current) spot.current.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%)`;
      if (beam.current) {
        beam.current.style.visibility = from ? '' : 'hidden';
        if (from) {
          const angle = Math.atan2(at.y - from.y, at.x - from.x);
          beam.current.style.width = `${Math.hypot(at.x - from.x, at.y - from.y)}px`;
          beam.current.style.transform = `translate(${from.x}px, ${from.y}px) rotate(${angle}rad) translateY(-50%)`;
        }
      }
      for (const place of document.querySelectorAll<HTMLElement>('[data-hiding]')) {
        const rect = place.getBoundingClientRect();
        const dx = Math.max(rect.left - at.x, 0, at.x - rect.right);
        const dy = Math.max(rect.top - at.y, 0, at.y - rect.bottom);
        place.toggleAttribute('data-lit', Math.hypot(dx, dy) < REACH * 0.3);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      abort.abort();
    };
  }, [guide]);

  return (
    <div className="flashlight pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden>
      <div ref={beam} className="flashlight-beam absolute top-0 left-0 origin-top-left" />
      <div ref={spot} className="flashlight-spot absolute top-0 left-0" style={{ width: REACH * 1.5, height: REACH * 1.5 }} />
    </div>
  );
}
