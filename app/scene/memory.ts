import type { Drawer } from '../data/drawers';
import type { ActorMemory } from './actor';

/** How a visitor left the room on Home. It stays like that as long as the visit, so he comes in only once. */
export interface RoomMemory {
  actor: ActorMemory;
  drawer: Drawer['slug'] | null;
  ajar: Drawer['slug'] | null;
  invites: number;
  cups: number;
  /** Seconds until the pizza comes, and until he gets a slice of it (null: not on his mind). */
  pizzaIn: number;
  sliceIn: number | null;
}

const KEY = 'room';

let room: RoomMemory | null = null;

export function recall() {
  if (room) return room;
  try {
    room = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as RoomMemory | null;
  } catch {
    // A browser that remembers nothing
  }
  return room;
}

export function remember(now: RoomMemory) {
  room = now;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(now));
  } catch {
    // It lasts until the page is reloaded
  }
}
