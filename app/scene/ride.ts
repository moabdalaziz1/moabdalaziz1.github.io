import * as THREE from 'three';
import { MEAL } from './moves';
import { Slice } from './pizza';
import { box, paint } from './props';
import { SmallScene } from './small';

/** How much of the scene fits across the lane, and how far away the camera is. */
const WIDTH = 1.5;
const DISTANCE = 12;
/** The seat hangs from a bar above his head, and the bar hangs from one rope. */
const SEAT = { x: 0.52, bar: 1.5, knot: 2 };
const ROPE_LENGTH = 40;
/** A moment between two slices. */
const PAUSE = 0.7;
/** How much of the window the page has to fill before he shows up. */
const ENTERS = 0.6;

const { min, max, sin, exp } = Math;

/** He comes down on a rope while the visitor scrolls, goes up again when they do, and eats pizza the whole time. */
export class Ride extends SmallScene {
  /** Hangs from the top edge, so it swings around that. */
  private readonly pivot = new THREE.Group();
  private readonly rig = new THREE.Group();
  private readonly slice = new Slice();
  private readonly lane: HTMLElement;
  /** Height of the view, in units of the scene and in pixels. */
  private tall = 1;
  private pixels = 1;
  /** How far below the top edge his seat is. */
  private down: number | null = null;
  private meal = 0;
  private time = 0;
  /** How far he has swung sideways, and how fast he does. */
  private swing = 0;
  private swingSpeed = 0;

  constructor(container: HTMLElement, still: boolean) {
    super(container, still, 'hoodie', 'eat');
    this.lane = container.parentElement!;
    this.desk.visible = false;
    this.performer.seat = [-0.09, 0.28];
    this.rig.add(this.ropes(), this.doll.group, this.slice.group);
    this.pivot.add(this.rig);
    this.scene.add(this.pivot);
  }

  protected onResize(width: number, height: number) {
    this.pixels = height;
    this.tall = (height / width) * WIDTH;
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(this.tall / 2 / DISTANCE));
    this.camera.updateProjectionMatrix();
  }

  protected update(dt: number) {
    const before = this.down;
    const goal = this.goal();
    this.down = before === null || this.still ? goal : before + (goal - before) * (1 - exp(-dt * 7));
    const { down, pivot, rig, camera, performer } = this;
    this.updateSwing(dt, before === null ? 0 : down - before);
    pivot.position.y = down;
    pivot.rotation.z = this.still ? 0 : this.swing / max(down, 1);
    rig.position.y = -down;
    // He stays where he is and the camera moves, so his shadows always work
    camera.position.set(0, down - this.tall / 2, DISTANCE);
    camera.rotation.set(0, 0, 0);

    this.meal += dt;
    if (this.meal > MEAL + PAUSE) {
      this.meal = 0;
      performer.play('eat');
    }
    const pose = performer.update(this.still ? 1 : dt);
    if (this.still) performer.rewind();
    this.doll.update(pose, this.look, performer.frame, true);
    this.slice.update(this.still ? 1 : dt, this.still ? 1 : this.meal > MEAL ? null : this.meal, pose.handL, this.doll.head);
    if (!this.head) return;
    const { face, gaze } = performer.frame;
    [this.head.smile, this.head.wow] = face;
    [this.head.gaze.yaw, this.head.gaze.pitch] = gaze;
    this.head.update(this.still ? 0 : dt, face[2]);
  }

  /** From just above the top edge to just above the bottom one. With reduced motion he hangs in one place. */
  private goal() {
    if (this.still) return this.tall * 0.4;
    const { top, height } = this.lane.getBoundingClientRect();
    const from = window.innerHeight * ENTERS;
    const header = window.innerHeight - this.pixels;
    const progress = THREE.MathUtils.clamp((from - top) / (height - this.pixels + from - header), 0, 1);
    return THREE.MathUtils.lerp(-0.3, this.tall - 0.5, progress);
  }

  /** The faster he goes, the more he swings. */
  private updateSwing(dt: number, moved: number) {
    if (dt <= 0) return;
    this.time += dt;
    this.swingSpeed += (-this.swing * 14 + sin(this.time * 1.3) * 0.25 + THREE.MathUtils.clamp(moved / dt, -4, 4) * 0.35 * sin(this.time * 3)) * dt;
    this.swingSpeed *= exp(-dt * 1.6);
    this.swing = min(max(this.swing + this.swingSpeed * dt, -0.12), 0.12);
  }

  private ropes() {
    const group = new THREE.Group();
    const hemp = paint('#d2b07a', 0.95);
    const wooden = paint('#a86a3c', 0.7);
    const z = -0.04;
    const rope = (x1: number, y1: number, x2: number, y2: number) => {
      const from = new THREE.Vector3(x1, y1, z);
      const along = new THREE.Vector3(x2, y2, z).sub(from);
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, along.length(), 8), hemp);
      mesh.position.copy(from).addScaledVector(along, 0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize());
      group.add(mesh);
    };
    const { x, bar, knot } = SEAT;
    for (const side of [-x, x]) {
      rope(side, -0.1, side, bar);
      rope(side, bar, 0, knot);
    }
    rope(0, knot, 0, knot + ROPE_LENGTH);
    const tie = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), hemp);
    tie.position.set(0, knot, z);
    group.add(tie, box(x * 2 + 0.16, 0.07, 0.34, wooden, 0, -0.035, z - 0.02, 0.02), box(x * 2 + 0.1, 0.06, 0.06, wooden, 0, bar, z, 0.02));
    group.traverse((object) => (object.castShadow = object.receiveShadow = true));
    return group;
  }
}
