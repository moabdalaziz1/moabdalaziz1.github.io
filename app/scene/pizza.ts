import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SLICES } from '../lib/pizza';
import { BITES, EATEN, SNAP } from './moves';
import type { Point } from './pose';
import { SILL } from './world';

const RADIUS = 0.56;
const ANGLE = (Math.PI * 2) / SLICES;
const SIZE = 1.3;
const CARTON = '#c79b67';
/** Where the box ends up: on the corner of the desk, against two books, so you can see what's left. */
const PLACE = { x: 3.62, y: 0.3, z: -0.7, tilt: 0.42 };
const OPEN = 1.75;
/** The delivery in seconds: the rope goes up, the box comes down, swings in, and the lid opens. */
const DELIVERY = { up: 0.7, down: 1.15, swing: 0.95, open: 0.5 };
const ABOVE = new THREE.Vector3(SILL.x - 0.25, 8.4, -4.4);
/** The rope as it hangs when nobody holds it. The same place as in rope.ts. */
const HANGING = new THREE.Vector3(SILL.x - 0.4, 4.6, -2.95);
const BEFORE_WINDOW = 3.1;

const { sin, cos, min, max, PI } = Math;
const ease = (t: number) => t * t * (3 - 2 * t);
const part = (t: number, from: number, to: number) => min(max((t - from) / (to - from), 0), 1);

/** One color for a whole piece, so many pieces can become one mesh. */
function dye(geometry: THREE.BufferGeometry, color: string) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  if (flat !== geometry) geometry.dispose();
  const { r, g, b } = new THREE.Color(color);
  const { count } = flat.attributes.position;
  flat.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3));
  return flat;
}

function join(parts: THREE.BufferGeometry[]) {
  const whole = mergeGeometries(parts);
  for (const piece of parts) piece.dispose();
  return whole;
}

const colored = (roughness: number) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness });

/**
 * A slice that lies flat with its top towards +z. Its tip is at the origin and its crust at -y.
 * `bites` is how many are missing from the tip.
 */
function slice(bites: number) {
  const from = (bites / BITES.length) * RADIUS * 0.98;
  const half = ANGLE / 2 - 0.035;
  const at = (radius: number, angle: number) => new THREE.Vector2(sin(angle) * radius, -cos(angle) * radius);
  const outline = (inner: number, outer: number) => {
    const points: THREE.Vector2[] = [];
    for (let i = 0; i <= 8; i++) points.push(at(outer, half - (i / 8) * half * 2));
    // His teeth leave two round marks
    if (inner < 0.02) points.push(at(0, 0));
    else for (let i = 0; i <= 14; i++) points.push(at(inner + Math.abs(sin((i / 14) * PI * 2)) * 0.05, -half + (i / 14) * half * 2));
    return new THREE.Shape(points);
  };
  const layer = (inner: number, outer: number, height: number, z: number, color: string) => {
    const geometry = new THREE.ExtrudeGeometry(outline(inner, outer), { depth: height, bevelEnabled: false });
    geometry.translate(0, 0, z);
    return dye(geometry, color);
  };
  const crust = new THREE.TorusGeometry(RADIUS - 0.035, 0.05, 8, 10, half * 2);
  crust.rotateZ(-PI / 2 - half);
  crust.translate(0, 0, 0.035);
  const parts = [layer(from, RADIUS - 0.03, 0.035, 0, '#d9a25e'), layer(from, RADIUS - 0.06, 0.012, 0.035, '#b8371f'), layer(from + 0.012, RADIUS - 0.085, 0.02, 0.045, '#f2bd4b'), dye(crust, '#c07f3f')];
  const toppings: [radius: number, angle: number, size: number, color: string][] = [
    [0.22, 0.02, 0.055, '#a93226'],
    [0.38, -0.2, 0.062, '#a93226'],
    [0.4, 0.2, 0.05, '#a93226'],
    [0.3, 0.16, 0.026, '#3f7a3a'],
    [0.3, -0.12, 0.024, '#26302b'],
  ];
  for (const [radius, angle, size, color] of toppings) {
    if (radius - size < from + 0.02) continue;
    const topping = new THREE.CylinderGeometry(size, size, 0.018, 14);
    topping.rotateX(PI / 2);
    const { x, y } = at(radius, angle);
    topping.translate(x, y, 0.07);
    parts.push(dye(topping, color));
  }
  return join(parts);
}

/** The open box with what's left. The origin is the middle of its bottom, and the pizza looks up. */
export class PizzaBox {
  readonly group = new THREE.Group();
  private readonly pizza: THREE.InstancedMesh;
  private readonly lid = new THREE.Group();

  constructor(slices: number) {
    const carton = colored(0.9);
    const side = SIZE / 2 - 0.015;
    const plate = (w: number, h: number, d: number, x: number, y: number, z: number, color = CARTON) => dye(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);
    const tray = new THREE.Mesh(
      join([
        plate(SIZE, 0.03, SIZE, 0, 0.015, 0, '#d8b283'),
        plate(SIZE, 0.13, 0.03, 0, 0.065, side),
        plate(SIZE, 0.13, 0.03, 0, 0.065, -side),
        plate(0.03, 0.13, SIZE, side, 0.065, 0),
        plate(0.03, 0.13, SIZE, -side, 0.065, 0),
      ]),
      carton,
    );
    const stamp = (radius: number, y: number, color: string) => dye(new THREE.CylinderGeometry(radius, radius, 0.006, 40).translate(0, y, side), color);
    this.lid.add(new THREE.Mesh(join([plate(SIZE, 0.03, SIZE, 0, 0, side), stamp(0.4, 0.017, '#b8371f'), stamp(0.34, 0.02, '#f3e6cf'), stamp(0.12, 0.023, '#b8371f')]), carton));
    this.lid.position.set(0, 0.145, -side);

    this.pizza = new THREE.InstancedMesh(slice(0), colored(0.65), SLICES);
    const matrix = new THREE.Matrix4();
    const flat = new THREE.Matrix4().makeRotationX(-PI / 2);
    for (let i = 0; i < SLICES; i++) {
      matrix.makeRotationY((i + 0.5) * ANGLE).multiply(flat);
      matrix.setPosition(0, 0.035, 0);
      this.pizza.setMatrixAt(i, matrix);
    }
    this.pizza.frustumCulled = false;
    this.group.add(tray, this.lid, this.pizza);
    this.group.traverse((object) => (object.castShadow = object.receiveShadow = true));
    this.count = slices;
    this.open = 1;
  }

  set count(slices: number) {
    this.pizza.count = slices;
  }

  /** From 0 to 1. */
  set open(amount: number) {
    this.lid.rotation.x = -amount * OPEN;
    this.pizza.visible = amount > 0;
  }
}

/** The box on his desk, and how it gets there: the same way he does. */
export class Delivery {
  readonly group = new THREE.Group();
  readonly box: PizzaBox;
  private readonly books: THREE.Mesh;
  /** Seconds since somebody let the rope go up, or null before that. */
  private time: number | null = null;
  private readonly hook = new THREE.Vector3();

  constructor(slices: number) {
    this.box = new PizzaBox(slices);
    const book = (w: number, h: number, d: number, y: number, color: string) => dye(new RoundedBoxGeometry(w, h, d, 2, 0.03).translate(PLACE.x, y, PLACE.z - 0.38), color);
    this.books = new THREE.Mesh(join([book(1.1, 0.2, 0.62, 0.1, '#2f6f78'), book(1, 0.17, 0.56, 0.285, '#b5653b')]), colored(0.8));
    this.books.castShadow = this.books.receiveShadow = true;
    this.group.add(this.books, this.box.group);
    this.box.group.visible = false;
  }

  /** `now`: it has been there for a while. */
  start(now = false) {
    this.time ??= now ? 100 : 0;
    this.update(0);
  }

  get isWaiting() {
    return this.time === null;
  }

  /** On its way, so everybody looks at it. */
  get isComing() {
    const { up, down, swing, open } = DELIVERY;
    return this.time !== null && this.time < up + down + swing + open;
  }

  /** Where the rope holds it. */
  get rope(): Point | null {
    const { up, down, swing } = DELIVERY;
    return this.time !== null && this.time < up + down + swing ? this.hook : null;
  }

  get position() {
    return this.box.group.position;
  }

  update(dt: number) {
    if (this.time === null) return;
    this.time += dt;
    const { up, down, swing, open } = DELIVERY;
    const { group } = this.box;
    const { position, rotation } = group;
    let t = this.time;
    group.visible = t > up;
    if (t < up) {
      this.hook.lerpVectors(HANGING, ABOVE, ease(t / up));
      return;
    }
    if ((t -= up) < down) {
      const y = THREE.MathUtils.lerp(ABOVE.y, BEFORE_WINDOW, 1 - (1 - t / down) ** 2);
      position.set(ABOVE.x, y, ABOVE.z);
      rotation.set(0, sin(t * 4) * 0.12, sin(t * 7) * 0.05);
      this.box.open = 0;
    } else if ((t -= down) < swing) {
      const over = ease(t / swing) * 0.4 + (t / swing) * 0.6;
      position.set(
        // Past the middle of the window first, and then around the laptop
        THREE.MathUtils.lerp(ABOVE.x, PLACE.x, THREE.MathUtils.smoothstep(over, 0.22, 0.72)),
        THREE.MathUtils.lerp(BEFORE_WINDOW, PLACE.y, over) + 3.4 * over * (1 - over),
        THREE.MathUtils.lerp(ABOVE.z, PLACE.z, over),
      );
      rotation.set(PLACE.tilt * over * over, 0, sin(over * PI) * -0.16);
    } else {
      t -= swing;
      position.set(PLACE.x, PLACE.y, PLACE.z);
      const settle = Math.exp(-t * 9);
      position.y += Math.abs(sin(t * 16)) * settle * 0.12;
      rotation.set(PLACE.tilt, 0, 0);
      const lift = part(t, 0.15, 0.15 + open);
      this.box.open = 1 - (1 - lift) ** 3 + sin(lift * PI) * 0.12;
    }
    this.hook.copy(position).y += 0.17;
  }
}

/** Where his mouth is, seen from the middle of his head. */
const MOUTH = new THREE.Vector3(0, -0.125, 0.31);
const STRINGS = [-0.05, 0.005, 0.055];
const HELD = 0.85;
const UP = new THREE.Vector3(0, 1, 0);

/** The slice in his hand. It gets shorter, and the cheese doesn't want to let go. */
export class Slice {
  readonly group = new THREE.Group();
  private readonly pieces: THREE.Mesh[];
  private readonly whole = new THREE.Group();
  private readonly strings: THREE.Mesh[];
  private readonly mouth = new THREE.Vector3();
  private readonly along = new THREE.Vector3();
  private readonly out = new THREE.Vector3();
  private readonly face = new THREE.Vector3();
  private readonly edge = new THREE.Vector3();
  private readonly basis = new THREE.Matrix4();
  private size = 0;

  constructor() {
    const material = colored(0.6);
    this.pieces = BITES.map((_, bites) => new THREE.Mesh(slice(bites), material));
    for (const piece of this.pieces) piece.position.y = RADIUS - 0.03;
    this.whole.add(...this.pieces);
    const cheese = new THREE.MeshStandardMaterial({ color: '#f7cf6a', roughness: 0.5 });
    const string = new THREE.CylinderGeometry(1, 1, 1, 6);
    this.strings = STRINGS.map(() => new THREE.Mesh(string, cheese));
    this.group.add(this.whole, ...this.strings);
    this.group.traverse((object) => (object.castShadow = true));
    this.group.visible = false;
  }

  /**
   * `eating` is how long he has been eating it: 0 while he only carries it, null when he has none.
   * Everything is measured where his body is.
   */
  update(dt: number, eating: number | null, hand: Point, head: THREE.Object3D) {
    const gone = eating === null || eating > EATEN;
    // Nothing just disappears: it gets small, quickly
    this.size = THREE.MathUtils.clamp(this.size + (gone ? -dt : dt) * 9, 0, 1);
    this.group.visible = this.size > 0;
    if (!this.size) return;

    const { mouth, along, out, face, edge } = this;
    mouth.copy(MOUTH).applyQuaternion(head.quaternion).add(head.position);
    this.whole.position.set(hand.x, hand.y, (hand.z ?? 0) + 0.05);
    along.subVectors(mouth, this.whole.position).normalize();
    // The tip points at his mouth, the cheese looks at you and a little up
    face.set(0, 0.45, 1).addScaledVector(along, -face.dot(along)).normalize();
    out.crossVectors(along, face);
    this.whole.quaternion.setFromRotationMatrix(this.basis.makeBasis(out, along, face));
    this.whole.scale.setScalar(this.size * HELD);

    const time = eating ?? 0;
    const bites = min(BITES.filter((bite) => time > bite).length, BITES.length - 1);
    this.pieces.forEach((piece, i) => (piece.visible = i === bites));

    const last = BITES[bites - 1];
    const stretched = !gone && bites > 0 && time - last < SNAP[bites - 1];
    this.strings.forEach((string, i) => {
      string.visible = stretched;
      if (!stretched) return;
      edge
        .copy(this.whole.position)
        .addScaledVector(along, (RADIUS - (bites / BITES.length) * RADIUS) * HELD)
        .addScaledVector(out, STRINGS[i] * (0.4 + bites * 0.35))
        .addScaledVector(face, 0.05);
      const distance = edge.distanceTo(mouth);
      string.position.lerpVectors(edge, mouth, 0.5);
      string.quaternion.setFromUnitVectors(UP, face.subVectors(mouth, edge).normalize());
      const thin = min(0.016, 0.0045 / max(distance, 0.05)) * (i === 1 ? 1.3 : 0.8);
      string.scale.set(thin, distance, thin);
      // Used again by the next string
      face.set(0, 0.45, 1).addScaledVector(along, -face.dot(along)).normalize();
    });
  }
}

/** A slice for you. Nobody eats this one. */
export function lastSlice() {
  const mesh = new THREE.Mesh(slice(0), colored(0.6));
  mesh.position.y = RADIUS - 0.03;
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
