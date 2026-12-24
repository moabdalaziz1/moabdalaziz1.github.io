import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { cvSheet } from './paint';

/** How high the seat of his small chair is. */
export const CHAIR_LIFT = 0.42;

export function paint(color: string, roughness = 0.8, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

export function box(w: number, h: number, d: number, material: THREE.Material, x: number, y: number, z: number, radius: number) {
  const mesh = new THREE.Mesh(radius ? new RoundedBoxGeometry(w, h, d, 2, radius) : new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

export function cylinder(top: number, bottom: number, height: number, material: THREE.Material, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 32), material);
  mesh.position.set(x, y, z);
  return mesh;
}

export function keyhole(brass: THREE.Material) {
  const group = new THREE.Group();
  const black = paint('#1b1410', 1);
  const plate = cylinder(0.15, 0.15, 0.03, brass, 0, 0, 0.08);
  const hole = cylinder(0.045, 0.045, 0.03, black, 0, 0.03, 0.09);
  plate.rotation.x = hole.rotation.x = Math.PI / 2;
  group.add(plate, hole, box(0.04, 0.11, 0.03, black, 0, -0.03, 0.09, 0));
  return group;
}

export function coffee() {
  const group = new THREE.Group();
  const china = paint('#efe9da', 0.35);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 10, 20), china);
  handle.position.set(-0.24, 0.22, 0);
  group.add(cylinder(0.23, 0.19, 0.42, china, 0, 0.21, 0), cylinder(0.2, 0.2, 0.01, paint('#3b2417', 0.25), 0, 0.422, 0), cylinder(0.232, 0.225, 0.07, paint('#2f7f86', 0.4), 0, 0.3, 0), handle);
  return group;
}

/** The biscuit tin that has never had biscuits in it. */
export function tin() {
  const group = new THREE.Group();
  const blue = paint('#2f5f8a', 0.35, 0.4);
  const cream = paint('#efe3c2', 0.5);
  group.add(cylinder(0.36, 0.36, 0.26, blue, 0, 0.13, 0), cylinder(0.365, 0.365, 0.05, cream, 0, 0.13, 0), cylinder(0.375, 0.375, 0.09, blue, 0, 0.3, 0), cylinder(0.24, 0.24, 0.01, cream, 0, 0.348, 0));
  return group;
}

/** The medical chair, in his size. */
export function smallChair() {
  const group = new THREE.Group();
  const fabric = paint('#3f6f73', 0.85);
  const metal = paint('#b4bbb9', 0.4, 0.35);
  group.add(cylinder(0.3, 0.34, 0.06, metal, 0, 0.03, 0), cylinder(0.07, 0.07, 0.3, metal, 0, 0.18, 0));
  group.add(box(1.1, 0.16, 0.8, fabric, 0, CHAIR_LIFT - 0.08, 0.1, 0.06), box(1.1, 1.5, 0.16, fabric, 0, 1.15, -0.32, 0.07));
  return group;
}

/** A bottle cap, which is a helmet if you're small enough. No brand. */
export function bottleCap() {
  const metal = paint('#c26a45', 0.35, 0.5);
  const group = new THREE.Group();
  group.add(cylinder(0.27, 0.3, 0.12, metal, 0, 0, 0));
  for (let i = 0; i < 21; i++) {
    const angle = (i / 21) * Math.PI * 2;
    group.add(cylinder(0.022, 0.034, 0.12, metal, Math.cos(angle) * 0.3, -0.01, Math.sin(angle) * 0.3));
  }
  return group;
}

/** An eraser. It has been a pillow for a while. */
export function eraser() {
  const group = new THREE.Group();
  group.add(box(0.34, 0.16, 0.44, paint('#e9a6a0', 0.95), 0, 0.08, 0.12, 0.05), box(0.36, 0.17, 0.4, paint('#2f7f86', 0.8), 0, 0.085, -0.16, 0.02));
  group.rotation.y = 0.35;
  return group;
}

/** His CV as a sheet of paper, taller than he is. The origin is its bottom edge. */
export function paperSheet() {
  const material = new THREE.MeshStandardMaterial({ map: cvSheet(), roughness: 0.9, side: THREE.DoubleSide });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 2.05), material);
  sheet.position.y = 1.025;
  const group = new THREE.Group();
  group.rotation.set(-0.06, 0, 0.05);
  group.add(sheet);
  return group;
}
