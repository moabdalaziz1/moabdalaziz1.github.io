import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { flushSync } from 'react-dom';
import { FiChevronLeft, FiChevronRight, FiDownload, FiX } from 'react-icons/fi';
import cv from '../data/cv.json';
import { site } from '../data/site';

/** The pictures that `scripts/cv.py` made of the pages. */
const pictures = import.meta.glob<string>('../assets/cv/*.webp', { eager: true, query: '?url', import: 'default' });
const pages = cv.pages.map((page, i) => ({
  ...page,
  small: pictures[`../assets/cv/page-${i + 1}-800.webp`],
  large: pictures[`../assets/cv/page-${i + 1}-1600.webp`],
}));

const button = 'inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-2 text-xl transition-colors';
const plain = `${button} bg-paper text-ink hover:bg-ink hover:text-paper aria-disabled:pointer-events-none aria-disabled:opacity-45`;

/** The CV on a roller blind: it comes down over the page, and its sheets turn like paper. */
export default function CvCurtain({ onClosed }: { onClosed: () => void }) {
  const [current, setCurrent] = useState(0);
  /** On a phone a whole page is too small to read, so a tap brings it closer. */
  const [near, setNear] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const sheets = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; at: number; turned: number } | null>(null);

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    // The keyboard scrolls the page straight away
    scroller.current!.focus({ preventScroll: true });
    // It has to be drawn up there once, or there is nothing to come down from
    void element.offsetHeight;
    element.dataset.down = '';
  }, []);

  const close = async () => {
    const element = dialog.current!;
    delete element.dataset.down;
    await Promise.allSettled(element.querySelector('.cv-blind')!.getAnimations().map((animation) => animation.finished));
    // Unless somebody has pulled it down again in the meantime
    if (element.dataset.down === undefined) element.close();
  };

  const sheet = (i: number) => sheets.current!.children[i] as HTMLElement;

  const turnTo = (page: number) => {
    const next = Math.min(Math.max(page, 0), pages.length - 1);
    // By hand, because a sheet that was dragged halfway has to move even when the page stays the same
    pages.forEach((_, i) => sheet(i).style.setProperty('--turn', i < next ? '1' : '0'));
    if (next === current) return;
    setCurrent(next);
    scroller.current!.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowRight') turnTo(current + 1);
    else if (event.key === 'ArrowLeft') turnTo(current - 1);
  };

  const onTap = ({ target, clientX, clientY }: MouseEvent) => {
    if ((target as Element).closest('a') || !matchMedia('(width < 48rem)').matches) return;
    const { left, top, width, height } = sheets.current!.getBoundingClientRect();
    const [x, y] = [(clientX - left) / width, (clientY - top) / height];
    flushSync(() => setNear(!near));
    // What was under the finger goes to the middle
    const view = scroller.current!;
    const page = sheets.current!;
    view.scrollTo({ left: x * page.clientWidth - view.clientWidth / 2, top: y * page.clientHeight - view.clientHeight / 2, behavior: 'instant' });
  };

  // A finger takes the sheet along. Up and down still scrolls (touch-action in app.css)
  const onPointerDown = (event: PointerEvent) => {
    const zoomed = (window.visualViewport?.scale ?? 1) > 1.05;
    drag.current = event.pointerType === 'mouse' || !event.isPrimary || zoomed || near ? null : { x: event.clientX, at: event.timeStamp, turned: 0 };
  };

  const onPointerMove = (event: PointerEvent) => {
    const { current: held } = drag;
    if (!held) return;
    const moved = (event.clientX - held.x) / (sheets.current!.clientWidth * 0.8);
    const back = moved > 0;
    held.turned = back ? (current > 0 ? moved : 0) : current < pages.length - 1 ? moved : 0;
    if (!held.turned) return;
    const amount = Math.min(Math.abs(moved), 1);
    sheets.current!.dataset.held = '';
    sheet(back ? current - 1 : current).style.setProperty('--turn', String(back ? 1 - amount : amount));
  };

  const onPointerEnd = (event: PointerEvent) => {
    const { current: held } = drag;
    drag.current = null;
    if (!held?.turned) return;
    delete sheets.current!.dataset.held;
    const quick = Math.abs(held.turned) > 0.08 && event.timeStamp - held.at < 300;
    const far = event.type !== 'pointercancel' && (Math.abs(held.turned) > 0.35 || quick);
    turnTo(far ? current - Math.sign(held.turned) : current);
  };

  return (
    <dialog
      ref={dialog}
      className="cv"
      aria-label={`CV of ${site.name}`}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        void close();
      }}
      onClose={onClosed}
    >
      <div className="cv-blind">
        <div
          ref={scroller}
          className="cv-scroll"
          tabIndex={0}
          role="region"
          aria-label={`Page ${current + 1} of ${pages.length}`}
          onClick={(event) => {
            if (!sheets.current!.contains(event.target as Node)) void close();
          }}
        >
          <div className="cv-stage" data-near={near || undefined}>
            <div ref={sheets} className="cv-sheets" onClick={onTap} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}>
              {pages.map((page, i) => (
                <div
                  key={page.small}
                  className="cv-sheet"
                  inert={i !== current}
                  style={{ '--turn': i < current ? 1 : 0, aspectRatio: page.ratio, zIndex: pages.length - i } as CSSProperties}
                >
                  <img
                    src={page.large}
                    srcSet={`${page.small} 800w, ${page.large} 1600w`}
                    sizes="(width >= 56rem) max(52rem, 54vw), 100vw"
                    alt=""
                    draggable={false}
                    className="h-full w-full"
                  />
                  <div className="sr-only">
                    {page.text.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                  </div>
                  {page.links.map(({ to, label, left, top, width, height }) => (
                    <a
                      key={to}
                      href={to}
                      aria-label={label}
                      className="absolute hover:bg-accent/20"
                      style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}
                      {...(to.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
                    />
                  ))}
                </div>
              ))}
            </div>
            {!near && (
              <p className="mt-4 text-center font-medium md:hidden" aria-hidden>
                Tap the page to read it up close
              </p>
            )}
          </div>
        </div>

        <div className="cv-bar">
          <div className="flex items-center gap-1.5">
            <button type="button" className={plain} aria-label="Previous page" aria-disabled={current === 0} onClick={() => turnTo(current - 1)}>
              <FiChevronLeft aria-hidden />
            </button>
            <p className="min-w-12 text-center font-medium text-paper tabular-nums" aria-live="polite">
              <span className="sr-only">Page </span>
              {current + 1}
              <span aria-hidden> / </span>
              <span className="sr-only"> of </span>
              {pages.length}
            </p>
            <button
              type="button"
              className={plain}
              aria-label="Next page"
              aria-disabled={current === pages.length - 1}
              onClick={() => turnTo(current + 1)}
            >
              <FiChevronRight aria-hidden />
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <a href={site.resumeUrl} download className={`${button} bg-[#ffb04a] text-ink hover:bg-ink hover:text-paper sm:px-4`}>
              <FiDownload aria-hidden /> <span className="text-base font-medium max-[22rem]:sr-only">Download</span>
            </a>
            <button type="button" className={plain} aria-label="Close" onClick={() => void close()}>
              <FiX aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
