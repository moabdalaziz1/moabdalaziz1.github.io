import { CEILING, type Box, type SurfaceName } from './world';

/** Order matters: the renderer and the poses index into the same list. */
export const JOINTS = [
  'head',
  'shoulderL',
  'shoulderR',
  'hipL',
  'hipR',
  'elbowL',
  'elbowR',
  'handL',
  'handR',
  'kneeL',
  'kneeR',
  'footL',
  'footR',
] as const;
export type Joint = (typeof JOINTS)[number];

export interface Point {
  x: number;
  y: number;
  /** Towards the camera. The physics ignores it; only his own movements use it. */
  z?: number;
}
export type Pose = Record<Joint, Point>;

/** Standing pose. The origin is on the ground between his feet. */
export const STANDING: Pose = {
  head: { x: 0, y: 1.2 },
  shoulderL: { x: -0.215, y: 0.82 },
  shoulderR: { x: 0.215, y: 0.82 },
  hipL: { x: -0.09, y: 0.53 },
  hipR: { x: 0.09, y: 0.53 },
  elbowL: { x: -0.315, y: 0.61 },
  elbowR: { x: 0.315, y: 0.61 },
  handL: { x: -0.335, y: 0.39 },
  handR: { x: 0.335, y: 0.39 },
  kneeL: { x: -0.105, y: 0.3 },
  kneeR: { x: 0.105, y: 0.3 },
  footL: { x: -0.12, y: 0.07 },
  footR: { x: 0.12, y: 0.07 },
};

const RADIUS: Record<Joint, number> = {
  head: 0.33,
  shoulderL: 0.13,
  shoulderR: 0.13,
  hipL: 0.11,
  hipR: 0.11,
  elbowL: 0.07,
  elbowR: 0.07,
  handL: 0.08,
  handR: 0.08,
  kneeL: 0.08,
  kneeR: 0.08,
  footL: 0.07,
  footR: 0.07,
};

/** Heavy head and body, light limbs: the limbs trail behind and flop. */
const MASS: Record<Joint, number> = {
  head: 3,
  shoulderL: 2,
  shoulderR: 2,
  hipL: 2,
  hipR: 2,
  elbowL: 0.7,
  elbowR: 0.7,
  handL: 0.5,
  handR: 0.5,
  kneeL: 0.8,
  kneeR: 0.8,
  footL: 0.7,
  footR: 0.7,
};

const LINKS: [Joint, Joint][] = [
  // Torso box with cross braces, so it stays a torso
  ['shoulderL', 'shoulderR'],
  ['hipL', 'hipR'],
  ['shoulderL', 'hipL'],
  ['shoulderR', 'hipR'],
  ['shoulderL', 'hipR'],
  ['shoulderR', 'hipL'],
  // Neck, braced to the hips so the head can't fold into the chest
  ['head', 'shoulderL'],
  ['head', 'shoulderR'],
  ['head', 'hipL'],
  ['head', 'hipR'],
  // Limbs
  ['shoulderL', 'elbowL'],
  ['elbowL', 'handL'],
  ['shoulderR', 'elbowR'],
  ['elbowR', 'handR'],
  ['hipL', 'kneeL'],
  ['kneeL', 'footL'],
  ['hipR', 'kneeR'],
  ['kneeR', 'footR'],
];

interface Particle extends Point {
  joint: Joint;
  px: number;
  py: number;
  invMass: number;
  radius: number;
}

export interface Impact {
  surface: SurfaceName;
  speed: number;
}

const ITERATIONS = 6;
export const STEP = 1 / 240;

/** A 2D Verlet ragdoll. The scene draws it in 3D, facing the camera. */
export class Ragdoll {
  readonly points = {} as Record<Joint, Particle>;
  private readonly list: Particle[];
  private readonly links: { a: Particle; b: Particle; length: number }[];

  constructor() {
    for (const joint of JOINTS) {
      const { x, y } = STANDING[joint];
      this.points[joint] = { joint, x, y, px: x, py: y, invMass: 1 / MASS[joint], radius: RADIUS[joint] };
    }
    this.list = JOINTS.map((joint) => this.points[joint]);
    this.links = LINKS.map(([a, b]) => ({
      a: this.points[a],
      b: this.points[b],
      length: Math.hypot(STANDING[a].x - STANDING[b].x, STANDING[a].y - STANDING[b].y),
    }));
  }

  setPose(pose: Pose) {
    for (const p of this.list) {
      p.x = p.px = pose[p.joint].x;
      p.y = p.py = pose[p.joint].y;
    }
  }

  /** Middle of the torso. */
  center(): Point {
    const { shoulderL, shoulderR, hipL, hipR } = this.points;
    return {
      x: (shoulderL.x + shoulderR.x + hipL.x + hipR.x) / 4,
      y: (shoulderL.y + shoulderR.y + hipL.y + hipR.y) / 4,
    };
  }

  velocity(): Point {
    let x = 0;
    let y = 0;
    let mass = 0;
    for (const p of this.list) {
      const m = 1 / p.invMass;
      x += (p.x - p.px) * m;
      y += (p.y - p.py) * m;
      mass += m;
    }
    return { x: x / mass / STEP, y: y / mass / STEP };
  }

  /** Fastest joint, used to tell when he has stopped moving. */
  maxSpeed(): number {
    let max = 0;
    for (const p of this.list) max = Math.max(max, Math.hypot(p.x - p.px, p.y - p.py));
    return max / STEP;
  }

  /**
   * Launch the whole body. `keep` is how much of each limb's own motion survives,
   * and `spin` (radians per second) turns him around his middle.
   */
  launch(vx: number, vy: number, keep = 0.35, spin = 0) {
    const old = this.velocity();
    const c = this.center();
    for (const p of this.list) {
      const ownX = (p.x - p.px) / STEP - old.x;
      const ownY = (p.y - p.py) / STEP - old.y;
      p.px = p.x - (vx + ownX * keep - (p.y - c.y) * spin) * STEP;
      p.py = p.y - (vy + ownY * keep + (p.x - c.x) * spin) * STEP;
    }
  }

  kick(joint: Joint, vx: number, vy: number) {
    const p = this.points[joint];
    p.px -= vx * STEP;
    p.py -= vy * STEP;
  }

  /**
   * One physics step. `hold` pins the head to the pointer while he is being carried.
   * Returns the hardest hit of the step, if any.
   */
  step(gravity: number, boxes: Box[], hold: Point | null): Impact | null {
    const drag = hold ? 0.994 : 0.9995;
    for (const p of this.list) {
      const vx = (p.x - p.px) * drag;
      const vy = (p.y - p.py) * drag;
      p.px = p.x;
      p.py = p.y;
      p.x += vx;
      p.y += vy - gravity * STEP * STEP;
    }

    const head = this.points.head;
    for (let i = 0; i < ITERATIONS; i++) {
      if (hold) {
        head.x = hold.x;
        head.y = hold.y;
      }
      for (const { a, b, length } of this.links) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy) || 1e-6;
        const wa = hold && a === head ? 0 : a.invMass;
        const wb = hold && b === head ? 0 : b.invMass;
        const shift = (distance - length) / distance / (wa + wb);
        a.x += dx * shift * wa;
        a.y += dy * shift * wa;
        b.x -= dx * shift * wb;
        b.y -= dy * shift * wb;
      }
    }

    let hardest: Impact | null = null;
    for (const p of this.list) {
      if (p.y > CEILING) {
        p.y = CEILING;
        p.py = Math.max(p.py, p.y);
      }
      for (const box of boxes) {
        const speed = collide(p, box);
        if (speed > (hardest?.speed ?? 0)) hardest = { surface: box.name, speed };
      }
    }
    return hardest;
  }
}

/** Pushes a joint out of a box. Returns how fast it hit, or 0. */
function collide(p: Particle, box: Box): number {
  const r = p.radius;
  if (p.x <= box.left - r || p.x >= box.right + r || p.y <= box.bottom - r || p.y >= box.top + r) return 0;

  const vx = p.x - p.px;
  const vy = p.y - p.py;
  let nx = 0;
  let ny = 0;

  const nearestX = Math.min(Math.max(p.x, box.left), box.right);
  const nearestY = Math.min(Math.max(p.y, box.bottom), box.top);
  const dx = p.x - nearestX;
  const dy = p.y - nearestY;

  if (dx !== 0 || dy !== 0) {
    // The center is outside: push away from the nearest edge or corner
    const distance = Math.hypot(dx, dy);
    if (distance >= r) return 0;
    nx = dx / distance;
    ny = dy / distance;
    p.x = nearestX + nx * r;
    p.y = nearestY + ny * r;
  } else {
    // The center is inside: leave through the closest side
    const toLeft = p.x - box.left;
    const toRight = box.right - p.x;
    const toTop = box.top - p.y;
    const toBottom = p.y - box.bottom;
    const least = Math.min(toLeft, toRight, toTop, toBottom);
    if (least === toTop) {
      ny = 1;
      p.y = box.top + r;
    } else if (least === toLeft) {
      nx = -1;
      p.x = box.left - r;
    } else if (least === toRight) {
      nx = 1;
      p.x = box.right + r;
    } else {
      ny = -1;
      p.y = box.bottom - r;
    }
  }

  const into = vx * nx + vy * ny;
  if (into >= 0) {
    p.px = p.x - vx;
    p.py = p.y - vy;
    return 0;
  }
  const speed = -into / STEP;
  // Slow contacts don't bounce, otherwise he would jitter forever
  const bounce = speed > 1.5 ? box.bounce : 0;
  const slideX = (vx - into * nx) * (1 - box.grip);
  const slideY = (vy - into * ny) * (1 - box.grip);
  p.px = p.x - (slideX - into * nx * bounce);
  p.py = p.y - (slideY - into * ny * bounce);
  return speed;
}
