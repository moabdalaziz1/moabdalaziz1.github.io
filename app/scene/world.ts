/**
 * The room as the physics sees it: boxes on the x/y plane that faces the camera.
 * One unit is about 10 cm of real room, and the character is 1.5 units tall.
 */
export type SurfaceName = 'desk' | 'keyboard' | 'cup' | 'chair' | 'wall';

export interface Box {
  name: SurfaceName;
  left: number;
  right: number;
  bottom: number;
  top: number;
  /** 0 = lands dead, 1 = keeps all its speed. */
  bounce: number;
  /** 0 = ice, 1 = stops dead. Applied per physics step while touching. */
  grip: number;
}

export const HOME_X = -1.7;
/** Where the invisible wall on the left is, so no throw ends behind the text. */
export const WALL_X = -5.4;
export const CEILING = 9;
export const CHAIR_TOP = -2.4;
/** How far the medical chair sinks when he lands on it. */
export const CHAIR_SINK = 1;

export interface World {
  boxes: Box[];
  keyboard: Box;
  cup: Box;
  seat: Box;
  wall: Box;
}

export function createWorld(): World {
  const keyboard: Box = { name: 'keyboard', left: -0.4, right: 2.8, bottom: 0, top: 0.18, bounce: 0.78, grip: 0.02 };
  const cup: Box = { name: 'cup', left: -3.95, right: -2.85, bottom: 0, top: 1.15, bounce: 0.35, grip: 0.03 };
  const seat: Box = {
    name: 'chair',
    left: 4.3,
    right: 9.2,
    bottom: CHAIR_TOP - 0.5,
    top: CHAIR_TOP,
    bounce: 0.25,
    grip: 0.05,
  };

  const wall: Box = { name: 'wall', left: -14, right: WALL_X, bottom: -8, top: 30, bounce: 0.5, grip: 0.01 };

  return {
    wall,
    keyboard,
    cup,
    seat,
    boxes: [
      { name: 'desk', left: -12, right: 4.5, bottom: -0.6, top: 0, bounce: 0.35, grip: 0.04 },
      keyboard,
      cup,
      seat,
      // Backrest on the right and wall on the left. Both go up past the ceiling,
      // so no throw can leave the room.
      { name: 'chair', left: 9.2, right: 14, bottom: -8, top: 30, bounce: 0.4, grip: 0.02 },
      wall,
      // Safety net under the seat; nothing should ever reach it.
      { name: 'chair', left: -14, right: 14, bottom: -12, top: -5.5, bounce: 0.2, grip: 0.1 },
    ],
  };
}

/** The surface he stands on at a given x. */
export function surfaceAt(world: World, x: number): Box {
  if (x > world.cup.left && x < world.cup.right) return world.cup;
  if (x > world.keyboard.left && x < world.keyboard.right) return world.keyboard;
  if (x > 4.5) return world.seat;
  return world.boxes[0];
}
