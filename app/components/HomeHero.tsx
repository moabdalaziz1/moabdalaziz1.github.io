import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { FiArrowRight, FiDownload } from 'react-icons/fi';
import { pulls, type Drawer } from '../data/drawers';
import { roles } from '../data/experience';
import { huntLines, places } from '../data/hunt';
import { results, type Line } from '../data/lines';
import { getProject } from '../data/projects';
import { site } from '../data/site';
import { canDraw, stopDrawing } from '../lib/draw';
import { startHunt, useHunt } from '../lib/hunt';
import type { Stage } from '../scene/stage';
import { ButtonLink } from './ButtonLink';
import { LookButton } from './HidingPlace';
import { SpeechBubble } from './SpeechBubble';

/** Runs once the page itself has loaded and the browser has nothing better to do. */
function whenIdle(run: () => void) {
  let idle = 0;
  const wait = () => {
    if ('requestIdleCallback' in window) idle = window.requestIdleCallback(run, { timeout: 1500 });
    else idle = setTimeout(run, 200) as unknown as number;
  };
  if (document.readyState === 'complete') wait();
  else window.addEventListener('load', wait, { once: true });
  return () => {
    window.removeEventListener('load', wait);
    if ('cancelIdleCallback' in window) window.cancelIdleCallback(idle);
    else clearTimeout(idle);
  };
}

export function HomeHero() {
  const container = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [ready, setReady] = useState(false);
  /** He can't be drawn here, so the picture of the room stays. */
  const [still, setStill] = useState(false);
  const [line, setLine] = useState<Line | null>(null);
  const [drawer, setDrawer] = useState<Drawer | null>(null);
  const [pulled, setPulled] = useState(0);
  const [result, setResult] = useState('');
  const hunt = useHunt();
  const hunting = hunt.state === 'on';
  const underLaptop = hunting && hunt.found.includes('home');
  const wasUnder = useRef(underLaptop);
  const currentRole = roles[0];
  const project = getProject(drawer?.slug);

  useEffect(() => {
    let cancelled = false;
    const leave = () => {
      stage.current?.dispose();
      stage.current = null;
    };
    const giveUp = () => {
      leave();
      if (cancelled) return;
      stopDrawing();
      setReady(false);
      setStill(true);
      setLine(null);
      setDrawer(null);
    };
    const cancel = whenIdle(() => {
      if (!canDraw()) return setStill(true);
      import('../scene/stage')
        .then(({ Stage }) => {
          if (cancelled || !container.current || !bubble.current || !label.current) return;
          stage.current = new Stage({
            container: container.current,
            bubble: bubble.current,
            label: label.current,
            reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
            onReady: () => setReady(true),
            onTooSlow: giveUp,
            onSay: setLine,
            onDrawer: (next) => {
              setDrawer(next);
              setPulled(0);
            },
            onPull: setPulled,
            onHit: (target) => setResult(results[target]),
          });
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

  useEffect(() => {
    if (ready) stage.current?.setHunting(hunting);
  }, [ready, hunting]);

  useEffect(() => {
    if (underLaptop && !wasUnder.current) stage.current?.checkLaptop(places[0].line);
    wasUnder.current = underLaptop;
  }, [underLaptop]);

  const start = () => {
    startHunt();
    // The button is gone now, so the keyboard moves on to the one that took its place
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-hiding]')?.focus());
  };

  return (
    <section className="relative isolate overflow-hidden bg-bg text-fg lg:h-[calc(100svh-4rem)] lg:max-h-[1000px] lg:min-h-[640px]">
      <div className="container-page pointer-events-none relative z-10 pt-8 pb-6 sm:pt-12 lg:pt-[7vh]">
        <div className="pointer-events-auto max-w-xl lg:w-[46%] lg:max-w-[34rem]">
          <p className="font-display text-2xl leading-tight sm:text-3xl">{site.name}</p>
          <p className="mt-1 text-base">
            {currentRole.title} at {currentRole.company}, {site.location}
          </p>
          <h1 className="mt-4 text-[3rem] leading-[0.95] sm:text-7xl lg:text-[clamp(3.25rem,5vw,5rem)]">
            Building mobile &amp; web apps used by 1M+ people.
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed sm:text-lg">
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

      <div className="relative h-[27rem] overflow-hidden sm:h-[32rem] lg:absolute lg:inset-0 lg:h-auto">
        <div ref={container} className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${ready ? '' : 'opacity-0'}`} />
        <div className="room-still pointer-events-none absolute inset-0 -z-10" aria-hidden />
        <SpeechBubble ref={bubble} line={line} />
        <div
          ref={label}
          className={`absolute top-0 left-0 w-[calc(100%-1rem)] max-w-md rounded-sm bg-paper px-4 py-3 text-ink shadow-lg transition-opacity duration-300 motion-reduce:transition-none lg:w-72 ${drawer ? 'opacity-100' : 'invisible opacity-0'}`}
        >
          {drawer && project && (
            <>
              <h2 className="text-2xl leading-tight">{project.title}</h2>
              <p className="mt-0.5 text-sm leading-snug">{drawer.line}</p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <Link to={`/work/${project.slug}`} prefetch="intent" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#7a4300] underline underline-offset-4">
                  {drawer.locked ? 'Read the case study' : 'See what I built'} <FiArrowRight aria-hidden />
                </Link>
                {drawer.locked && pulled < pulls.length && (
                  <button
                    type="button"
                    onClick={() => stage.current?.pull()}
                    className="min-h-10 rounded-md bg-ink px-4 text-sm font-medium text-paper transition-colors hover:bg-[#7a4300] lg:w-full"
                  >
                    {pulled ? 'Pull harder' : 'Pull it open'}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
        {ready && (
          <button
            type="button"
            onClick={() => stage.current?.throwNext()}
            className="absolute top-2 left-5 inline-flex min-h-11 items-center rounded-lg bg-[#0f2527] px-5 font-medium text-[#edebe2] ring-1 ring-[#edebe2]/40 transition-colors hover:bg-[#7a4300] sm:left-8 lg:top-auto lg:bottom-6 lg:left-[max(2rem,calc(50%-568px))]"
          >
            Throw him
          </button>
        )}
        <div className={`absolute bottom-6 left-5 sm:left-8 lg:left-[calc(max(2rem,50%-568px)+8.5rem)] ${drawer && !hunting ? 'max-lg:hidden' : ''}`}>
          {hunt.state === 'off' && (ready || still) && (
            <button type="button" onClick={start} className="inline-flex min-h-11 items-center rounded-lg bg-paper px-5 font-medium text-ink shadow transition-colors hover:bg-[#ffb04a]">
              {huntLines.invite}
            </button>
          )}
          {hunting && !underLaptop && <LookButton id="home" label="Look under the laptop" />}
        </div>
        <p aria-live="polite" className="sr-only">
          {result}
          {project && ` A drawer slid open: ${project.title}. ${drawer?.line}`}
          {pulled > 0 && ` He won’t let you open it. ${pulls[pulled - 1].text}`}
        </p>
      </div>
    </section>
  );
}
