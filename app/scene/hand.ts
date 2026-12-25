import * as THREE from 'three';
import type { Body } from './body';
import type { Pose } from './pose';

const FINGERS = [
  // Across the palm, how far up it starts, how long it is, and how much it leans outwards
  { x: -0.036, y: 0.052, length: 0.05, lean: 0.16 },
  { x: -0.013, y: 0.06, length: 0.058, lean: 0.05 },
  { x: 0.011, y: 0.058, length: 0.053, lean: -0.06 },
  { x: 0.034, y: 0.048, length: 0.04, lean: -0.2 },
];

/** His left hand, open, for waving. The one of his body is always half closed. */
export class OpenHand {
  readonly group = new THREE.Group();
  private readonly fingers: THREE.Group[] = [];
  private readonly thumb: THREE.Group;
  private fist: THREE.Object3D | undefined;
  private readonly up = new THREE.Vector3();
  private readonly side = new THREE.Vector3();
  private readonly palm = new THREE.Vector3();
  private readonly basis = new THREE.Matrix4();
  private readonly wrist = new THREE.Quaternion();

  constructor() {
    const skin = new THREE.MeshStandardMaterial();
    const finger = (radius: number, length: number) => {
      const joint = new THREE.Group();
      const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 6, 12), skin);
      mesh.position.y = length / 2;
      joint.add(mesh);
      this.group.add(joint);
      return joint;
    };
    const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), skin);
    palm.scale.set(0.055, 0.06, 0.03);
    palm.position.y = 0.018;
    this.group.add(palm);
    for (const { x, y, length, lean } of FINGERS) {
      const joint = finger(0.0145, length);
      joint.position.set(x, y, 0);
      joint.rotation.z = lean;
      this.fingers.push(joint);
    }
    this.thumb = finger(0.017, 0.042);
    this.thumb.position.set(-0.04, 0.005, 0.006);
    this.thumb.rotation.z = 0.85;
    // A little big, or nobody sees it from where they are
    this.group.scale.setScalar(1.25);
    this.group.traverse((object) => (object.castShadow = object.receiveShadow = true));
    this.group.visible = false;
  }

  /** Takes the place of the hand of this body, in the same skin. */
  replace(body: Body) {
    this.fist = body.group.getObjectByName('handR');
    const from = this.fist instanceof THREE.Mesh ? (this.fist.material as THREE.MeshStandardMaterial) : null;
    if (!from) return;
    const { material } = this.group.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
    material.color.copy(from.color);
    material.roughness = from.roughness;
  }

  /** `open` goes from a fist to a flat hand. `bend` is how far the hand hangs behind the arm, sideways. */
  update({ elbowR, handR }: Pose, [open, bend]: [number, number]) {
    const { group, up, side, palm } = this;
    group.visible = !!this.fist && open > 0.05;
    if (this.fist) this.fist.visible = !group.visible;
    if (!group.visible) return;
    up.set(handR.x - elbowR.x, handR.y - elbowR.y, (handR.z ?? 0) - (elbowR.z ?? 0)).normalize();
    // The palm looks at you
    palm.set(0, 0, 1).addScaledVector(up, -up.z).normalize();
    side.crossVectors(up, palm);
    group.quaternion.setFromRotationMatrix(this.basis.makeBasis(side, up, palm));
    group.quaternion.multiply(this.wrist.setFromAxisAngle(palm.set(0, 0, 1), bend));
    group.position.set(handR.x, handR.y, handR.z ?? 0);
    const curl = (1 - open) * 1.9;
    for (const finger of this.fingers) finger.rotation.x = curl + 0.12;
    this.thumb.rotation.x = curl * 0.4;
  }
}
