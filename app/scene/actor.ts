import { MEAL, Performer, type Move } from './moves';
import { JOINTS, STANDING, type Point, type Pose } from './pose';
import { HOME_X, SILL } from './world';

export type ActorState = 'away' | 'entering' | 'standing' | 'strolling' | 'fetching' | 'snacking';

export interface ActorEvents {
  /** He let go of the rope and stands on his desk. */
  onArrived?: () => void;
  /** He finished a cup of coffee. */
  onSip?: () => void;
  /** He took a slice out of the box. */
  onSlice?: () => void;
}

type Snack = 'going' | 'taking' | 'carrying' | 'eating';

/** Where he was and what he was doing. */
export interface ActorMemory {
  state: ActorState;
  root: { x: number; y: number; z: number };
  time: number;
  snack: Snack;
  move: Move;
  moveTime: number;
}

/** Where he stands to show something, and how he shows it. */
export interface Spot {
  x: number;
  move: Move;
}

/** The way in: down the rope outside, onto the sill, a look around, the leap, and the landing. In seconds. */
const ENTRANCE = { slide: 1.25, step: 0.32, look: 0.6, leap: 0.85, land: 0.55 };
const OUTSIDE = { y: 8.6, z: -4.25 };
/** The coffee run: there, the sip, and back. */
const FETCH = { there: 3, sip: 2.1, back: 1.1, x: HOME_X - 0.72 };
/** Next to the pizza, and how long he needs to choose. */
const PIZZA = { x: 2.75, choose: 0.9, take: 0.45 };
/** The front of the desk, clear of the cup and the laptop. He walks there. */
const LANE = 1.5;
const PACE = 4.2;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

/** Where he is and what he is doing. Nobody else decides that: visitors open drawers, and he shows them. */
export class Actor {
  readonly pose: Pose = structuredClone(STANDING);
  readonly performer = new Performer();
  state: ActorState = 'away';
  /** Reduced motion: he changes place with a cut and holds still. */
  private readonly still: boolean;
  private readonly events: ActorEvents;
  private readonly root = { x: SILL.x, y: OUTSIDE.y, z: OUTSIDE.z };
  private spot: Spot | null = null;
  private resting: Move = 'idle';
  private time = 0;
  private snack: Snack = 'going';

  constructor(still: boolean, events: ActorEvents = {}) {
    this.still = still;
    this.events = events;
    this.place(0);
  }

  /** Down the rope and in through the window. */
  arrive() {
    if (this.state !== 'away') return;
    if (this.still) {
      this.goTo(this.spot?.x ?? HOME_X, 0, this.spot ? LANE : 0);
      this.enter('standing');
      this.events.onArrived?.();
    } else {
      this.performer.play('climb');
      this.enter('entering');
    }
  }

  /** What to remember about him, once he has been here. */
  get memory(): ActorMemory | null {
    const { state, root, time, snack, performer } = this;
    if (state === 'away') return null;
    // Whoever saw him on the rope doesn't need to see it again
    if (state === 'entering') return { state: 'standing', root: { x: HOME_X, y: 0, z: 0 }, time: 0, snack, move: this.resting, moveTime: 0 };
    // A wave or a surprise is over by the time somebody comes back
    const move = state === 'standing' ? (this.spot?.move ?? this.resting) : performer.move;
    return { state, root: { ...root }, time, snack, move, moveTime: move === performer.move ? performer.time : 0 };
  }

  /** Goes on where he was, without coming in again. */
  resume({ state, root, time, snack, move, moveTime }: ActorMemory) {
    if (this.state !== 'away') return;
    this.goTo(root.x, root.y, root.z);
    this.enter(state);
    this.time = time;
    this.snack = snack;
    this.performer.resume(move, moveTime);
  }

  /** What he does while he stands around. */
  rest(move: Move) {
    this.resting = move;
    if (this.state === 'standing' && !this.spot) this.play(move);
  }

  /** Sends him along the front of the desk to show something. Without a spot he goes home. */
  guide(spot: Spot | null) {
    this.spot = spot;
    if (this.state === 'away') return;
    if (this.still) this.goTo(spot?.x ?? HOME_X, 0, spot ? LANE : 0);
    else if (spot && (this.state === 'fetching' || this.state === 'snacking')) this.enter('strolling');
  }

  /** Shuffles to the big cup, has a sip and comes back as a person. */
  fetchCoffee() {
    if (this.state !== 'standing' || this.still || this.spot || this.root.z > 0) return;
    this.enter('fetching');
  }

  /** Walks over to the pizza, takes a slice home and eats it there. */
  fetchPizza() {
    if (this.state !== 'standing' || this.still || this.spot || this.root.z > 0) return;
    this.snack = 'going';
    this.enter('snacking');
  }

  /** How long he has been eating the slice in his hand: 0 while he carries it, null without one. */
  get slice() {
    if (this.state !== 'snacking' || this.snack === 'going') return null;
    if (this.snack === 'taking') return this.time > PIZZA.take ? 0 : null;
    return this.snack === 'eating' ? this.time : 0;
  }

  get isSipping() {
    return this.state === 'fetching' && this.time > FETCH.there && this.time < FETCH.there + FETCH.sip;
  }

  /** Where his hand holds the rope, if it does. */
  get rope(): Point | null {
    const { slide, step, look, leap } = ENTRANCE;
    return this.state === 'away' || (this.state === 'entering' && this.time < slide + step + look + leap) ? this.pose.handL : null;
  }

  /** His feet follow his legs instead of the floor. */
  get isInAir() {
    const { slide, step, look, leap } = ENTRANCE;
    return this.state === 'entering' && (this.time < slide || (this.time > slide + step + look && this.time < slide + step + look + leap));
  }

  update(dt: number) {
    this.time += dt;
    if (this.state === 'entering') this.updateEntering();
    else if (this.state === 'strolling') this.updateStrolling(dt);
    else if (this.state === 'fetching') this.updateFetching();
    else if (this.state === 'snacking') this.updateSnacking(dt);
    else if (this.state === 'standing') this.updateStanding();
    this.place(this.still ? 1 : dt);
    if (this.still) this.performer.rewind();
  }

  private enter(state: ActorState) {
    this.state = state;
    this.time = 0;
  }

  private play(move: Move) {
    if (this.performer.move !== move) this.performer.play(move);
  }

  private goTo(x: number, y: number, z: number) {
    Object.assign(this.root, { x, y, z });
  }

  private place(dt: number) {
    const move = this.performer.update(dt);
    for (const j of JOINTS) {
      this.pose[j].x = move[j].x + this.root.x;
      this.pose[j].y = move[j].y + this.root.y;
      this.pose[j].z = (move[j].z ?? 0) + this.root.z;
    }
  }

  private updateEntering() {
    const { slide, step, look, leap, land } = ENTRANCE;
    let t = this.time;
    if (t < slide) {
      const down = 1 - (1 - t / slide) ** 2;
      this.goTo(SILL.x + Math.sin(t * 5) * 0.06, lerp(OUTSIDE.y, SILL.y + 0.3, down), OUTSIDE.z);
    } else if ((t -= slide) < step) {
      const on = ease(t / step);
      this.goTo(SILL.x, lerp(SILL.y + 0.3, SILL.y, on) + Math.sin(on * Math.PI) * 0.2, lerp(OUTSIDE.z, SILL.z, on));
      this.play('perch');
    } else if ((t -= step) < look) {
      this.goTo(SILL.x, SILL.y, SILL.z);
    } else if ((t -= look) < leap) {
      const over = t / leap;
      this.play('leap');
      // High enough to clear the laptop
      this.goTo(lerp(SILL.x, HOME_X, over), SILL.y * (1 - over) + 6 * over * (1 - over), lerp(SILL.z, 0, over));
    } else {
      this.goTo(HOME_X, 0, 0);
      this.play('land');
      if (t - leap < land) return;
      this.performer.play(this.resting);
      this.enter('standing');
      this.events.onArrived?.();
    }
  }

  private updateStanding() {
    const { spot, root } = this;
    if (this.still) return this.play(spot?.move ?? this.resting);
    if (spot ? root.z < LANE || Math.abs(spot.x - root.x) > 0.02 : root.z > 0) this.enter('strolling');
  }

  private updateStrolling(dt: number) {
    const { spot } = this;
    if (!this.walk(spot?.x ?? HOME_X, spot ? LANE : 0, dt)) return;
    this.enter('standing');
    this.play(spot?.move ?? this.resting);
  }

  /** One step along the front of the desk. True once he is there. */
  private walk(x: number, z: number, dt: number) {
    const { root } = this;
    const goal = { x, z };
    const step = PACE * dt;
    this.play('walk');
    // He gets out from between the cup and the laptop before he walks past them
    const clear = !z || root.z > LANE * 0.6;
    root.x += clamp(goal.x - root.x, -step, step) * (clear ? 1 : 0.25);
    if (z || Math.abs(goal.x - root.x) < 0.5) root.z += clamp(goal.z - root.z, -step, step);
    if (Math.abs(goal.x - root.x) > 0.01 || Math.abs(goal.z - root.z) > 0.01) return false;
    this.goTo(goal.x, 0, goal.z);
    return true;
  }

  private updateSnacking(dt: number) {
    const next = (snack: Snack, move: Move) => {
      this.snack = snack;
      this.time = 0;
      this.play(move);
    };
    if (this.snack === 'going') {
      if (this.walk(PIZZA.x, LANE, dt)) next('taking', 'grab');
    } else if (this.snack === 'taking') {
      if (this.time - dt <= PIZZA.take && this.time > PIZZA.take) this.events.onSlice?.();
      if (this.time > PIZZA.choose) next('carrying', 'walk');
    } else if (this.snack === 'carrying') {
      if (this.walk(HOME_X, 0, dt)) next('eating', 'eat');
    } else if (this.time > MEAL) {
      this.enter('standing');
      this.play(this.resting);
    }
  }

  private updateFetching() {
    const { there, sip, back, x } = FETCH;
    const t = this.time;
    if (t < there) this.play('zombie');
    else if (t < there + sip) this.play('sip');
    else if (this.performer.move !== 'walk') {
      this.play('walk');
      this.events.onSip?.();
    }
    const away = t < there ? t / there : 1 - clamp((t - there - sip) / back, 0, 1);
    this.goTo(lerp(HOME_X, x, away), 0, 0);
    if (t < there + sip + back) return;
    this.enter('standing');
    this.play(this.resting);
  }
}
