import * as THREE from 'three';
import type { Moment } from '../lib/moments';
import { slicesLeft, takeSlice } from '../lib/pizza';
import { doors, plug, type Door, type DoorId } from './doors';
import { MEAL, type Move } from './moves';
import { PizzaBox, Slice, lastSlice } from './pizza';
import { paperSheet } from './props';
import { SmallScene, clamp } from './small';

export interface CornerOptions {
  container: HTMLElement;
  page: DoorId;
  still: boolean;
}

/** After this long without a visitor doing anything, he takes five minutes. */
const NAP_AFTER = 40;
/** The wall behind the things that hang on it, and where it meets the desk in the picture (`.room-desk`). */
const WALL = { z: -0.36, bottom: -0.08, desk: 0 };
/** Slower than this (in seconds per frame) and he holds still once he has arrived. */
const SLOW = 1 / 24;

/** His corner of a page. He comes in the wrong way, and then mostly behaves. */
export class Corner extends SmallScene {
  private readonly page: DoorId;
  private readonly door: Door;
  private readonly him = new THREE.Group();
  private readonly held: THREE.Group | null;
  private readonly sheet = paperSheet();
  private readonly slice = new Slice();
  /** On the Contact page: the last one, for whoever writes to him. It comes out of the screen. */
  private readonly gift: THREE.Group | null;
  private hungry = false;
  private meal: number | null = null;
  private readonly pointer = { x: 0, y: 0 };
  private readonly abort = new AbortController();
  private time = 0;
  private sheetFor = 0;
  private busyFor = 0;
  private quiet = 0;
  private napped = false;
  private frames = 0;
  private frameTime = 0;

  constructor({ container, page, still }: CornerOptions) {
    const door = doors[page]();
    super(container, still, door.outfit, 'idle');
    this.page = page;
    this.door = door;
    this.camera.position.set(0, 1.5, 7.1);
    this.camera.lookAt(0, 1.1, 0);
    this.him.add(this.doll.group);
    this.sheet.visible = false;
    this.held = page === 'lost' ? plug() : null;
    if (this.held) this.him.add(this.held);
    this.him.add(this.slice.group);
    this.gift = page === 'contact' ? lastSlice() : null;
    this.scene.add(this.him, door.props, this.sheet);
    if (this.gift) this.scene.add(this.gift);
    else {
      // Whoever ends up on the 404 page is too late
      const box = new PizzaBox(page === 'lost' ? 0 : slicesLeft());
      box.group.scale.setScalar(0.62);
      box.group.position.set(1.36, 0.16, 0.15);
      box.group.rotation.set(0.62, -0.12, 0);
      this.scene.add(box.group);
      box.group.name = 'pizza';
    }
    this.hungry = takeSlice() && !still;
    this.scene.traverse((object) => {
      // The gift floats in front of the screen, and light doesn't stop at a screen
      if (object instanceof THREE.Mesh && !(object.material instanceof THREE.MeshBasicMaterial) && !(object.material instanceof THREE.ShadowMaterial)) object.castShadow = true;
    });
    if (door.hangs) {
      // His shadow falls on the wall behind him, and the desk begins in front of it
      const wall = new THREE.Mesh(this.desk.geometry, this.desk.material);
      wall.position.set(0, 2 + WALL.bottom, WALL.z);
      wall.receiveShadow = true;
      this.scene.add(wall);
      this.desk.position.z = 2 + WALL.desk;
      // The box stands at the edge of the picture, which would cut its shadow on the wall in half
      this.scene.getObjectByName('pizza')?.traverse((object) => (object.castShadow = false));
    }
    door.enter(this.him, 0);
    this.listen();
  }

  /** The visitor did something he reacts to. */
  answer(moment: Moment) {
    if (!this.head) return;
    this.wake();
    if (moment === 'morning') {
      this.doll.wearSunglasses(true);
      this.act('squint', 2.2);
    } else if (moment === 'night') {
      this.act('surprised', 3);
      this.doll.wearSunglasses(false);
    } else if (moment === 'cv') {
      this.sheetFor = 5;
      this.act('show', 5);
    }
    this.start();
  }

  dispose() {
    this.abort.abort();
    super.dispose();
  }

  protected onTheme(dark: boolean) {
    this.door.theme?.(dark);
  }

  protected onArrive() {
    // The door opens once he has loaded. With reduced motion he's already in
    this.time = this.still ? this.door.time : 0;
    if (this.still) this.performer.play(this.door.move);
  }

  protected update(dt: number) {
    const { door, him } = this;
    const before = this.time;
    this.time += dt;
    const t = Math.min(this.time / door.time, 1);
    if (before < door.time || this.still) {
      him.rotation.set(0, 0, 0);
      door.enter(him, t);
      if (t === 1) {
        him.position.copy(door.stand);
        him.scale.set(door.size, door.size, this.page === 'contact' ? 0.1 : door.size);
        him.rotation.set(0, 0, 0);
        this.performer.seat = door.seat ?? null;
        if (this.hungry) {
          this.meal = 0;
          this.performer.play('eat');
        } else if (!this.still) this.performer.play(door.move);
      }
    } else door.after?.(him, this.time - door.time);

    this.updateMeal(dt);
    this.updateMood(dt);
    const pose = this.performer.update(this.still ? 1 : dt);
    if (this.still) this.performer.rewind();
    const { face, gaze } = this.performer.frame;

    const rect = this.container.getBoundingClientRect();
    // On the chair he stares at you. That's the whole joke.
    const stares = this.page === 'experience' || this.still || this.busyFor > 0 || this.meal !== null;
    if (stares) this.turn(0, 0, dt);
    else this.turn(clamp((this.pointer.x - rect.left - rect.width / 2) / 500, 0.8), clamp((this.pointer.y - rect.top - rect.height / 2) / 700, 0.35), dt);

    this.doll.update(pose, this.look, this.performer.frame);
    this.held?.position.set(pose.handL.x, pose.handL.y + 0.06, (pose.handL.z ?? 0) + 0.05);
    this.slice.update(dt, this.meal ?? (this.hungry ? 0 : null), pose.handL, this.doll.head);
    this.updateGift(t);
    if (this.head) {
      this.head.smile = this.sheetFor > 0 ? 1 : face[0];
      this.head.wow = face[1];
      this.head.gaze.yaw = this.look.yaw * 0.45 + gaze[0];
      this.head.gaze.pitch = this.look.pitch * 0.4 + gaze[1];
      this.head.update(this.still ? 0 : dt, face[2]);
    }
    this.updateSheet(dt);
    this.watchSpeed(dt);
  }

  private act(move: Move, seconds: number) {
    if (this.still) return;
    this.meal = null;
    this.performer.play(move);
    this.busyFor = seconds;
  }

  private wake() {
    this.quiet = 0;
    if (this.performer.move === 'sleep') this.act(this.door.move, 0.01);
  }

  /** He brought a slice. First things first. */
  private updateMeal(dt: number) {
    if (this.meal === null) return;
    this.hungry = false;
    this.quiet = 0;
    this.meal += dt;
    if (this.meal < MEAL) return;
    this.meal = null;
    this.performer.play(this.door.move);
  }

  /** He is flat, because he's on a screen. The slice isn't. */
  private updateGift(arrived: number) {
    const { gift, him, door } = this;
    if (!gift) return;
    const { handR } = this.performer.pose;
    const out = this.still ? 1 : THREE.MathUtils.smoothstep(this.time - door.time, 0.5, 1.1);
    gift.visible = arrived === 1 && out > 0;
    gift.position.set(him.position.x + handR.x * him.scale.x, him.position.y + handR.y * him.scale.y, THREE.MathUtils.lerp(-0.4, 0.35, out));
    gift.rotation.set(-0.35, 0.25, -0.5 + Math.sin(this.time * 1.8) * 0.03);
    gift.scale.setScalar(Math.max(out, 0.001) * 1.2);
  }

  private updateMood(dt: number) {
    if (this.busyFor > 0 && (this.busyFor -= dt) <= 0) this.performer.play(this.door.move);
    this.quiet += dt;
    // On air and on the chair he has to stay awake
    if (this.napped || this.still || this.quiet < NAP_AFTER || this.page === 'contact' || this.page === 'experience') return;
    this.napped = true;
    this.performer.play('sleep');
  }

  /** Pulls out his CV, which is taller than he is. */
  private updateSheet(dt: number) {
    const { sheet, door } = this;
    if (this.sheetFor <= 0) return;
    this.sheetFor -= dt;
    const up = this.still ? 1 : Math.min((5 - this.sheetFor) / 0.5, this.sheetFor / 0.3, 1);
    sheet.visible = this.sheetFor > 0;
    sheet.position.set(door.stand.x - 0.55, (Math.max(up, 0) - 1) * 2.3, -0.12);
  }

  private listen() {
    const { signal } = this.abort;
    window.addEventListener(
      'pointermove',
      (event) => {
        this.pointer.x = event.clientX;
        this.pointer.y = event.clientY;
        this.wake();
      },
      { signal, passive: true },
    );
    for (const type of ['scroll', 'keydown', 'pointerdown']) window.addEventListener(type, () => this.wake(), { signal, passive: true });
  }

  /** A device that struggles with him gets a picture of him instead. */
  private watchSpeed(dt: number) {
    if (this.time < this.door.time + 0.5) return;
    this.frames++;
    this.frameTime += dt;
    if (this.frames < 60) return;
    const slow = this.frameTime / this.frames > SLOW;
    this.frames = 0;
    this.frameTime = 0;
    if (slow && this.busyFor <= 0) this.stop();
  }
}
