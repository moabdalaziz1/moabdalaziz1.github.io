import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import LabOutfits from '../components/LabOutfits';
import type { HeadViewer } from '../scene/head-viewer';
import type { Move } from '../scene/moves';

/** Local test page for the character. `routes.ts` leaves it out of production builds. */
export function meta() {
  return [{ title: 'Lab: the character' }, { name: 'robots', content: 'noindex' }];
}

const views = [
  { label: 'Front', yaw: 0 },
  { label: 'Three-quarter', yaw: 0.65 },
  { label: 'Side', yaw: Math.PI / 2 },
  { label: 'Back', yaw: Math.PI },
];

const moves: Move[] = ['idle', 'wave', 'laugh', 'think', 'dance', 'sleep', 'surprised'];

export default function LabHead() {
  const container = useRef<HTMLDivElement>(null);
  const viewer = useRef<HeadViewer | null>(null);
  const [status, setStatus] = useState('Loading him…');
  const [smiling, setSmiling] = useState(false);
  const [move, setMove] = useState<Move>('idle');
  const [closeUp, setCloseUp] = useState(false);
  const [phone, setPhone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const failed = () => setStatus('He could not be shown in this browser.');
    void import('../scene/head-viewer')
      .then(({ HeadViewer }) => {
        if (cancelled || !container.current) return;
        viewer.current = new HeadViewer(container.current, () => setStatus(''), failed);
        Object.assign(window, { lab: viewer.current });
      })
      .catch(failed);
    return () => {
      cancelled = true;
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, []);

  const button = 'rounded-md border border-line bg-surface px-4 py-2 text-sm font-medium aria-pressed:bg-fg aria-pressed:text-bg';

  return (
    <section className="pb-16">
      <div ref={container} className="h-[68dvh] min-h-[420px] overflow-hidden select-none" />
      <div className="container-page mt-6">
        <h1 className="text-xl font-semibold">Is this you?</h1>
        <p className="mt-1 text-sm text-muted" aria-live="polite">
          {status || 'Drag to spin him. Move the pointer and he watches it.'}
        </p>
        <div role="group" aria-label="Movement" className="mt-4 flex flex-wrap gap-2">
          {moves.map((name) => (
            <button
              key={name}
              type="button"
              className={`${button} capitalize`}
              aria-pressed={move === name}
              onClick={() => {
                viewer.current?.play(name);
                setMove(name);
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <LabOutfits onDress={(outfit) => void viewer.current?.dress(outfit)} />
        <div className="mt-2 flex flex-wrap gap-2">
          {views.map(({ label, yaw }) => (
            <button key={label} type="button" className={button} onClick={() => viewer.current?.face(yaw)}>
              {label}
            </button>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            className={button}
            aria-pressed={closeUp}
            onClick={() => {
              if (viewer.current) viewer.current.full = closeUp;
              setCloseUp(!closeUp);
            }}
          >
            Close-up
          </button>
          <button
            type="button"
            className={button}
            aria-pressed={phone}
            onClick={() => {
              viewer.current?.carry(!phone);
              setPhone(!phone);
              setMove('idle');
            }}
          >
            Carry the phone
          </button>
          <button
            type="button"
            className={button}
            aria-pressed={smiling}
            onClick={() => {
              if (viewer.current) viewer.current.smile = !smiling;
              setSmiling(!smiling);
            }}
          >
            Smile
          </button>
          <button type="button" className={button} onClick={() => viewer.current?.bounce()}>
            Bounce the curls
          </button>
          <Link to="/lab" className="px-4 py-2 text-sm font-medium underline">
            Throw him
          </Link>
        </div>
      </div>
    </section>
  );
}
