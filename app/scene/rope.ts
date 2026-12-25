import * as THREE from 'three';
import type { Point } from './pose';
import { paint } from './props';
import { SILL, WINDOW } from './world';

const PARTS = 22;
const LENGTH = 4.9;
/** It comes in under the top of the window frame. What it's tied to is his secret. */
const TOP = new THREE.Vector3(SILL.x - 0.4, WINDOW.top - 0.03, -3.5);
/** The place on the rope that he holds, once he has let go of it. */
const REST = new THREE.Vector3(TOP.x, 4.6, -2.95);
const UP = new THREE.Vector3(0, 1, 0);

/** The rope he comes in on. It stays in the window afterwards. */
export class Rope {
  readonly mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 8), paint('#d2b07a', 0.95), PARTS);
  private readonly grip = REST.clone();
  private readonly speed = new THREE.Vector3();
  private readonly top = TOP.clone();
  private readonly tip = new THREE.Vector3();
  private readonly from = new THREE.Vector3();
  private readonly to = new THREE.Vector3();
  private readonly along = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private readonly matrix = new THREE.Matrix4();
  private time = 0;

  constructor() {
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.update(0, null);
  }

  /** `hand` is where he holds it. Without one it swings until it hangs still. */
  update(dt: number, hand: Point | null) {
    this.time += dt;
    const { grip, speed, top, tip } = this;
    if (hand) {
      this.to.set(hand.x, hand.y, hand.z ?? 0);
      if (dt) speed.subVectors(this.to, grip).divideScalar(dt).clampLength(0, 5);
      grip.copy(this.to);
    } else {
      this.to.subVectors(REST, grip).multiplyScalar(16).addScaledVector(speed, -2.2);
      speed.addScaledVector(this.to, dt);
      grip.addScaledVector(speed, dt);
      // It hangs in front of the wall, not in it
      grip.z = Math.max(grip.z, REST.z);
    }
    // While he is still outside, all of it is
    top.z = Math.min(TOP.z, grip.z);
    const rest = Math.max(LENGTH - top.distanceTo(grip), 0.35);
    tip.set(grip.x - speed.x * 0.03 + Math.sin(this.time * 1.1) * 0.03, grip.y - rest, grip.z);

    // Two straight pieces with a soft bend at his hand
    const upper = Math.round(PARTS * 0.6);
    for (let i = 0; i < PARTS; i++) {
      this.point(i, upper, this.from);
      this.point(i + 1, upper, this.to);
      this.along.subVectors(this.to, this.from);
      const length = this.along.length() || 1e-6;
      this.turn.setFromUnitVectors(UP, this.along.divideScalar(length));
      this.from.lerp(this.to, 0.5);
      this.matrix.compose(this.from, this.turn, this.along.set(1, length * 1.04, 1));
      this.mesh.setMatrixAt(i, this.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  private point(i: number, upper: number, out: THREE.Vector3) {
    if (i <= upper) out.lerpVectors(this.top, this.grip, i / upper);
    else out.lerpVectors(this.grip, this.tip, (i - upper) / (PARTS - upper));
  }
}
