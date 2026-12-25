import * as THREE from 'three';
import { box, paint } from './props';

/** The seat hangs from a bar above his head, and the bar hangs from one rope. */
const SEAT = { x: 0.52, bar: 1.5, knot: 2 };
const ROPE_LENGTH = 40;

/** Two ropes, a bar, a knot, and one long rope up to wherever. He sits at y = 0. */
export function swing() {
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
