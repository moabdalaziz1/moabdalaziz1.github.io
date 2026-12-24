import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import blazer from '../assets/character/blazer.glb?url';
import hoodie from '../assets/character/hoodie.glb?url';
import plaid from '../assets/character/plaid.glb?url';
import type { Joint, Pose } from './ragdoll';

const FILES = { hoodie, plaid, blazer };
export type Outfit = keyof typeof FILES;

const Z = new THREE.Vector3(0, 0, 1);

/** The bones and the ragdoll joints they run between. Names match character/body.py. */
const LIMBS: [bone: string, from: Joint, to: Joint, z: number][] = (['L', 'R'] as const).flatMap(
  (side): [string, Joint, Joint, number][] => [
    [`upperArm${side}`, `shoulder${side}`, `elbow${side}`, 0],
    [`foreArm${side}`, `elbow${side}`, `hand${side}`, 0],
    [`thigh${side}`, `hip${side}`, `knee${side}`, 0],
    [`shin${side}`, `knee${side}`, `foot${side}`, 0],
  ],
);

interface Bone {
  node: THREE.Object3D;
  rest: THREE.Quaternion;
}

/** His body in one outfit. Every bone follows the ragdoll, so any pose of the ragdoll works. */
export class Body {
  readonly group = new THREE.Group();
  /** The iPhone, as tall as he is. Hidden until he finds it. */
  readonly phone: THREE.Object3D;
  private readonly bones = new Map<string, Bone & { angle: number }>();
  private readonly turn = new THREE.Quaternion();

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
      if (object instanceof THREE.Mesh) object.castShadow = object.receiveShadow = true;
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
  }

  update(pose: Pose) {
    for (const [name, from, to, z] of LIMBS) {
      const a = pose[from];
      const b = pose[to];
      const angle = this.place(name, a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), z);
      // The foot keeps its angle to the shin
      if (name.startsWith('shin')) this.place(name.replace('shin', 'foot'), b.x, b.y, angle, z);
    }
    const chestX = (pose.shoulderL.x + pose.shoulderR.x) / 2;
    const chestY = (pose.shoulderL.y + pose.shoulderR.y) / 2;
    const hipsX = (pose.hipL.x + pose.hipR.x) / 2;
    const hipsY = (pose.hipL.y + pose.hipR.y) / 2;
    this.place('torso', hipsX, hipsY, Math.atan2(chestY - hipsY, chestX - hipsX));
  }

  dispose() {
    this.group.removeFromParent();
    this.group.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      if (object instanceof THREE.SkinnedMesh) object.skeleton.dispose();
      object.geometry.dispose();
      const material = object.material as THREE.MeshStandardMaterial;
      material.map?.dispose();
      material.dispose();
    });
  }

  /** Moves a bone, and returns how far it turned from rest. */
  private place(name: string, x: number, y: number, angle: number, z = 0) {
    const bone = this.bones.get(name)!;
    const turned = angle - bone.angle;
    bone.node.position.set(x, y, z);
    bone.node.quaternion.copy(this.turn.setFromAxisAngle(Z, turned)).multiply(bone.rest);
    return turned;
  }
}
