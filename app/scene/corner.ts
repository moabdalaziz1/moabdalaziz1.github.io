import * as THREE from 'three';
import { lines, type Line } from '../data/lines';
import type { Moment } from '../lib/moments';
import { doors, plug, type Door, type DoorId } from './doors';
import type { Move } from './moves';
import { paperSheet } from './props';
import { SmallScene, clamp } from './small';

export interface CornerOptions {
  container: HTMLElement;
  page: DoorId;
  still: boolean;
  onSay: (line: Line | null) => void;
}

/** After this long without a visitor doing anything, he takes five minutes. */
const NAP_AFTER = 40;
const POKES = 4;
/** Slower than this (in seconds per frame) and he holds still once he has arrived. */
const SLOW = 1 / 24;

/** His corner of a page. He comes in the wrong way, and then mostly behaves. */
export class Corner extends SmallScene {
  private readonly page: DoorId;
  private readonly onSay: (line: Line | null) => void;
  private readonly door: Door;
  private readonly him = new THREE.Group();
  private readonly held: THREE.Group | null;
  private readonly sheet = paperSheet();
  private readonly pointer = { x: 0, y: 0 };
  private readonly raycaster = new THREE.Raycaster();
  private readonly abort = new AbortController();
  private time = 0;
  private sheetFor = 0;
  private sayFor = 0;
  private busyFor = 0;
  private quiet = 0;
  private napped = false;
  private pokes = 0;
  private frames = 0;
  private frameTime = 0;

  constructor({ container, page, still, onSay }: CornerOptions) {
    const door = doors[page]();
    super(container, still, door.outfit, 'idle');
    this.page = page;
    this.door = door;
    this.onSay = onSay;
    this.camera.position.set(0, 1.5, 7.1);
    this.camera.lookAt(0, 1.1, 0);
    this.him.add(this.doll.group);
    this.sheet.visible = false;
    this.held = page === 'lost' ? plug() : null;
    if (this.held) this.him.add(this.held);
    this.scene.add(this.him, door.props, this.sheet);
    door.enter(this.him, 0);
    this.listen();
  }

  /** The visitor did something he has an opinion about. */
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
    this.say(lines[moment], 5);
  }

  dispose() {
    this.abort.abort();
    super.dispose();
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
        if (!this.still) this.performer.play(door.move);
      }
    } else door.after?.(him, this.time - door.time);

    this.updateMood(dt);
    const pose = this.performer.update(this.still ? 1 : dt);
    if (this.still) this.performer.rewind();
    const { face, gaze } = this.performer.frame;

    const rect = this.container.getBoundingClientRect();
    // On the chair he stares at you. That's the whole joke.
    const stares = this.page === 'experience' || this.still || this.busyFor > 0;
    if (stares) this.turn(0, 0, dt);
    else this.turn(clamp((this.pointer.x - rect.left - rect.width / 2) / 500, 0.8), clamp((this.pointer.y - rect.top - rect.height / 2) / 700, 0.35), dt);

    this.doll.update(pose, null, this.look, this.performer.frame);
    this.held?.position.set(pose.handL.x, pose.handL.y + 0.06, (pose.handL.z ?? 0) + 0.05);
    if (this.head) {
      this.head.listening = this.performer.move === 'listen' && this.busyFor > 0.5 && this.busyFor < 2.9;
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
    this.performer.play(move);
    this.busyFor = seconds;
  }

  private say(line: Line, seconds: number) {
    this.sayFor = seconds;
    this.onSay(line);
    this.start();
  }

  private wake() {
    this.quiet = 0;
    if (this.performer.move === 'sleep') this.act(this.door.move, 0.01);
  }

  private updateMood(dt: number) {
    if (this.sayFor > 0 && (this.sayFor -= dt) <= 0) this.onSay(null);
    if (this.busyFor > 0 && (this.busyFor -= dt) <= 0) this.performer.play(this.door.move);
    this.quiet += dt;
    // On air and on the chair he has to stay awake
    if (this.napped || this.still || this.quiet < NAP_AFTER || this.page === 'contact' || this.page === 'experience') return;
    this.napped = true;
    this.performer.play('sleep');
    this.say(lines.nap, 6);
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

  private poke() {
    if (this.time < this.door.time || this.busyFor > 0) return;
    this.wake();
    if (++this.pokes % POKES === 0) this.act('listen', 3.4);
    else this.act('surprised', 0.7);
  }

  private listen() {
    const { signal } = this.abort;
    const canvas = this.renderer.domElement;
    const ndc = new THREE.Vector2();
    const hits = (event: MouseEvent, object: THREE.Object3D) => {
      const rect = canvas.getBoundingClientRect();
      ndc.set(((event.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((event.clientY - rect.top) / rect.height) * 2);
      this.raycaster.setFromCamera(ndc, this.camera);
      return this.raycaster.intersectObject(object, true).length > 0;
    };
    canvas.addEventListener(
      'click',
      (event) => {
        if (!this.head) return;
        if (this.page === 'work' && hits(event, this.door.props)) this.say(lines.scarf, 4);
        else this.poke();
      },
      { signal },
    );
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
    if (slow && this.sayFor <= 0 && this.busyFor <= 0) this.stop();
  }
}
