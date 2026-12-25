import * as THREE from 'three';
import { onMoment, type Moment } from '../lib/moments';
import { doors, plug, type Door, type DoorId } from './doors';
import type { Move } from './moves';
import { coffee, paperSheet } from './props';
import { SmallScene } from './small';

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
  private readonly mug: THREE.Group | null;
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
    this.mug = door.cup ? coffee() : null;
    if (this.mug) {
      this.mug.scale.setScalar(0.55);
      this.him.add(this.mug);
    }
    this.scene.add(this.him, door.props, this.sheet);
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh && !(object.material instanceof THREE.MeshBasicMaterial) && !(object.material instanceof THREE.ShadowMaterial) && !(object.material instanceof THREE.ShaderMaterial)) object.castShadow = true;
    });
    if (door.hangs) {
      // His shadow falls on the wall behind him, and the desk begins in front of it
      const wall = new THREE.Mesh(this.desk.geometry, this.desk.material);
      wall.position.set(0, 2 + WALL.bottom, WALL.z);
      wall.receiveShadow = true;
      this.scene.add(wall);
      this.desk.position.z = 2 + WALL.desk;
    }
    // With a cup he's already sitting when he comes in
    if (door.cup) this.performer.seat = door.seat ?? null;
    door.enter(this.him, 0);
    this.listen();
  }

  /** The visitor did something he reacts to. */
  private answer(moment: Moment) {
    if (!this.head) return;
    this.wake();
    if (moment === 'morning') {
      this.act('squint', 2.2);
    } else if (moment === 'night') {
      this.act('surprised', 3);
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
        if (!this.still) this.performer.play(door.move);
      }
    } else door.after?.(him, this.time - door.time);

    door.always?.(this.still ? 0 : dt);
    this.updateMood(dt);
    const pose = this.performer.update(this.still ? 1 : dt);
    if (this.still) this.performer.rewind();
    const { face, gaze } = this.performer.frame;

    this.doll.update(pose, this.look, this.performer.frame);
    this.held?.position.set(pose.handL.x, pose.handL.y + 0.06, (pose.handL.z ?? 0) + 0.05);
    this.updateMug();
    if (this.head) {
      this.head.smile = this.sheetFor > 0 ? 1 : face[0];
      this.head.wow = face[1];
      this.head.gaze.yaw = gaze[0];
      this.head.gaze.pitch = gaze[1];
      this.head.update(this.still ? 0 : dt, face[2]);
    }
    this.updateSheet(dt);
    this.watchSpeed(dt);
  }

  private act(move: Move, seconds: number) {
    if (this.still) return;
    this.performer.play(move);
    this.busyFor = seconds;
  }

  private wake() {
    this.quiet = 0;
    if (this.performer.move === 'sleep') this.act(this.door.move, 0.01);
  }

  /** The cup is in his left hand, and tips when it reaches his mouth. */
  private updateMug() {
    const { mug, performer } = this;
    if (!mug) return;
    const { handL } = performer.pose;
    mug.visible = performer.move === 'coffee' && this.time >= this.door.time;
    mug.position.set(handL.x + 0.04, handL.y - 0.08, (handL.z ?? 0) + 0.1);
    mug.rotation.x = -THREE.MathUtils.smoothstep(performer.frame.handL[1], -0.12, 0.04) * 0.75;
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
    signal.addEventListener('abort', onMoment((moment) => this.answer(moment)));
    for (const type of ['scroll', 'keydown', 'pointerdown', 'pointermove']) window.addEventListener(type, () => this.wake(), { signal, passive: true });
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
