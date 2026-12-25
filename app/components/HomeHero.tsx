import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { FiArrowLeft, FiArrowRight, FiDownload, FiLock, FiX } from 'react-icons/fi';
import { drawers, type Drawer } from '../data/drawers';
import { roles } from '../data/experience';
import { results } from '../data/lines';
import { getProject } from '../data/projects';
import { site } from '../data/site';
import { canDraw, stopDrawing, whenIdle } from '../lib/draw';
import { onMoment } from '../lib/moments';
import type { Stage } from '../scene/stage';
import { ButtonLink } from './ButtonLink';

const iconButton = 'inline-flex size-11 items-center justify-center rounded-md text-lg transition-colors hover:bg-ink/10';

/** Whether he has been on this desk since the page loaded. */
let beenHere = false;

export function HomeHero() {
  const container = useRef<HTMLDivElement>(null);
  const tags = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState<Drawer['slug'] | null>(null);
  const [result, setResult] = useState('');
  const currentRole = roles[0];
  const project = open ? getProject(open) : undefined;

  useEffect(() => {
    let cancelled = false;
    let stopAnswering = () => {};
    const leave = () => {
      stopAnswering();
      stage.current?.dispose();
      stage.current = null;
    };
    const giveUp = () => {
      leave();
      if (cancelled) return;
      stopDrawing();
      setReady(false);
      setOpen(null);
    };
    const cancel = whenIdle(() => {
      if (!canDraw()) return;
      import('../scene/stage')
        .then(({ Stage }) => {
          if (cancelled || !container.current || !tags.current || !card.current) return;
          stage.current = new Stage({
            container: container.current,
            tags: tags.current,
            card: card.current,
            reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
            // React Router counts the pages of a visit in `idx`. On the first one he waves
            fromCup: beenHere || window.history.state?.idx > 0,
            onReady: () => setReady(true),
            onTooSlow: giveUp,
            onShut: () => setOpen(null),
            onHit: (target) => setResult(results[target]),
          });
          beenHere = true;
          stopAnswering = onMoment((moment) => stage.current?.react(moment));
          if (import.meta.env.DEV) Object.assign(window, { lab: stage.current });
        })
        // Without him, the still image stays
        .catch(giveUp);
    });
    return () => {
      cancelled = true;
      cancel();
      leave();
    };
  }, []);

  const position = drawers.findIndex((drawer) => drawer.slug === open);
  const show = (slug: Drawer['slug'] | null) => {
    setOpen(slug);
    setResult('');
    stage.current?.openDrawer(slug);
  };
  const step = (by: number) => show(drawers[(position + by + drawers.length) % drawers.length].slug);
  const shut = () => {
    show(null);
    // The card goes away, so the keyboard goes back to the drawer
    (tags.current?.children[position] as HTMLElement | undefined)?.focus({ preventScroll: true });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && open) shut();
  };

  return (
    <section className="relative isolate overflow-clip bg-bg text-fg lg:h-[calc(100svh-4rem)] lg:max-h-[1000px] lg:min-h-[640px]">
      <div className="container-page pointer-events-none relative z-10 pt-8 pb-6 sm:pt-12 lg:pt-[7vh]">
        <div className="pointer-events-auto max-w-xl lg:w-[46%] lg:max-w-[34rem]">
          <p className="font-display text-2xl leading-tight sm:text-3xl">{site.name}</p>
          <p className="mt-1 text-base">
            {currentRole.title} at {currentRole.company}, {site.location}
          </p>
          <h1 className="mt-4 text-[3rem] leading-[0.95] sm:text-7xl lg:text-[clamp(3.25rem,5vw,5rem)]">
            Building mobile &amp; web apps used by 1M+ people.
          </h1>
          <p className="mt-4 max-w-md text-base lg:max-xl:max-w-sm leading-relaxed sm:text-lg">
            Payment flows, analytics and secure releases with React Native, Expo and TypeScript.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-3">
            <ButtonLink to="/work">
              My work <FiArrowRight aria-hidden />
            </ButtonLink>
            <ButtonLink to={site.resumeUrl} variant="secondary" download>
              <FiDownload aria-hidden /> CV
            </ButtonLink>
            <ButtonLink to="/contact" variant="ghost">
              Contact
            </ButtonLink>
          </div>
        </div>
      </div>

      {/* Clipped, not scrollable: when a drawer outside the picture gets the focus, the camera goes there instead */}
      <div className="relative h-[30rem] overflow-clip sm:h-[32rem] lg:absolute lg:inset-0 lg:h-auto" onKeyDown={onKeyDown}>
        <div ref={container} className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${ready ? '' : 'opacity-0'}`} />
        <div className="room-still pointer-events-none absolute inset-0 -z-10" aria-hidden />
        <div ref={tags} role="group" aria-label="Project drawers" className={ready ? '' : 'invisible'}>
          {drawers.map(({ slug }) => (
            <button
              key={slug}
              type="button"
              aria-expanded={open === slug}
              onClick={() => show(open === slug ? null : slug)}
              onPointerEnter={(event) => event.pointerType === 'mouse' && stage.current?.peek(slug)}
              onPointerLeave={() => stage.current?.peek(null)}
              onFocus={(event) => event.currentTarget.matches(':focus-visible') && stage.current?.peek(slug, true)}
              onBlur={() => stage.current?.peek(null)}
              className="absolute top-0 left-0 flex cursor-pointer items-end justify-center rounded-md px-2 pb-2 focus-visible:-outline-offset-4 lg:pb-3"
            >
              <span className="rounded-sm bg-paper px-2 py-1 text-center font-display text-sm leading-tight sm:text-base text-balance text-ink shadow sm:px-3 lg:text-lg">
                {getProject(slug)?.title}
              </span>
            </button>
          ))}
        </div>
        <div
          ref={card}
          className={`absolute top-0 left-0 w-[calc(100%-1.5rem)] max-w-md rounded-sm bg-paper p-4 text-ink shadow-lg transition-opacity duration-300 motion-reduce:transition-none lg:w-88 ${project ? 'opacity-100' : 'invisible opacity-0'}`}
        >
          {project && (
            <>
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-2xl leading-tight">{project.title}</h2>
                <button type="button" onClick={shut} aria-label="Close the drawer" className={`-mt-2 -mr-2 shrink-0 ${iconButton}`}>
                  <FiX aria-hidden />
                </button>
              </div>
              <p className="text-sm">
                {project.platform === 'mobile' ? 'Mobile' : 'Web'}
                {project.domain ? `, ${project.domain.toLowerCase()}` : ''}
                {project.confidential && (
                  <span className="ml-3 inline-flex items-center gap-1.5 whitespace-nowrap">
                    <FiLock aria-hidden /> Under NDA
                  </span>
                )}
              </p>
              <p className="mt-2 text-sm leading-relaxed max-sm:line-clamp-2">{project.summary}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <Link
                  to={`/work/${project.slug}`}
                  prefetch="intent"
                  className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-[#7a4300] underline underline-offset-4"
                >
                  Open the project <FiArrowRight aria-hidden />
                </Link>
                <div className="-mr-2 flex">
                  <button type="button" onClick={() => step(-1)} aria-label="Previous drawer" className={iconButton}>
                    <FiArrowLeft aria-hidden />
                  </button>
                  <button type="button" onClick={() => step(1)} aria-label="Next drawer" className={iconButton}>
                    <FiArrowRight aria-hidden />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
        {ready && (
          <button
            type="button"
            onClick={() => stage.current?.throwNext()}
            className={`absolute top-2 left-5 inline-flex min-h-11 items-center rounded-lg bg-[#0f2527] px-5 font-medium text-[#edebe2] ring-1 ring-[#edebe2]/40 transition-colors hover:bg-[#7a4300] sm:left-8 lg:top-6 lg:right-[max(2rem,calc(50%-568px))] lg:left-auto ${open ? 'max-lg:hidden' : ''}`}
          >
            Throw him
          </button>
        )}
        <p aria-live="polite" className="sr-only">
          {result}
          {project && `Drawer open: ${project.title}. ${project.summary}`}
        </p>
      </div>
    </section>
  );
}
