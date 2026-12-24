import { useSyncExternalStore } from 'react';
import { places, type PlaceId } from '../data/hunt';

export interface Hunt {
  state: 'off' | 'on' | 'done';
  found: PlaceId[];
  /** The ending is playing. Not remembered. */
  ending?: boolean;
}

const KEY = 'hunt';
const OFF: Hunt = { state: 'off', found: [] };
const listeners = new Set<() => void>();
let current: Hunt | null = null;

/** Progress is only ever kept in the visitor's own browser. */
function read(): Hunt {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Hunt> | null;
    if (saved?.state !== 'on' && saved?.state !== 'done') return OFF;
    const found = Array.isArray(saved.found) ? saved.found : [];
    return { state: saved.state, found: places.map((place) => place.id).filter((id) => found.includes(id)) };
  } catch {
    return OFF;
  }
}

const get = () => (current ??= read());

function set(next: Hunt) {
  current = next;
  try {
    if (next.state === 'off') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Without storage the hunt lasts until the page is closed
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** `OFF` while prerendering and hydrating, so the pages are the same for everyone. */
export const useHunt = () => useSyncExternalStore(subscribe, get, () => OFF);

export const startHunt = () => set({ state: 'on', found: [] });
export const stopHunt = () => set(OFF);
export const finishHunt = () => set({ ...get(), state: 'done', ending: true });
export const closeEnding = () => set({ ...get(), ending: false });
export function checkPlace(id: PlaceId) {
  const { state, found } = get();
  if (state === 'on' && !found.includes(id)) set({ state, found: [...found, id] });
}

/** Where the flashlight is on screen. Whoever draws him keeps it up to date; null when he isn't drawn. */
export const torch: { origin: { x: number; y: number } | null } = { origin: null };
