import * as THREE from 'three';
import type { Body } from './body';
import type { Head } from './head';
import type { Frame } from './moves';
import { STANDING, type Joint, type Point, type Pose } from './ragdoll';

/** The same numbers as in character/body.py. */
export const HEAD_SCALE = 0.33;
export const HEAD_HEIGHT = 1.25;

const UP = new THREE.Vector3(0, 1, 0);

/** Draws a pose. A plain grey stand-in until the real head and body have loaded. */
export class Doll {
  readonly group = new THREE.Group();
  readonly head = new THREE.Group();
  private readonly limbs: { mesh: THREE.Mesh; a: Joint; b: Joint; z: number; length: number }[] = [];
  private readonly torso: THREE.Mesh;
  private readonly lock: THREE.Mesh;
  private body: Body | null = null;
  private face: Head | null = null;
  /** He never lets go of it, not even in mid-air. That's the clue to the whole hunt. */
  phone: THREE.Object3D | null = null;
  private flashlight: THREE.Mesh | null = null;
  private shaded = false;
  private readonly direction = new THREE.Vector3();

  constructor() {
    const skin = new THREE.MeshStandardMaterial({ color: '#c9cdca', roughness: 0.55 });
    const body = new THREE.MeshStandardMaterial({ color: '#8f9794', roughness: 0.7 });
    const hair = new THREE.MeshStandardMaterial({ color: '#4c5452', roughness: 0.8 });
    const eye = new THREE.MeshStandardMaterial({ color: '#111716', roughness: 0.3 });

    const limb = (a: Joint, b: Joint, radius: number, length: number, z: number, material: THREE.Material) => {
      const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 4, 10), material);
      this.limbs.push({ mesh, a, b, z, length });
      this.group.add(mesh);
    };
    for (const side of ['L', 'R'] as const) {
      limb(`shoulder${side}`, `elbow${side}`, 0.075, 0.233, 0.03, body);
      limb(`elbow${side}`, `hand${side}`, 0.07, 0.222, 0.06, skin);
      limb(`hip${side}`, `knee${side}`, 0.095, 0.201, 0, body);
      limb(`knee${side}`, `foot${side}`, 0.085, 0.191, 0.02, body);
    }

    this.torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.26, 6, 16), body);
    this.torso.scale.z = 0.8;
    this.group.add(this.torso);

    const face = new THREE.Mesh(new THREE.SphereGeometry(0.32, 28, 20), skin);
    face.scale.set(0.92, 1.05, 0.92);
    this.head.add(face);
    for (const side of [-1, 1]) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), eye);
      dot.position.set(side * 0.11, 0.02, 0.285);
      this.head.add(dot);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), skin);
      ear.position.set(side * 0.3, -0.02, 0);
      this.head.add(ear);
    }

    // Curls: balls spread evenly over the top and back of the head
    const curls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.095, 10, 8), hair, 60);
    const matrix = new THREE.Matrix4();
    let count = 0;
    for (let i = 0; i < 130 && count < 60; i++) {
      const y = 1 - (i / 129) * 2;
      const ring = Math.sqrt(1 - y * y);
      const angle = i * 2.39996;
      const x = Math.cos(angle) * ring;
      const z = Math.sin(angle) * ring;
      // Leave the face free
      if (y < -0.35 || (z > 0.25 && y < 0.62) || (Math.abs(x) > 0.8 && y < 0.1)) continue;
      matrix.makeTranslation(x * 0.33, y * 0.35 + 0.03, z * 0.33);
      curls.setMatrixAt(count++, matrix);
    }
    curls.count = count;
    this.head.add(curls);
    this.group.add(this.head);

    // The lock of hair the visitor holds him by
    this.lock = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.09, 1, 8), hair);
    this.lock.visible = false;
    this.group.add(this.lock);

    this.group.traverse((object) => {
      if (object instanceof THREE.Mesh) object.castShadow = object.receiveShadow = true;
    });
  }

  /** Swaps the grey shapes for the real head and body. */
  wear(head: Head, body: Body) {
    this.head.clear();
    head.group.scale.setScalar(HEAD_SCALE);
    head.group.position.y = HEAD_HEIGHT - STANDING.head.y;
    this.head.add(head.group);

    for (const { mesh } of this.limbs) mesh.removeFromParent();
    this.torso.removeFromParent();
    this.body?.dispose();
    this.body = body;
    this.face = head;
    this.group.add(body.group);
    this.phone = body.phone;
    this.phone.visible = true;
    this.flashlight = (this.phone.getObjectByName('phoneFlash') as THREE.Mesh | undefined) ?? null;
    this.flashlight?.geometry.computeBoundingSphere();
    if (body.hoodUp) head.group.add(body.hoodUp);
    this.wearSunglasses(this.shaded);
  }

  /** `frame` is the movement he is playing, if he is playing one. */
  update(pose: Pose, grip: Point | null, look: { yaw: number; pitch: number }, frame?: Frame) {
    this.body?.update(pose, Boolean(frame));
    this.raiseHood(Boolean(frame && frame.face[3] > 0.5));
    for (const { mesh, a, b, z, length } of this.limbs) this.stretch(mesh, pose[a], pose[b], z, length);

    const chest = { x: (pose.shoulderL.x + pose.shoulderR.x) / 2, y: (pose.shoulderL.y + pose.shoulderR.y) / 2 };
    const hips = { x: (pose.hipL.x + pose.hipR.x) / 2, y: (pose.hipL.y + pose.hipR.y) / 2 };
    this.torso.position.set((chest.x + hips.x) / 2, (chest.y + hips.y) / 2, 0);
    this.torso.rotation.z = Math.atan2(hips.x - chest.x, chest.y - hips.y);

    this.carry(pose, hips, chest, frame);

    this.head.position.set(pose.head.x, pose.head.y, pose.head.z ?? 0);
    const roll = Math.atan2(chest.x - pose.head.x, pose.head.y - chest.y);
    const nod = frame ? frame.torso[1] + frame.head[1] : 0;
    const turn = frame ? frame.torso[2] + frame.head[2] : 0;
    this.head.rotation.set(look.pitch + nod, look.yaw + turn, roll, 'ZYX');

    this.lock.visible = grip !== null;
    if (grip) this.stretch(this.lock, { x: pose.head.x, y: pose.head.y + 0.25 }, grip, 0, 1);
  }

  /** Sunglasses: from his collar to his nose, or back. */
  wearSunglasses(on: boolean) {
    this.shaded = on;
    this.face?.shade(on, this.body?.outfit === 'plaid');
    for (const name of ['sunglassesFrame', 'sunglassesLens']) {
      const part = this.body?.group.getObjectByName(name);
      if (part) part.visible = !on;
    }
  }

  /** Where the phone's flashlight is. False while he has no phone yet. */
  flash(out: THREE.Vector3) {
    const center = this.flashlight?.geometry.boundingSphere?.center;
    if (!center) return false;
    this.flashlight!.localToWorld(out.copy(center));
    return true;
  }

  /** Tucks the phone under his arm. It is as tall as he is, so it stays on the ground when he sits. */
  private carry(pose: Pose, hips: Point, chest: Point, frame?: Frame) {
    if (!this.phone) return;
    const roll = Math.atan2(chest.x - hips.x, chest.y - hips.y);
    const x = 0.56;
    const y = 0.23 - (frame ? frame.hips[1] : 0);
    this.phone.position.set(
      hips.x + x * Math.cos(roll) + y * Math.sin(roll),
      hips.y - x * Math.sin(roll) + y * Math.cos(roll),
      (pose.hipR.z ?? 0) - 0.13,
    );
    this.phone.rotation.set(0, 0, -roll - 0.07);
  }

  private raiseHood(up: boolean) {
    const { body, face } = this;
    if (!body?.hoodUp || !body.hoodDown || !face) {
      if (face) face.hooded = false;
      return;
    }
    body.hoodUp.visible = face.hooded = up;
    body.hoodDown.visible = !up;
  }

  /** Lays a mesh of the given length between two points. */
  private stretch(mesh: THREE.Mesh, a: Point, b: Point, z: number, length: number) {
    this.direction.set(b.x - a.x, b.y - a.y, 0);
    const distance = this.direction.length() || 1e-6;
    mesh.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, z);
    mesh.quaternion.setFromUnitVectors(UP, this.direction.divideScalar(distance));
    mesh.scale.y = distance / length;
  }
}
