import * as THREE from 'three';
import { onMoment, type Moment } from '../lib/moments';
import { doors, plug, type Door, type DoorId } from './doors';
import { MEAL, type Move } from './moves';
import { OpenHand } from './hand';
import { Mug } from './mug';
import { Slice } from './pizza';
import { paperSheet } from './props';
import { SmallScene } from './small';
import { swing } from './swing';

export interface CornerOptions {
  container: HTMLElement;
  page: DoorId;
  still: boolean;
}

/** After this long without a visitor doing anything, he takes five minutes. */
const NAP_AFTER = 40;
/** The wall behind the things that hang on it, and where it meets the desk in the picture (`.room-desk`). */
const WALL = { z: -0.36, bottom: -0.08, desk: 0 };
/** The shape of his picture. When there's more room above it, he keeps his size and you see more wall. */
const SHAPE = 1.57;
/** How long he waves, in seconds. */
const WAVE = 3;
/** A moment between two slices. */
const PAUSE = 0.7;
/** Slower than this (in seconds per frame) and he holds still once he has arrived. */
const SLOW = 1 / 24;

/** His corner of a page. He comes in the wrong way, and then mostly behaves. */
export class Corner extends SmallScene {
  private readonly page: DoorId;
  private readonly door: Door;
  private readonly him = new THREE.Group();
  private readonly held: THREE.Group | null;
  private readonly sheet = paperSheet();
  private readonly mug: Mug | null;
  private readonly slice: Slice | null;
  private readonly palm = new OpenHand();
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
    this.him.add(this.doll.group, this.palm.group);
    this.sheet.visible = false;
    this.held = page === 'lost' ? plug() : null;
    if (this.held) this.him.add(this.held);
    this.mug = door.cup ? new Mug() : null;
    if (this.mug) this.him.add(this.mug.group);
    this.slice = door.pizza ? new Slice() : null;
    if (this.slice) {
      this.him.add(this.slice.group, swing());
      // The shadow of the rope goes all the way up as well
      this.sun.shadow.camera.top = 5.4;
    }
    this.scene.add(this.him, door.props, this.sheet);
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh && !(object.material instanceof THREE.MeshBasicMaterial) && !(object.material instanceof THREE.ShadowMaterial) && !(object.material instanceof THREE.ShaderMaterial) && !object.userData.noShadow) object.castShadow = true;
    });
    if (door.hangs) {
      // His shadow falls on the wall behind him, and the desk begins in front of it
      const wall = new THREE.Mesh(this.desk.geometry, this.desk.material);
      wall.position.set(0, 2 + WALL.bottom, WALL.z);
      wall.receiveShadow = true;
      this.scene.add(wall);
      this.desk.position.z = 2 + WALL.desk;
    }
    // With a cup or on a swing he's already sitting when he comes in
    if (door.cup || door.pizza) this.performer.seat = door.seat ?? null;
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

  protected onResize(width: number, height: number) {
    const usual = width / SHAPE;
    const more = height - usual;
    this.door.fit?.(more > usual * 0.1);
    this.camera.aspect = SHAPE;
    this.camera.setViewOffset(width, usual, 0, -more, width, height);
  }

  protected onArrive() {
    // The door opens once he has loaded. With reduced motion he's already in
    this.time = this.still ? this.door.time : 0;
    // The pizza can't wait until he's down
    if (this.still || this.door.pizza) this.performer.play(this.door.move);
    if (this.body) this.palm.replace(this.body);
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
        if (door.waves) this.act('wave', WAVE);
        else if (!this.still && !door.pizza) this.performer.play(door.move);
      }
    } else door.after?.(him, this.time - door.time);

    door.always?.(this.still ? 0 : dt);
    this.updateMood(dt);
    if ((this.eaten ?? 0) > MEAL + PAUSE) this.performer.play(door.move);
    const pose = this.performer.update(this.still ? 1 : dt);
    if (this.still) this.performer.rewind();
    const { face, gaze } = this.performer.frame;

    this.doll.update(pose, this.look, this.performer.frame, !!door.pizza);
    this.held?.position.set(pose.handL.x, pose.handL.y + 0.06, (pose.handL.z ?? 0) + 0.05);
    this.palm.update(pose, this.performer.frame.open);
    this.updateMug();
    this.updateSlice(dt);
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

  private updateMug() {
    const { mug, performer } = this;
    if (!mug) return;
    mug.group.visible = performer.move === 'coffee' && this.time >= this.door.time;
    mug.follow(performer.pose, performer.frame);
  }

  /** How far he is with his slice of pizza. Null while he does something else. */
  private get eaten() {
    const { move, time } = this.performer;
    return this.slice && move === 'treat' ? time : null;
  }

  private updateSlice(dt: number) {
    const { slice, performer, still } = this;
    if (!slice) return;
    const { eaten } = this;
    const eating = eaten === null || eaten > MEAL ? null : still ? 1 : eaten;
    slice.update(still ? 1 : dt, eating, performer.pose.handL, this.doll.head);
  }

  private updateMood(dt: number) {
    if (this.busyFor > 0 && (this.busyFor -= dt) <= 0) this.performer.play(this.door.move);
    this.quiet += dt;
    // On air, on the chair and on a swing he has to stay awake
    if (this.napped || this.door.pizza || this.still || this.quiet < NAP_AFTER || this.page === 'contact' || this.page === 'experience') return;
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
