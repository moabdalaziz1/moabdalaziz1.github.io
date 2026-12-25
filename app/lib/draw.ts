/** Runs once the page itself has loaded and the browser has nothing better to do. */
export function whenIdle(run: () => void) {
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

let possible: boolean | undefined;

function check() {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (connection?.saveData) return false;
  const context = document.createElement('canvas').getContext('webgl2');
  context?.getExtension('WEBGL_lose_context')?.loseContext();
  return context !== null;
}

/** Visitors who save data, or whose browser can't draw 3D, get still pictures. */
export const canDraw = () => (possible ??= check());

/** The 3D turned out too slow or didn't load: still pictures until the next visit. */
export const stopDrawing = () => void (possible = false);

export const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
