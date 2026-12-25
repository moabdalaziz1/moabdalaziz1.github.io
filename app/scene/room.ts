import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { drawers, type Drawer } from '../data/drawers';
import { cairo, chalkboard, liveBanner, wood } from './paint';
import { box, coffee, cylinder, paint } from './props';
import { CHAIR_TOP, type World } from './world';
import landingPage from '../assets/images/ar-landing-page-small.webp';

const KEY_COLUMNS = 13;
const KEY_ROWS = 4;

/** The five drawers under his desk, one per project. */
const DRAWER = { width: 2.4, height: 1.25, y: -1.36, z: 2.02, travel: 1.35, gap: 2.5, last: 2.7 };
/** Where a drawer is, from left to right. */
export const drawerX = (slug: Drawer['slug']) => DRAWER.last - (drawers.length - 1 - drawers.findIndex((d) => d.slug === slug)) * DRAWER.gap;
const PEEK = 0.1;
const SHAKE_TIME = 0.75;

/** A drawer, and the project's own little world in it, which pops up like a paper card. */
interface Slot {
  group: THREE.Group;
  world: THREE.Group;
  x: number;
  open: number;
  speed: number;
  /** Seconds of shaking left. */
  shaking: number;
}

/** His room, seen from desk height: only a few objects, and every one is there for a reason. */
export class Room {
  readonly group = new THREE.Group();
  private readonly world: World;
  private readonly chair = new THREE.Group();
  private readonly piston: THREE.Mesh;
  private readonly keys: THREE.InstancedMesh;
  private readonly keyLift = new Float32Array(KEY_COLUMNS * KEY_ROWS);
  private readonly keySpeed = new Float32Array(KEY_COLUMNS * KEY_ROWS);
  private readonly matrix = new THREE.Matrix4();
  private readonly screen: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly banner: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly wall = paint('#9fcac7', 1);
  private readonly white = paint('#ece8dc', 0.7);
  private readonly bulb = new THREE.MeshBasicMaterial();
  private readonly view: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly views = { night: cairo(true), morning: cairo(false) };
  private readonly slots = new Map<Drawer['slug'], Slot>();
  private open: Drawer['slug'] | null = null;
  /** The drawer somebody is pointing at, and one that stays a little open. */
  private peeking: Drawer['slug'] | null = null;
  private ajar: Drawer['slug'] | null = null;
  private keysMoving = true;
  private empties = 0;

  constructor(world: World) {
    this.world = world;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), this.wall);
    back.position.set(0, 4, -3.4);
    this.group.add(back);

    this.view = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 5), new THREE.MeshBasicMaterial());
    this.addWindow();
    this.addDesk();
    this.addLamp();
    this.addKitchen();

    // Laptop
    const { keyboard } = world;
    const metal = paint('#b4bbb9', 0.4, 0.35);
    const dark = paint('#2a3233', 0.6);
    const width = keyboard.right - keyboard.left;
    const middle = (keyboard.left + keyboard.right) / 2;
    this.group.add(box(width, 0.13, 2.3, metal, middle, 0.065, 0, 0.06));
    this.group.add(box(1, 0.01, 0.6, paint('#a3abaa', 0.5), middle, 0.132, 0.72, 0));
    this.keys = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.06, 0.2), dark, KEY_COLUMNS * KEY_ROWS);
    this.keys.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.keys.frustumCulled = false;
    this.group.add(this.keys);

    const lid = new THREE.Group();
    lid.position.set(middle, 0.13, -1.12);
    lid.rotation.x = -0.18;
    lid.add(box(width, 2.15, 0.09, metal, 0, 1.075, -0.05, 0.04));
    this.screen = new THREE.Mesh(
      new THREE.PlaneGeometry(width - 0.16, 1.98),
      new THREE.MeshBasicMaterial({ color: '#141c1d' }),
    );
    this.screen.position.set(0, 1.08, 0.005);
    this.banner = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 0.2),
      new THREE.MeshBasicMaterial({ map: liveBanner(), transparent: true }),
    );
    this.banner.position.set(-0.62, 1.9, 0.02);
    this.banner.visible = false;
    lid.add(this.screen, this.banner);
    this.group.add(lid);

    // Medical chair. The group's origin is the top of the seat.
    const { seat } = world;
    const fabric = paint('#3f6f73', 0.85);
    const seatWidth = seat.right - 4.6;
    const seatX = (seat.right + 4.6) / 2;
    this.chair.add(box(seatWidth, 0.5, 4.4, fabric, seatX, -0.25, -0.3, 0.2));
    this.chair.add(box(0.55, 6.4, 3.8, fabric, seat.right + 0.29, 3.4, -0.3, 0.24));
    this.chair.add(box(0.5, 1, 2.6, this.white, seat.right + 0.1, 1.2, -0.3, 0.2));
    this.chair.add(box(seatWidth - 0.8, 0.16, 3.4, metal, seatX, -0.58, -0.3, 0.05));
    this.group.add(this.chair);
    this.piston = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 1, 20), metal);
    this.piston.position.set(seatX, 0, -0.3);
    this.group.add(this.piston);

    this.group.traverse((object) => {
      if (object instanceof THREE.Mesh && !(object.material instanceof THREE.MeshBasicMaterial)) {
        object.castShadow = object !== back;
        object.receiveShadow = true;
      }
    });
    this.settle();
    this.update(0);
  }

  /** Everything that never moves becomes one mesh per material, which is much faster to draw. */
  private settle() {
    const moving: THREE.Object3D[] = [this.chair, this.piston, this.keys, this.screen, this.banner, this.view, ...[...this.slots.values()].map((d) => d.group)];
    const byMaterial = new Map<THREE.Material, THREE.Mesh[]>();
    const collect = (object: THREE.Object3D) => {
      if (moving.includes(object)) return;
      if (object instanceof THREE.Mesh) byMaterial.set(object.material, [...(byMaterial.get(object.material) ?? []), object]);
      object.children.forEach(collect);
    };
    this.group.updateMatrixWorld(true);
    collect(this.group);
    for (const [material, meshes] of byMaterial) {
      if (meshes.length < 2) continue;
      const parts = meshes.map((mesh) => {
        const flat = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
        return flat.applyMatrix4(mesh.matrixWorld);
      });
      const merged = new THREE.Mesh(mergeGeometries(parts), material);
      merged.castShadow = meshes[0].castShadow;
      merged.receiveShadow = meshes[0].receiveShadow;
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        mesh.removeFromParent();
      }
      for (const part of parts) part.dispose();
      this.group.add(merged);
    }
  }

  private addWindow() {
    const window = new THREE.Group();
    window.position.set(3.4, 4.9, -3.34);
    window.add(this.view);
    for (const x of [-2.2, 0, 2.2]) window.add(box(x ? 0.24 : 0.12, 5.3, 0.22, this.white, x, 0, 0.08, 0.04));
    window.add(box(4.6, 0.24, 0.22, this.white, 0, 2.55, 0.08, 0.04), box(5, 0.24, 0.55, this.white, 0, -2.6, 0.2, 0.06));

    // One curtain, gathered in folds
    const cloth = new THREE.PlaneGeometry(1.5, 6.4, 40, 1);
    const points = cloth.attributes.position;
    for (let i = 0; i < points.count; i++) points.setZ(i, Math.sin(points.getX(i) * 17) * 0.1);
    cloth.computeVertexNormals();
    const curtain = new THREE.Mesh(cloth, paint('#d9b98a', 0.95));
    curtain.material.side = THREE.DoubleSide;
    curtain.position.set(2.75, -0.1, 0.5);
    window.add(curtain);
    this.group.add(window);
  }

  private addDesk() {
    const top = paint('#ffffff', 0.62);
    top.map = wood();
    this.group.add(box(17.4, 0.42, 5.5, top, -4.2, -0.21, -0.6, 0.1));
    const inside = paint('#7d5636', 0.9);
    // The cabinet: a back, two sides, and strips between the drawers
    const left = drawerX(drawers[0].slug) - DRAWER.gap / 2;
    const right = DRAWER.last + DRAWER.gap / 2;
    const width = right - left;
    const middle = (left + right) / 2;
    this.group.add(box(width, 2.4, 0.1, inside, middle, -1.6, 0, 0));
    for (const x of [left, right + 0.1]) this.group.add(box(0.2, 7, 4.6, this.white, x, -3.9, -0.4, 0.05));
    this.group.add(box(width, 0.24, 0.3, this.white, middle, -0.55, 1.85, 0.03), box(width, 4.8, 0.3, this.white, middle, -4.41, 1.85, 0.03));

    const knob = new THREE.SphereGeometry(0.13, 20, 14);
    const brass = paint('#c8a05a', 0.35, 0.6);
    for (const { slug } of drawers) {
      const x = drawerX(slug);
      if (x < DRAWER.last) this.group.add(box(0.12, 1.5, 0.3, this.white, x + DRAWER.gap / 2, -1.35, 1.85, 0.03));
      const group = new THREE.Group();
      group.position.set(x, DRAWER.y, DRAWER.z);
      const handle = new THREE.Mesh(knob, brass);
      handle.position.set(0, 0.4, 0.17);
      const half = DRAWER.width / 2 - 0.12;
      group.add(box(DRAWER.width - 0.06, DRAWER.height, 0.14, this.white, 0, 0, 0, 0.06), handle);
      group.add(box(half * 2, 0.08, 1.9, inside, 0, -0.5, -0.98, 0));
      group.add(box(0.08, 0.9, 1.9, inside, -half, -0.1, -0.98, 0), box(0.08, 0.9, 1.9, inside, half, -0.1, -0.98, 0));
      const world = WORLDS[slug]();
      world.position.z = -0.6;
      group.add(world);
      this.group.add(group);
      this.slots.set(slug, { group, world, x, open: 0, speed: 0, shaking: 0 });
    }
  }

  private addLamp() {
    const enamel = paint('#e08a3c', 0.45);
    const lamp = new THREE.Group();
    lamp.position.set(-1.35, 0, -2.1);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.14, 32), enamel);
    base.position.y = 0.07;
    const rod = (from: THREE.Vector3, to: THREE.Vector3) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, from.distanceTo(to), 10), enamel);
      mesh.position.lerpVectors(from, to, 0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
      return mesh;
    };
    const foot = new THREE.Vector3(0, 0.1, 0);
    const elbow = new THREE.Vector3(0.5, 1.9, 0);
    const neck = new THREE.Vector3(-0.35, 3.3, 0.5);
    const joint = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), enamel);
    joint.position.copy(elbow);
    const shadeSide = new THREE.LatheGeometry([[0.14, 0.42], [0.2, 0.3], [0.36, 0.12], [0.62, -0.28]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
    const shell = enamel.clone();
    shell.side = THREE.DoubleSide;
    const shade = new THREE.Mesh(shadeSide, shell);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), this.bulb);
    bulb.position.y = -0.08;
    const head = new THREE.Group();
    head.position.copy(neck);
    head.rotation.set(-0.25, 0, -0.3);
    head.add(shade, bulb);
    lamp.add(base, rod(foot, elbow), rod(elbow, neck), joint, head);
    this.group.add(lamp);
  }

  /** The coffee corner: his cup and a kanaka. */
  private addKitchen() {
    const { cup } = this.world;
    const x = (cup.left + cup.right) / 2;
    const radius = (cup.right - cup.left) / 2;
    const china = paint('#efe9da', 0.35);
    const outline = (points: number[][]) => points.map(([px, py]) => new THREE.Vector2(px, py));
    const mug = new THREE.Mesh(
      new THREE.LatheGeometry(
        outline([[0, 0], [radius * 0.8, 0], [radius * 0.9, 0.08], [radius, 0.35], [radius, cup.top - 0.03], [radius - 0.04, cup.top], [radius - 0.08, cup.top - 0.03], [radius - 0.08, 0.4]]),
        40,
      ),
      china,
    );
    mug.position.set(x, 0, 0);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.006, radius + 0.006, 0.16, 40, 1, true), paint('#2f7f86', 0.4));
    stripe.position.set(x, cup.top * 0.72, 0);
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(radius - 0.07, 32), paint('#3b2417', 0.25));
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.set(x, cup.top - 0.22, 0);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.075, 12, 28), china);
    handle.position.set(cup.left - 0.08, cup.top * 0.5, 0);
    this.group.add(mug, stripe, coffee, handle);

    const copper = paint('#b8683a', 0.3, 0.55);
    copper.side = THREE.DoubleSide;
    const kanaka = new THREE.Mesh(
      new THREE.LatheGeometry(outline([[0, 0], [0.5, 0], [0.56, 0.1], [0.5, 0.45], [0.34, 0.78], [0.42, 1]]), 32),
      copper,
    );
    kanaka.position.set(-2.75, 0, -2.2);
    const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.8, 4, 10), paint('#4a2f1e', 0.7));
    grip.position.set(-3.55, 1.06, -2.2);
    grip.rotation.z = 1.35;
    this.group.add(kanaka, grip);
  }

  setTheme(dark: boolean) {
    this.wall.color.set(dark ? '#3d7d8c' : '#a8d6d3');
    this.view.material.map = dark ? this.views.night : this.views.morning;
    this.view.material.needsUpdate = true;
    this.bulb.color.set(dark ? '#ffdf9e' : '#f3ead6');
  }

  setLive(texture: THREE.Texture | null) {
    const { material } = this.screen;
    if (material.map === texture) return;
    material.map = texture;
    material.color.set(texture ? '#ffffff' : '#141c1d');
    material.needsUpdate = true;
    this.banner.visible = texture !== null;
  }

  /** Slides one drawer open and the others shut. `now` skips the movement. */
  openDrawer(slug: Drawer['slug'] | null, now = false) {
    this.open = slug;
    if (now) this.settleDrawers();
  }

  /** Opens it a crack while somebody points at it. */
  peek(slug: Drawer['slug'] | null) {
    this.peeking = slug;
  }

  /** Leaves this one a little open. */
  leaveAjar(slug: Drawer['slug'] | null, now = false) {
    this.ajar = slug;
    if (now) this.settleDrawers();
  }

  /** Something in there wants out. */
  shake(slug: Drawer['slug']) {
    this.slots.get(slug)!.shaking = SHAKE_TIME;
  }

  private goal(slug: Drawer['slug']) {
    return slug === this.open ? 1 : slug === this.peeking || slug === this.ajar ? PEEK : 0;
  }

  private settleDrawers() {
    for (const [slug, slot] of this.slots) {
      slot.speed = 0;
      slot.open = this.goal(slug);
    }
  }

  /** A point on a drawer's front: -1 to 1 from left to right and from bottom to top. */
  drawerFront(slug: Drawer['slug'], side: number, height: number, out: THREE.Vector3) {
    const { position } = this.slots.get(slug)!.group;
    return out.set(position.x + (side * DRAWER.width) / 2, position.y + (height * DRAWER.height) / 2, position.z + 0.07);
  }

  /** One more empty cup. They stay. */
  stackCup() {
    const cup = coffee();
    const i = this.empties++;
    cup.position.set(-2.32 + Math.sin(i * 2.4) * 0.05, i * 0.4, -1.05);
    cup.rotation.y = i * 1.9;
    cup.traverse((part) => (part.castShadow = part.receiveShadow = true));
    this.group.add(cup);
    return this.empties;
  }

  /** Letters fly up around the place he landed. */
  popKeys(x: number, strength: number) {
    for (let i = 0; i < this.keyLift.length; i++) {
      const distance = Math.hypot(this.keyX(i) - x, this.keyZ(i) * 0.7);
      this.keySpeed[i] = Math.max(0, strength * (1 - distance / 1.6)) * (0.6 + ((i * 37) % 10) / 12);
    }
    this.keysMoving = true;
  }

  update(dt: number) {
    const { seat } = this.world;
    this.chair.position.y = seat.top;
    const bottom = CHAIR_TOP - 5;
    this.piston.scale.y = seat.bottom - bottom;
    this.piston.position.y = (seat.bottom + bottom) / 2;

    for (const [slug, slot] of this.slots) {
      slot.speed = (slot.speed + (this.goal(slug) - slot.open) * 130 * dt) * Math.exp(-14 * dt);
      slot.open = Math.max(0, slot.open + slot.speed * dt);
      slot.shaking = Math.max(0, slot.shaking - dt);
      const shake = Math.sin((slot.shaking / SHAKE_TIME) * Math.PI);
      slot.group.position.x = slot.x + Math.sin(slot.shaking * 52) * shake * 0.05;
      slot.group.position.z = DRAWER.z + (slot.open + shake * 0.09) * DRAWER.travel;
      slot.group.rotation.z = Math.sin(slot.shaking * 41) * shake * 0.014;
      // Inside, things unfold once there is room above them
      const pop = THREE.MathUtils.smoothstep(slot.open, 0.55, 1);
      slot.world.visible = pop > 0;
      slot.world.position.y = -0.44 + pop * 0.5;
      slot.world.scale.set(0.92, Math.max(pop + Math.sin(pop * Math.PI) * 0.18, 0.001) * 0.92, 0.92);
    }

    if (!this.keysMoving) return;
    this.keysMoving = false;
    for (let i = 0; i < this.keyLift.length; i++) {
      if (this.keyLift[i] > 0 || this.keySpeed[i] > 0) {
        this.keySpeed[i] -= 30 * dt;
        this.keyLift[i] = Math.max(0, this.keyLift[i] + this.keySpeed[i] * dt);
        if (this.keyLift[i] === 0) this.keySpeed[i] = 0;
        this.keysMoving = true;
      }
      this.matrix.makeRotationX(this.keyLift[i] * 2.4);
      this.matrix.setPosition(this.keyX(i), 0.15 + this.keyLift[i], this.keyZ(i));
      this.keys.setMatrixAt(i, this.matrix);
    }
    this.keys.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    for (const texture of Object.values(this.views)) texture.dispose();
  }

  private keyX(i: number) {
    const { left, right } = this.world.keyboard;
    return (left + right) / 2 + ((i % KEY_COLUMNS) - (KEY_COLUMNS - 1) / 2) * 0.235;
  }

  private keyZ(i: number) {
    return -0.82 + Math.floor(i / KEY_COLUMNS) * 0.25;
  }
}

/** Bing: a table for two, still waiting. */
function restaurant() {
  const group = new THREE.Group();
  const cloth = paint('#f3efe4', 0.9);
  const wooden = paint('#a86a3c', 0.7);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.26, 32), cloth);
  top.position.y = 0.72;
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.2, 0.62, 16), wooden);
  leg.position.y = 0.31;
  group.add(top, leg);
  for (const side of [-1, 1]) {
    group.add(box(0.44, 0.08, 0.44, wooden, side * 0.86, 0.44, 0, 0.03), box(0.07, 0.78, 0.44, wooden, side * 1.06, 0.8, 0, 0.03));
    for (const z of [-0.17, 0.17]) group.add(box(0.06, 0.42, 0.06, wooden, side * 0.86, 0.21, z, 0));
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.03, 24), paint('#2f7f86', 0.4));
    plate.position.set(side * 0.27, 0.87, 0.05);
    group.add(plate);
  }
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.24, 10), cloth);
  candle.position.set(0, 0.97, -0.08);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffb04a' }));
  flame.scale.y = 1.7;
  flame.position.set(0, 1.16, -0.08);
  group.add(candle, flame);
  return group;
}

/** AR Landing Page: the real public screenshot, in a frame. */
function picture() {
  const group = new THREE.Group();
  const texture = new THREE.TextureLoader().load(landingPage);
  texture.colorSpace = THREE.SRGBColorSpace;
  const image = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 0.94), new THREE.MeshBasicMaterial({ map: texture }));
  image.position.set(0, 0.8, 0.045);
  group.add(box(2.1, 1.12, 0.07, paint('#b98545', 0.6), 0, 0.8, 0, 0.03), image);
  group.rotation.x = -0.12;
  return group;
}

// The worlds of the projects under NDA are generic props. They must never hint at the real products.

/** Light from below, and a vault door. */
function vault() {
  const group = new THREE.Group();
  const steel = paint('#8d9a9c', 0.35, 0.5);
  const dark = paint('#4d5a5d', 0.4, 0.5);
  const brass = paint('#c8a05a', 0.35, 0.6);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.5), new THREE.MeshBasicMaterial({ color: '#ffcf7a' }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.4;
  const disc = (radius: number, depth: number, material: THREE.Material, z: number) => {
    const mesh = cylinder(radius, radius, depth, material, 0, 0.72, z);
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  };
  group.add(glow, box(1.5, 1.3, 0.12, dark, 0, 0.65, -0.06, 0.05), disc(0.52, 0.1, steel, 0.04), disc(0.4, 0.04, dark, 0.09), disc(0.09, 0.12, brass, 0.13));
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 10, 32), brass);
  wheel.position.set(0, 0.72, 0.16);
  group.add(wheel);
  for (const angle of [0, 1, 2]) {
    const spoke = box(0.5, 0.035, 0.035, brass, 0, 0.72, 0.16, 0);
    spoke.rotation.z = (angle * Math.PI) / 3 + 0.3;
    group.add(spoke);
  }
  return group;
}

/** The corner of a shipping container that doesn't fit. */
function container() {
  const group = new THREE.Group();
  const steel = paint('#c26a45', 0.6);
  const edge = paint('#8f4a2f', 0.6);
  const crate = new THREE.Group();
  crate.add(box(1.7, 0.8, 0.3, steel, 0, 0, 0, 0));
  for (let i = 0; i < 9; i++) crate.add(box(0.07, 0.72, 0.04, edge, -0.72 + i * 0.18, 0, 0.16, 0));
  for (const y of [-0.4, 0.4]) crate.add(box(1.78, 0.09, 0.38, edge, 0, y, 0, 0.01));
  for (const x of [-0.85, 0.85]) crate.add(box(0.09, 0.88, 0.38, edge, x, 0, 0, 0.01));
  crate.position.set(0.1, 0.62, 0);
  crate.rotation.z = 0.36;
  group.add(crate);
  return group;
}

/** A classroom, with one question on the board. */
function classroom() {
  const group = new THREE.Group();
  const wooden = paint('#b98545', 0.7);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.7), new THREE.MeshBasicMaterial({ map: chalkboard() }));
  board.position.set(0, 0.95, -0.03);
  group.add(box(1.62, 0.82, 0.06, wooden, 0, 0.95, -0.07, 0.02), board);
  for (const x of [-0.7, 0.7]) group.add(box(0.06, 0.6, 0.06, wooden, x, 0.3, -0.07, 0));
  for (const x of [-0.62, 0, 0.62]) group.add(box(0.42, 0.05, 0.22, wooden, x, 0.62, 0.12, 0.01), box(0.05, 0.6, 0.05, wooden, x, 0.32, 0.12, 0));
  return group;
}

const WORLDS: Record<Drawer['slug'], () => THREE.Group> = {
  bing: restaurant,
  'ar-landing-page': picture,
  'seven-consumer-app': vault,
  'teu-logistics': container,
  'opd-e-learning': classroom,
};
