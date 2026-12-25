/** The pizza on his desk lasts as long as a visit. It's only on Home. */
export const SLICES = 8;
const KEY = 'pizza';

interface Pizza {
  delivered: boolean;
  eaten: number;
}

let pizza: Pizza | undefined;

function load() {
  if (pizza) return pizza;
  pizza = { delivered: false, eaten: 0 };
  try {
    Object.assign(pizza, JSON.parse(sessionStorage.getItem(KEY) ?? '{}'));
  } catch {
    // A browser that remembers nothing
  }
  return pizza;
}

function save() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(pizza));
  } catch {
    // It lasts until the page is reloaded
  }
}

export const slicesLeft = () => Math.max(SLICES - load().eaten, 0);
export const isDelivered = () => load().delivered;

export function deliver() {
  load().delivered = true;
  save();
}

export function eatSlice() {
  load().eaten++;
  save();
}
