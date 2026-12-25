import { Performer, type Move } from './moves';
import { JOINTS, Ragdoll, STANDING, STEP, type Point, type Pose } from './ragdoll';
import { CHAIR_SINK, CHAIR_TOP, HOME_X, WALL_X, createWorld, surfaceAt } from './world';

export type Target = 'keyboard' | 'cup' | 'chair';
export type ActorState = 'standing' | 'held' | 'flying' | 'cupped' | 'gettingUp' | 'hopping' | 'strolling' | 'fetching';

export interface ActorEvents {
  /** He reached one of the things worth hitting. Fires once per throw and target. */
  onHit?: (target: Target) => void;
  /** Any hard contact, for camera shake. */
  onImpact?: (speed: number) => void;
  /** He finished a cup of coffee. */
  onSip?: () => void;
  /** Back on his feet after a throw. */
  onRecovered?: (where: Target | 'desk') => void;
}

const MAX_SPEED = 24;
const HAIR_LENGTH = 0.45;
const CUP_TIME = 2.2;
const KEYBOARD_BOUNCE = 0.78;
const GET_UP_TIME = 0.75;
/** The coffee run: there, the sip, and back. */
const FETCH = { there: 3, sip: 2.1, back: 1.1, x: HOME_X - 0.72 };
/** The front of the desk, clear of the cup and the laptop. He walks there. */
const LANE = 1.5;
const PACE = 4.2;

const copyPose = (pose: Pose): Pose =>
  Object.fromEntries(JOINTS.map((j) => [j, { x: pose[j].x, y: pose[j].y, z: pose[j].z ?? 0 }])) as Pose;
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const ease = (t: number) => t * t * (3 - 2 * t);

/** Where he stands to show something, and how he shows it. */
export interface Spot {
  x: number;
  move: Move;
}

/** Who he is right now: carried, flying, stuck in a cup or pretending nothing happened. */
export class Actor {
  readonly world = createWorld();
  readonly ragdoll = new Ragdoll();
  readonly pose: Pose = copyPose(STANDING);
  /** Plays his movements while he stands. */
  performer = new Performer();
  state: ActorState = 'standing';
  live = false;
  gravity = 30;
  power = 1;
  throws = 0;
  /** Where the pointer holds his hair, while he is being carried. */
  grip: Point | null = null;

  private readonly events: ActorEvents;
  private root: Point = { x: HOME_X, y: 0 };
  private spot: Spot | null = null;
  private resting: Move = 'idle';
  private stateTime = 0;
  private restTime = 0;
  private hitStop = 0;
  private accumulator = 0;
  private from: Pose = copyPose(STANDING);
  private hold: Point = { x: 0, y: 0 };
  private samples: { x: number; y: number; t: number }[] = [];
  private hits = new Set<Target>();
  private foundKeyboard = false;
  private onChair = false;
  private offChairTime = 1;
  /** Reduced motion: he changes place with a cut and holds still. */
  still = false;

  constructor(events: ActorEvents = {}) {
    this.events = events;
    this.standAt(HOME_X);
  }

  private enter(state: ActorState) {
    if (state === 'standing') this.performer = new Performer(this.resting);
    this.state = state;
    this.stateTime = 0;
    this.restTime = 0;
  }

  private standAt(x: number) {
    this.root = { x, y: surfaceAt(this.world, x).top };
    this.placeStanding();
  }

  private placeStanding() {
    for (const j of JOINTS) {
      this.pose[j].x = STANDING[j].x + this.root.x;
      this.pose[j].y = STANDING[j].y + this.root.y;
      this.pose[j].z = 0;
    }
  }

  /** What he does while he stands around. */
  rest(move: Move) {
    this.resting = move;
    if (this.state === 'standing' && !this.spot && this.performer.move !== move) this.performer.play(move);
  }

  // --- Showing things --------------------------------------------------------

  /** Sends him along the front of the desk to show something. Without a spot he goes home. */
  guide(spot: Spot | null) {
    this.spot = spot;
    if (this.still) {
      this.root = spot ? { x: spot.x, y: 0, z: LANE } : { x: HOME_X, y: 0 };
      this.live = false;
      this.enter('standing');
    } else if (spot && this.state === 'fetching') this.enter('strolling');
  }

  private updateStrolling(dt: number) {
    const { root, spot } = this;
    const z = root.z ?? 0;
    const goal = { x: spot?.x ?? HOME_X, z: spot ? LANE : 0 };
    const step = PACE * dt;
    // He gets out from between the cup and the laptop before he walks past them
    const clear = !spot || z > LANE * 0.6;
    root.x += clamp(goal.x - root.x, -step, step) * (clear ? 1 : 0.25);
    if (spot || Math.abs(goal.x - root.x) < 0.5) root.z = z + clamp(goal.z - z, -step, step);
    if (this.performer.move !== 'walk') this.performer.play('walk');
    this.placeMoving(dt);
    if (Math.abs(goal.x - root.x) > 0.01 || Math.abs(goal.z - (root.z ?? 0)) > 0.01) return;
    this.state = 'standing';
    this.stateTime = 0;
    this.performer.play(spot?.move ?? this.resting);
  }

  private placeMoving(dt: number) {
    const move = this.performer.update(dt);
    for (const j of JOINTS) {
      this.pose[j].x = move[j].x + this.root.x;
      this.pose[j].y = move[j].y + this.root.y;
      this.pose[j].z = (move[j].z ?? 0) + (this.root.z ?? 0);
    }
  }

  /** Steps back into the plane of the physics, above whatever stands there. */
  private leaveSpot() {
    const { x, z = 0 } = this.root;
    if (z > 0.1 && (this.state === 'standing' || this.state === 'strolling')) {
      const lift = surfaceAt(this.world, x).top + 0.08;
      for (const j of JOINTS) this.pose[j].y += lift;
      // He may be further left than a throw ever takes him
      this.world.wall.right = Math.min(WALL_X, x - 0.8);
    }
    this.root.z = 0;
    this.spot = null;
  }

  // --- Coffee --------------------------------------------------------------

  /** Shuffles to the big cup, has a sip and comes back as a person. */
  fetchCoffee() {
    if (this.state !== 'standing' || this.still || this.spot || Math.abs(this.root.x - HOME_X) > 0.3) return;
    this.enter('fetching');
    this.performer.play('zombie');
  }

  get isSipping() {
    return this.state === 'fetching' && this.stateTime > FETCH.there && this.stateTime < FETCH.there + FETCH.sip;
  }

  private updateFetching(dt: number) {
    const { there, sip, back, x } = FETCH;
    const t = this.stateTime;
    const move = t < there ? 'zombie' : t < there + sip ? 'sip' : 'walk';
    if (this.performer.move !== move) {
      if (move === 'walk') this.events.onSip?.();
      this.performer.play(move);
    }
    const away = t < there ? t / there : 1 - clamp((t - there - sip) / back, 0, 1);
    this.root = { x: HOME_X + (x - HOME_X) * away, y: 0 };
    const pose = this.performer.update(dt);
    for (const j of JOINTS) {
      this.pose[j].x = pose[j].x + this.root.x;
      this.pose[j].y = pose[j].y;
      this.pose[j].z = pose[j].z;
    }
    if (t < there + sip + back) return;
    this.root = { x: HOME_X, y: 0 };
    this.enter('standing');
  }

  /** On his way in from another page: he was in the cup. */
  startInCup() {
    this.from = copyPose(this.pose);
    this.hits.add('cup');
    this.enter('cupped');
    // Most of the wait is over already
    this.stateTime = CUP_TIME - 0.5;
    this.poseInCup(1, 0);
  }

  // --- Being picked up ---------------------------------------------------

  grab(at: Point, time: number) {
    this.leaveSpot();
    if (this.state !== 'flying') this.ragdoll.setPose(this.pose);
    this.still = false;
    this.grip = { ...at };
    this.hold = { x: this.ragdoll.points.head.x, y: this.ragdoll.points.head.y };
    this.samples = [{ ...at, t: time }];
    this.enter('held');
  }

  drag(to: Point, time: number) {
    if (this.state !== 'held') return;
    this.grip = { ...to };
    this.samples.push({ ...to, t: time });
    while (this.samples.length > 2 && time - this.samples[0].t > 90) this.samples.shift();
  }

  release(time: number) {
    if (this.state !== 'held') return;
    const first = this.samples[0];
    const last = this.samples[this.samples.length - 1];
    const seconds = (last.t - first.t) / 1000;
    // Holding still before letting go means "drop", not "throw"
    const moving = seconds > 0.01 && time - last.t < 80;
    let vx = moving ? ((last.x - first.x) / seconds) * this.power : 0;
    let vy = moving ? ((last.y - first.y) / seconds) * this.power : 0;
    const speed = Math.hypot(vx, vy);
    if (speed > MAX_SPEED) {
      vx *= MAX_SPEED / speed;
      vy *= MAX_SPEED / speed;
    }
    if (speed > 4) ({ x: vx, y: vy } = this.steer(vx, vy));
    // A gentle drop isn't a throw
    else this.throws--;
    this.fly(vx, vy, clamp(-vx * 0.35, -5, 5));
  }

  /** The "Throw him" button. */
  throwAt(target: Target) {
    if (this.state === 'held') return;
    this.leaveSpot();
    if (this.state !== 'flying') this.ragdoll.setPose(this.pose);
    const aim = this.targetPoint(target);
    const vy = Math.max(target === 'cup' ? 11 : 12.5, this.liftToClear(aim.y));
    this.fly(this.speedToReach(aim, vy) ?? 0, vy, target === 'cup' ? 1.5 : -3);
  }

  /** The same button for visitors who prefer reduced motion: a cut, no flight. */
  placeAt(target: Target) {
    this.leaveSpot();
    this.throws++;
    this.still = true;
    this.hits.clear();
    this.live = target === 'keyboard';
    if (target === 'cup') {
      this.enter('cupped');
      this.poseInCup(1, 0);
    } else {
      this.standAt(this.targetPoint(target).x);
      this.enter('standing');
    }
    this.events.onHit?.(target);
  }

  private fly(vx: number, vy: number, spin: number) {
    this.ragdoll.launch(vx, vy, 0.35, spin);
    this.throws++;
    this.grip = null;
    this.still = false;
    this.live = false;
    this.hits.clear();
    this.world.keyboard.bounce = KEYBOARD_BOUNCE;
    this.enter('flying');
  }

  // --- Aiming ------------------------------------------------------------

  private targetPoint(target: Target): Point {
    const box = target === 'keyboard' ? this.world.keyboard : target === 'cup' ? this.world.cup : this.world.seat;
    return { x: (box.left + box.right) / 2, y: box.top + 0.4 };
  }

  private flightTime(vy: number, toY: number): number | null {
    const drop = this.ragdoll.center().y - toY;
    const root = vy * vy + 2 * this.gravity * drop;
    return root < 0 ? null : (vy + Math.sqrt(root)) / this.gravity;
  }

  /** Upward speed that gets him well above a height, such as the desk when he starts from the chair. */
  private liftToClear(y: number) {
    const rise = Math.max(0, y - this.ragdoll.center().y);
    return rise ? Math.sqrt(2 * this.gravity * (rise + 1.6)) : 0;
  }

  private speedToReach(aim: Point, vy: number): number | null {
    const time = this.flightTime(vy, aim.y);
    return time ? (aim.x - this.ragdoll.center().x) / time : null;
  }

  /** Nudges a throw towards something worth hitting, without overruling the visitor. */
  private steer(vx: number, vy: number): Point {
    const x = this.ragdoll.center().x;

    if (!this.foundKeyboard) {
      const aim = this.targetPoint('keyboard');
      const against = Math.sign(vx) !== Math.sign(aim.x - x) && Math.abs(vx) > 4;
      if (!against) {
        const least = Math.max(9, this.liftToClear(aim.y));
        const lift = clamp(vy, least, Math.max(15, least));
        return { x: this.speedToReach(aim, lift) ?? vx, y: lift };
      }
    }

    let best: Point = { x: vx, y: vy };
    let bestMiss = 2;
    for (const target of ['keyboard', 'cup', 'chair'] as const) {
      const aim = this.targetPoint(target);
      const time = this.flightTime(vy, aim.y);
      const needed = this.speedToReach(aim, vy);
      if (!time || needed === null) continue;
      const miss = Math.abs(x + vx * time - aim.x);
      if (miss < bestMiss && Math.abs(needed - vx) < 2 + Math.abs(vx) * 0.35) {
        bestMiss = miss;
        best = { x: needed, y: vy };
      }
    }
    return best;
  }

  // --- Every frame -------------------------------------------------------

  update(seconds: number) {
    const dt = Math.min(seconds, 0.05);
    this.stateTime += dt;
    this.updateChair(dt);
    // Whatever happens to him, he comes back to the plane of the desk
    if (this.state !== 'standing' && this.state !== 'strolling') for (const j of JOINTS) this.pose[j].z = (this.pose[j].z ?? 0) * Math.exp(-dt * 12);

    if (this.state === 'held' || this.state === 'flying') this.simulate(dt);
    else if (this.state === 'cupped') this.updateCupped();
    else if (this.state === 'gettingUp') this.updateGettingUp();
    else if (this.state === 'hopping') this.updateHopping();
    else if (this.state === 'strolling') this.updateStrolling(dt);
    else if (this.state === 'fetching') this.updateFetching(dt);
    else this.updateStanding(dt);
  }

  private simulate(dt: number) {
    // A few almost frozen frames sell a hard landing
    const scale = this.hitStop > 0 ? 0.05 : 1;
    this.hitStop -= dt;
    this.accumulator += dt * scale;

    while (this.accumulator >= STEP) {
      this.accumulator -= STEP;
      if (this.state === 'held') this.carry();
      const impact = this.ragdoll.step(this.gravity, this.world.boxes, this.state === 'held' ? this.hold : null);
      if (this.state !== 'flying') continue;

      if (impact && impact.speed > 3) {
        this.events.onImpact?.(impact.speed);
        if (impact.surface === 'keyboard') this.hit('keyboard');
        if (impact.surface === 'chair') this.hit('chair');
      }
      if (this.isInCup()) {
        this.from = copyPose(this.ragdoll.points);
        this.enter('cupped');
        this.hit('cup');
        return;
      }
    }

    for (const j of JOINTS) {
      this.pose[j].x = this.ragdoll.points[j].x;
      this.pose[j].y = this.ragdoll.points[j].y;
    }

    if (this.state === 'flying') {
      this.restTime = this.ragdoll.maxSpeed() < 1.2 ? this.restTime + dt : 0;
      if (this.restTime > 0.35 || this.stateTime > 6) {
        this.from = copyPose(this.pose);
        const surface = surfaceAt(this.world, this.ragdoll.center().x);
        this.root = {
          x: clamp(this.ragdoll.center().x, Math.max(surface.left, this.world.wall.right + 0.4) + 0.35, Math.min(surface.right, 9) - 0.35),
          y: surface.top,
        };
        this.enter('gettingUp');
      }
    }
  }

  private hit(target: Target) {
    if (this.hits.has(target)) return;
    this.hits.add(target);
    if (target === 'keyboard') {
      this.foundKeyboard = true;
      this.live = true;
      this.hitStop = 0.09;
      // One big bounce, then he settles
      this.world.keyboard.bounce = 0.45;
    }
    this.events.onHit?.(target);
  }

  private carry() {
    if (!this.grip) return;
    const x = clamp(this.grip.x, this.world.wall.right + 0.4, 8.7);
    const y = clamp(this.grip.y - HAIR_LENGTH, surfaceAt(this.world, x).top + 0.4, 8);
    // The head trails the pointer a little, which is what stretches the curls
    this.hold.x += (x - this.hold.x) * 0.14;
    this.hold.y += (y - this.hold.y) * 0.14;
    const kick = Math.sin(this.stateTime * 13);
    this.ragdoll.kick('footL', kick * 0.09, 0);
    this.ragdoll.kick('footR', -kick * 0.09, 0);
  }

  private isInCup() {
    if (this.hits.has('cup')) return false;
    const { cup } = this.world;
    const c = this.ragdoll.center();
    const head = this.ragdoll.points.head;
    const over = c.x > cup.left - 0.1 && c.x < cup.right + 0.1;
    return over && Math.min(c.y, head.y) < cup.top + 0.5 && this.ragdoll.velocity().y < 0.5;
  }

  /** Head first in the cup, legs in the air. */
  private poseInCup(blend: number, kick: number) {
    const { cup } = this.world;
    const x = (cup.left + cup.right) / 2;
    for (const j of JOINTS) {
      const s = STANDING[j];
      const isLeg = j.startsWith('knee') || j.startsWith('foot');
      const side = j.endsWith('L') ? 1 : -1;
      const swing = isLeg ? Math.sin(kick * 16) * side * (j.startsWith('foot') ? 0.16 : 0.07) : 0;
      // Arms fold in, so they stay inside the cup
      const width = j.startsWith('elbow') || j.startsWith('hand') ? 0.6 : 1;
      const tx = x - s.x * width + swing;
      const ty = cup.top - 0.4 + (1.2 - s.y);
      this.pose[j].x = this.from[j].x + (tx - this.from[j].x) * blend;
      this.pose[j].y = this.from[j].y + (ty - this.from[j].y) * blend;
    }
  }

  private updateCupped() {
    if (this.still) return;
    this.poseInCup(ease(clamp(this.stateTime / 0.14, 0, 1)), this.stateTime);
    if (this.stateTime < CUP_TIME) return;
    this.ragdoll.setPose(this.pose);
    this.ragdoll.launch(2.3, 8.5, 0, -5.5);
    this.enter('flying');
  }

  private updateGettingUp() {
    this.root.y = surfaceAt(this.world, this.root.x).top;
    const t = clamp(this.stateTime / GET_UP_TIME, 0, 1);
    for (const j of JOINTS) {
      // Feet find the ground first, the head arrives last
      const delay = (STANDING[j].y / 1.2) * 0.35;
      const blend = ease(clamp((t - delay) / 0.65, 0, 1));
      this.pose[j].x = this.from[j].x + (STANDING[j].x + this.root.x - this.from[j].x) * blend;
      this.pose[j].y = this.from[j].y + (STANDING[j].y + this.root.y - this.from[j].y) * blend;
    }
    if (t === 1) {
      this.enter('standing');
      const surface = surfaceAt(this.world, this.root.x).name;
      this.events.onRecovered?.(surface === 'wall' ? 'desk' : surface);
    }
  }

  private updateStanding(dt: number) {
    const { spot } = this;
    if (this.still && spot) {
      if (this.performer.move !== spot.move) this.performer.play(spot.move);
      this.placeMoving(1);
      this.performer.rewind();
      return;
    }
    const inFront = (this.root.z ?? 0) > 0;
    if (inFront) {
      if (!spot || Math.abs(spot.x - this.root.x) > 0.02) this.enterStroll();
      else {
        if (this.performer.move !== spot.move) this.performer.play(spot.move);
        this.placeMoving(dt);
      }
      return;
    }
    this.root.y = surfaceAt(this.world, this.root.x).top;
    if (this.still) {
      this.placeStanding();
      return;
    }

    this.placeMoving(dt);
    const away = Math.abs(this.root.x - HOME_X) > 0.3;
    if (spot && !away) return this.enterStroll();

    // The chair joke needs time: he sinks all the way before leaving
    const wait = spot ? 0.3 : this.onChair ? 4.2 : 2.6;
    if (away && this.stateTime > wait) {
      this.from = copyPose(this.pose);
      this.enter('hopping');
    }
  }

  private enterStroll() {
    this.enter('strolling');
    this.performer.play('walk');
  }

  /** One proud leap back to his spot. */
  private updateHopping() {
    const startX = this.root.x;
    const startY = this.root.y;
    const duration = 0.6 + Math.abs(startX - HOME_X) * 0.05;
    const crouch = 0.18;
    const t = clamp((this.stateTime - crouch) / duration, 0, 1);
    const x = startX + (HOME_X - startX) * t;
    const height = Math.max(startY, 0) - Math.min(startY, 0) * 0.6 + 1.3;
    const y = startY * (1 - t) + 4 * height * t * (1 - t);
    const air = Math.sin(Math.PI * t);
    const squash = this.stateTime < crouch ? Math.sin((this.stateTime / crouch) * Math.PI) * 0.14 : 0;

    for (const j of JOINTS) {
      const s = STANDING[j];
      const side = Math.sign(s.x);
      let px = s.x;
      let py = s.y - squash * (s.y / 1.2);
      if (j.startsWith('hand')) {
        px += side * 0.12 * air;
        py += 0.55 * air;
      } else if (j.startsWith('elbow')) {
        px += side * 0.06 * air;
        py += 0.22 * air;
      } else if (j.startsWith('foot') || j.startsWith('knee')) {
        py += 0.12 * air;
      }
      this.pose[j].x = x + px;
      this.pose[j].y = y + py;
    }

    if (t === 1) {
      this.root = { x: HOME_X, y: 0 };
      this.world.wall.right = WALL_X;
      this.live = false;
      this.enter('standing');
    }
  }

  /** The medical chair sinks slowly under him and comes back up when he leaves. */
  private updateChair(dt: number) {
    const { seat } = this.world;
    const feet = Math.min(this.pose.footL.y, this.pose.footR.y, this.pose.head.y - 0.3);
    const touching = this.pose.head.x > 4.5 && feet < seat.top + 0.3 && this.state !== 'held' && this.state !== 'hopping';
    this.offChairTime = touching ? 0 : this.offChairTime + dt;
    this.onChair = this.offChairTime < 0.4;

    const goal = this.onChair ? CHAIR_TOP - CHAIR_SINK : CHAIR_TOP;
    const speed = this.onChair ? 0.32 : 1.6;
    seat.top += clamp(goal - seat.top, -speed * dt, speed * dt);
    seat.bottom = seat.top - 0.5;
  }

  /** The movement he is playing, or nothing while he is thrown, stuck or holding still. */
  get frame() {
    const moving = this.state === 'standing' || this.state === 'fetching' || this.state === 'strolling';
    return moving && (!this.still || this.spot) ? this.performer.frame : undefined;
  }

  get isOnChair() {
    return this.onChair;
  }
}
