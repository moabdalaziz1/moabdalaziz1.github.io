/**
 * The pizza that lasts as long as a visit. Every page somebody opens costs a slice, and he eats a few at his desk.
 * The last slice always stays: it's the one he offers on the Contact page.
 */
export const SLICES = 8;
/** How many he eats at his desk, so that the pages still make a difference. */
const AT_DESK = 3;
/** The pages that cost a slice. Home is where the box is, and Contact is where the last slice is. */
const COSTS = /^\/(work|experience|about)(\/|$)/;
const KEY = 'pizza';

interface Pizza {
  delivered: boolean;
  pages: string[];
  desk: number;
}

let pizza: Pizza | undefined;
/** He has just taken a slice on this page and hasn't eaten it yet. */
let inHand = false;
let last = '';

function load() {
  if (pizza) return pizza;
  try {
    pizza = JSON.parse(sessionStorage.getItem(KEY) ?? '') as Pizza;
  } catch {
    // The first visit, or a browser that remembers nothing
    pizza = { delivered: false, pages: [], desk: 0 };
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

export const slicesLeft = () => Math.max(SLICES - load().pages.length - load().desk, 1);
export const isDelivered = () => load().delivered;
export const isHungry = () => load().desk < AT_DESK && slicesLeft() > 1;

export function deliver() {
  load().delivered = true;
  save();
}

export function eatAtDesk() {
  load().desk++;
  save();
}

/** Somebody opened a page. */
export function visit(path: string) {
  const page = path.replace(/\/+$/, '');
  if (page === last) return;
  last = page;
  const { pages } = load();
  inHand = COSTS.test(page) && !pages.includes(page) && slicesLeft() > 1;
  if (!inHand) return;
  pages.push(page);
  save();
}

/** Whether he has a slice to eat on this page. Only once: then it's gone. */
export function takeSlice() {
  const taken = inHand;
  inHand = false;
  return taken;
}
