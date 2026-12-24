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
