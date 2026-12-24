import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import blazer from '../assets/character/blazer.glb?url';
import hoodie from '../assets/character/hoodie.glb?url';
import plaid from '../assets/character/plaid.glb?url';
import { STANDING, type Joint, type Point, type Pose } from './ragdoll';

const FILES = { hoodie, plaid, blazer };
export type Outfit = keyof typeof FILES;

const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

/** The bones and the ragdoll joints they run between. Names match character/body.py. */
const LIMBS: [bone: string, from: Joint, to: Joint][] = (['L', 'R'] as const).flatMap(
  (side): [string, Joint, Joint][] => [
    [`upperArm${side}`, `shoulder${side}`, `elbow${side}`],
    [`foreArm${side}`, `elbow${side}`, `hand${side}`],
    [`thigh${side}`, `hip${side}`, `knee${side}`],
    [`shin${side}`, `knee${side}`, `foot${side}`],
  ],
);

/** The big shapes. Buttons and laces are too small for their shadows to show. */
const SHADOWS = /^(sweater|overshirt|blazer|jeans|hand|shoe|hoodUp|phone)/;

interface Bone {
  node: THREE.Object3D;
  rest: THREE.Quaternion;
}

/** His body in one outfit. Every bone follows the ragdoll, so any pose of the ragdoll works. */
export class Body {
  readonly group = new THREE.Group();
  /** The iPhone, as tall as he is. Hidden until somebody carries it. */
  readonly phone: THREE.Object3D;
  /** The hoodie's hood, resting on his back or over the curls. */
  readonly hoodDown: THREE.Object3D | undefined;
  readonly hoodUp: THREE.Object3D | undefined;
  private readonly bones = new Map<string, Bone & { angle: number }>();
  private readonly turn = new THREE.Quaternion();
  private readonly tilt = new THREE.Quaternion();
  private readonly to = new THREE.Vector3();
  private readonly flat = new THREE.Vector3();

  static async load(outfit: Outfit): Promise<Body> {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const { scene } = await loader.loadAsync(FILES[outfit]);
    return new Body(scene, outfit);
  }

  private constructor(
    scene: THREE.Object3D,
    readonly outfit: Outfit,
  ) {
    this.group.add(scene);
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.receiveShadow = true;
        object.castShadow = SHADOWS.test(object.name);
      }
      // The bounds are measured at rest, and he flies around
      if (object instanceof THREE.SkinnedMesh) object.frustumCulled = false;
    });

    const find = (name: string) => {
      const node = scene.getObjectByName(name);
      if (!node) throw new Error(`${outfit}.glb has no "${name}"`);
      return node;
    };
    const add = (name: string, angle: number) => {
      const node = find(name);
      this.bones.set(name, { node, rest: node.quaternion.clone(), angle });
    };
    // Rest directions, read from the model itself. A bone points along its own y axis.
    const direction = new THREE.Vector3();
    for (const [name] of LIMBS) {
      direction.set(0, 1, 0).applyQuaternion(find(name).quaternion);
      add(name, Math.atan2(direction.y, direction.x));
    }
    add('torso', Math.PI / 2);
    add('footL', 0);
    add('footR', 0);
    this.phone = find('phone');
    this.phone.visible = false;
    this.hoodDown = scene.getObjectByName('hood');
    this.hoodUp = scene.getObjectByName('hoodUp');
    if (this.hoodUp) this.hoodUp.visible = false;
  }

  /** `planted` keeps his feet flat. Without it they follow the shins, as when he flies. */
  update(pose: Pose, planted = false) {
    for (const [name, from, to] of LIMBS) {
      const a = pose[from];
      const b = pose[to];
      this.to.set(b.x - a.x, b.y - a.y, (b.z ?? 0) - (a.z ?? 0));
      this.place(name, a);
      if (!name.startsWith('shin')) continue;
      const foot = this.bones.get(name.replace('shin', 'foot'))!;
      foot.node.position.set(b.x, b.y, b.z ?? 0);
      foot.node.quaternion.copy(foot.rest);
      if (!planted) foot.node.quaternion.premultiply(this.turn);
    }

    const { shoulderL: left, shoulderR: right, hipL, hipR } = pose;
    const hips = { x: (hipL.x + hipR.x) / 2, y: (hipL.y + hipR.y) / 2, z: ((hipL.z ?? 0) + (hipR.z ?? 0)) / 2 };
    this.to.set((left.x + right.x) / 2 - hips.x, (left.y + right.y) / 2 - hips.y, ((left.z ?? 0) + (right.z ?? 0)) / 2 - hips.z);
    const across = ((left.z ?? 0) - (right.z ?? 0)) / (STANDING.shoulderR.x - STANDING.shoulderL.x);
    this.place('torso', hips, Math.asin(THREE.MathUtils.clamp(across, -1, 1)));
  }

  dispose() {
    this.group.removeFromParent();
    // The raised hood sits on the head, so bring it back first
    if (this.hoodUp) this.group.add(this.hoodUp);
    this.group.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      if (object instanceof THREE.SkinnedMesh) object.skeleton.dispose();
      object.geometry.dispose();
      const material = object.material as THREE.MeshStandardMaterial;
      material.map?.dispose();
      material.dispose();
    });
  }

  /** Moves a bone and points it along `to`. Leaves the turn from rest in `turn`. */
  private place(name: string, at: Point, twist = 0) {
    const bone = this.bones.get(name)!;
    const { flat, to, turn } = this;
    // First in the plane of the picture, then out of it, so the clothes never spin around a limb
    flat.set(to.x, to.y, 0);
    turn.setFromAxisAngle(Z, Math.atan2(to.y, to.x) - bone.angle);
    if (to.z && flat.lengthSq() > 1e-8) turn.premultiply(this.tilt.setFromUnitVectors(flat.normalize(), to.normalize()));
    if (twist) turn.multiply(this.tilt.setFromAxisAngle(Y, twist));
    bone.node.position.set(at.x, at.y, at.z ?? 0);
    bone.node.quaternion.copy(turn).multiply(bone.rest);
  }
}
