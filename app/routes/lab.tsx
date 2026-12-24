import { useEffect, useRef, useState } from 'react';
import LabOutfits from '../components/LabOutfits';
import type { Line } from '../data/lines';
import type { Target } from '../scene/actor';
import type { Stage } from '../scene/stage';

/** Local test page for the character. `routes.ts` leaves it out of production builds. */
export function meta() {
  return [{ title: 'Lab: throw test' }, { name: 'robots', content: 'noindex' }];
}

const results: Record<Target, string> = {
  keyboard: 'He landed on the laptop keyboard. He is live.',
  cup: 'He is stuck head first in the coffee cup.',
  chair: 'He is on the medical chair. It is sinking slowly.',
};

const DEFAULTS = { gravity: 30, power: 1 };

export default function Lab() {
  const container = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [line, setLine] = useState<Line | null>(null);
  const [result, setResult] = useState('');
  const [throws, setThrows] = useState(0);
  const [failed, setFailed] = useState(false);
  const [tuning, setTuning] = useState(DEFAULTS);

  useEffect(() => {
    let cancelled = false;
    void import('../scene/stage')
      .then(({ Stage }) => {
        if (cancelled || !container.current || !bubble.current) return;
        stage.current = new Stage({
          container: container.current,
          bubble: bubble.current,
          reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          onSay: setLine,
          onHit: (target, count) => {
            setResult(results[target]);
            setThrows(count);
          },
        });
        // For automated checks on this page only
        Object.assign(window, { lab: stage.current });
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      stage.current?.dispose();
      stage.current = null;
    };
  }, []);

  function tune(next: typeof DEFAULTS) {
    setTuning(next);
    if (stage.current) Object.assign(stage.current.actor, next);
  }

  return (
    <section className="pb-16">
      <div ref={container} className="relative h-[68dvh] min-h-[420px] overflow-hidden select-none">
        <div
          ref={bubble}
          className={`pointer-events-none absolute top-0 left-0 rounded-xl bg-white px-4 py-2 text-center text-[#0f2527] shadow-lg ${line ? '' : 'invisible'}`}
        >
          <p lang={line?.translation ? 'ar' : undefined} dir="auto" className="text-lg font-semibold whitespace-nowrap">
            {line?.text}
          </p>
          {line?.translation && <p className="text-xs whitespace-nowrap">“{line.translation}”</p>}
        </div>
        {failed && <p className="p-8">This browser can’t show the 3D test.</p>}
      </div>

      <div className="container-page mt-6 grid gap-6 sm:grid-cols-[auto_1fr] sm:items-start">
        <div>
          <h1 className="text-xl font-semibold">Throw test</h1>
          <p className="mt-1 max-w-sm text-sm text-muted">Grab him, swing, and let go. Or use the button.</p>
          <LabOutfits onDress={(outfit) => void stage.current?.dress(outfit)} />
          <button
            type="button"
            onClick={() => stage.current?.throwNext()}
            className="mt-4 rounded-md bg-fg px-5 py-2.5 font-medium text-bg"
          >
            Throw him
          </button>
          <p aria-live="polite" className="mt-3 min-h-6 text-sm">
            {result}
          </p>
          <p className="text-sm text-muted">Throws: {throws}</p>
        </div>

        <fieldset className="grid max-w-md gap-4 sm:justify-self-end">
          <legend className="mb-3 text-sm font-semibold">Tune the feel, then tell me the numbers you like</legend>
          <label className="grid gap-1 text-sm">
            Weight: {tuning.gravity} (light to heavy)
            <input
              type="range"
              min={14}
              max={50}
              value={tuning.gravity}
              onChange={(event) => tune({ ...tuning, gravity: Number(event.target.value) })}
            />
          </label>
          <label className="grid gap-1 text-sm">
            Throw strength: {tuning.power.toFixed(1)}
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.1}
              value={tuning.power}
              onChange={(event) => tune({ ...tuning, power: Number(event.target.value) })}
            />
          </label>
          <button type="button" onClick={() => tune(DEFAULTS)} className="justify-self-start text-sm underline">
            Reset
          </button>
        </fieldset>
      </div>
    </section>
  );
}
