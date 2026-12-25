import * as THREE from 'three';
import type { Outfit } from './body';
import type { Move } from './moves';
import { nile, liveBanner } from './paint';
import { CHAIR_LIFT, box, coffee, cylinder, paint, smallChair, tin } from './props';
import { Steam } from './steam';

export type DoorId = 'work' | 'case' | 'experience' | 'about' | 'contact' | 'lost';

/** A way into a page that no sensible person would use. */
export interface Door {
  props: THREE.Object3D;
  outfit: Outfit;
  /** Where he ends up, and what he does there. */
  stand: THREE.Vector3;
  size: number;
  move: Move;
  /** He waves once when he has arrived, before anything else. */
  waves?: boolean;
  /** Seconds until he has arrived. */
  time: number;
  /** Places him while he arrives; `t` goes from 0 to 1. */
  enter: (him: THREE.Object3D, t: number) => void;
  /** He sits there. Where his feet are: see `seat` in moves.ts. */
  seat?: [y: number, z: number];
  /** The props hang on the wall, so that's where the shadows fall. */
  hangs?: boolean;
  theme?: (dark: boolean) => void;
  /** He has a cup of coffee in his hand. */
  cup?: boolean;
  /** He eats pizza there, slice after slice. */
  pizza?: boolean;
  /** Whether his picture goes up to the top of the wall (`.room-corner-tall`), or ends below the words. */
  fit?: (room: boolean) => void;
  /** Whatever never stops moving. */
  always?: (dt: number) => void;
  /** Whatever keeps moving afterwards. */
  after?: (him: THREE.Object3D, seconds: number) => void;
}

/** How high the windowsill on the About page is, and the rim of the cup on Work. */
const SILL = 0.45;
const RIM = 0.86;

const { sin, PI, min, max } = Math;
const lerp = THREE.MathUtils.lerp;
const ease = (t: number) => t * t * (3 - 2 * t);
const part = (t: number, from: number, to: number) => min(max((t - from) / (to - from), 0), 1);
/** Grows past its size and settles, like rubber. */
const spring = (t: number) => 1 - Math.exp(-6 * t) * Math.cos(11 * t) * (1 - t);

/** Jumps in an arc and gets bigger on the way: he was never small, you were far away. */
function hop(him: THREE.Object3D, t: number, from: THREE.Vector3, to: THREE.Vector3, small: number, size: number, height: number) {
  him.position.lerpVectors(from, to, t);
  him.position.y += 4 * height * t * (1 - t);
  him.scale.setScalar(lerp(small, size, ease(t)));
}

/** Work: out of a cup of coffee, which is where he spends his working day anyway. He sits on its rim. */
function bigCup(): Door {
  const props = new THREE.Group();
  const china = paint('#efe9da', 0.35);
  const teal = paint('#2f7f86', 0.4);
  china.side = THREE.DoubleSide;
  // The outside, over the rim, and down the inside
  const wall = [[0, 0], [0.62, 0], [0.7, 0.05], [0.8, RIM - 0.03], [0.77, RIM], [0.73, RIM - 0.03], [0.7, 0.4]].map(([x, y]) => new THREE.Vector2(x, y));
  const cup = new THREE.Mesh(new THREE.LatheGeometry(wall, 56), china);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.792, 0.768, 0.16, 56, 1, true), teal);
  band.position.y = 0.58;
  const surface = cylinder(0.74, 0.74, 0.01, paint('#3b2417', 0.2), 0, RIM - 0.14, 0);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 14, 32), china);
  handle.position.set(-0.84, 0, 0);
  const saucer = cylinder(1.12, 0.8, 0.07, china, 0, 0.035, 0);
  cup.position.y = 0.05;
  handle.position.y = 0.55;
  const steam = new Steam();
  steam.group.position.set(-0.3, RIM - 0.1, -0.25);
  steam.group.scale.set(1.1, 0.7, 1);
  props.add(cup, band, surface, handle, saucer, steam.group);
  props.position.set(0, 0, -0.45);
  const stand = new THREE.Vector3(0.12, RIM + 0.04, 0.24);
  return {
    props,
    outfit: 'plaid',
    stand,
    size: 0.92,
    // His knees are over the rim
    seat: [-0.09, 0.28],
    move: 'coffee',
    cup: true,
    time: 0.95,
    theme: (dark) => steam.setTheme(dark),
    enter(him, t) {
      const out = part(t, 0.15, 1);
      him.position.lerpVectors(new THREE.Vector3(0, 0.1, -0.45), stand, ease(out));
      him.position.y += sin(out * PI) * 0.2;
      him.scale.setScalar(lerp(0.45, 0.92, ease(part(t, 0.15, 0.6))));
      him.rotation.y = (1 - ease(out)) * PI * 2;
    },
    always: (dt) => steam.update(dt),
  };
}

/** Every case study: down on a swing, with a slice of pizza in one hand and the rope in the other. */
function rope(): Door {
  const props = new THREE.Group();
  // On a phone his picture ends below the words. There he comes out from behind a beam
  const beam = box(3.3, 0.24, 0.2, paint('#a86a3c', 0.7), 0, 2.2, 0.75, 0.03);
  beam.userData.noShadow = true;
  props.add(beam);
  const stand = new THREE.Vector3(0, 0.52, 0.12);
  const above = 4.2;
  // He swings around a point far above him
  const sway = (him: THREE.Object3D, angle: number) => {
    him.rotation.z = angle;
    him.position.x = stand.x + sin(angle) * above;
  };
  return {
    props,
    outfit: 'plaid',
    stand,
    size: 0.9,
    seat: [-0.09, 0.28],
    move: 'treat',
    pizza: true,
    hangs: true,
    time: 1.9,
    enter(him, t) {
      him.position.set(stand.x, stand.y + above * (1 - t) ** 2.2, stand.z);
      him.scale.setScalar(0.9);
      sway(him, sin(t * PI * 2) * (1 - t) * 0.05);
    },
    after: (him, seconds) => sway(him, sin(seconds * 1.5) * 0.02),
    fit: (room) => (beam.visible = !room),
  };
}

/** Experience: from the ceiling onto the chair. It sinks, he stares. */
function chair(): Door {
  const props = new THREE.Group();
  const seat = smallChair();
  seat.scale.set(1.45, 1, 1.2);
  const moving = seat.children.slice(2);
  for (const part of moving) part.userData.y = part.position.y;
  props.add(seat);
  props.position.set(0, 0, -0.1);
  const stand = new THREE.Vector3(-0.15, CHAIR_LIFT, 0.05);
  const sink = (him: THREE.Object3D, amount: number) => {
    // The foot stays on the ground, the rest goes down
    for (const part of moving) part.position.y = part.userData.y - amount;
    him.position.y = CHAIR_LIFT - amount;
  };
  return {
    props,
    outfit: 'hoodie',
    stand,
    size: 0.9,
    seat: [0.05, 0.42],
    move: 'coffee',
    cup: true,
    time: 0.6,
    enter(him, t) {
      him.position.set(stand.x, CHAIR_LIFT + (1 - t * t) * 2.6, stand.z);
      him.scale.setScalar(0.9);
    },
    after: (him, seconds) => sink(him, min(seconds * 0.08, 0.22)),
  };
}

/** About: the windowsill. He was behind the curtain the whole time. */
function curtain(): Door {
  const props = new THREE.Group();
  const white = paint('#ece8dc', 0.7);
  const views = { night: nile(true), morning: nile(false) };
  const view = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.7), new THREE.MeshBasicMaterial({ map: views.night }));
  view.position.set(0.15, 1.35, -0.3);
  // The upper part of the picture: sky, the other bank and the boats
  for (const map of Object.values(views)) {
    map.repeat.set(1, 0.9);
    map.offset.set(0, 0.1);
  }
  props.add(view, box(1.95, 0.1, 0.72, white, 0.1, SILL - 0.05, 0.02, 0.03), box(1.9, 0.12, 0.14, white, 0.15, 2.22, -0.26, 0.03));
  for (const x of [-0.72, 0.15, 1.02]) props.add(box(x === 0.15 ? 0.06 : 0.12, 1.75, 0.12, white, x, 1.36, -0.26, 0.02));
  const cloth = new THREE.PlaneGeometry(0.85, 1.9, 30, 1);
  const points = cloth.attributes.position;
  for (let i = 0; i < points.count; i++) points.setZ(i, sin(points.getX(i) * 24) * 0.05);
  cloth.computeVertexNormals();
  const fabric = paint('#d9b98a', 0.95);
  fabric.side = THREE.DoubleSide;
  const sheet = new THREE.Mesh(cloth, fabric);
  sheet.position.set(-0.8, 1.33, 0.46);
  const cup = coffee();
  cup.scale.setScalar(0.75);
  cup.position.set(0.85, SILL, 0);
  props.add(sheet, cup);
  props.position.x = -0.16;
  const stand = new THREE.Vector3(0.04, SILL, 0.3);
  return {
    props,
    outfit: 'hoodie',
    stand,
    size: 0.95,
    // His knees are over the edge
    seat: [-0.09, 0.28],
    hangs: true,
    move: 'idle',
    waves: true,
    time: 1,
    theme(dark) {
      view.material.map = dark ? views.night : views.morning;
    },
    enter(him, t) {
      const out = ease(part(t, 0.15, 0.95));
      him.position.set(lerp(-1, stand.x, out), SILL, lerp(0, stand.z, out));
      him.scale.setScalar(0.95);
      const push = sin(part(t, 0, 0.8) * PI);
      sheet.scale.x = 1 - push * 0.4;
      sheet.position.x = -0.8 - push * 0.16;
    },
  };
}

/** Contact: he went into the biscuit tin, and now he's on the laptop. Dressed for it. */
function screen(): Door {
  const props = new THREE.Group();
  const metal = paint('#b4bbb9', 0.4, 0.35);
  const picture = new THREE.Mesh(new THREE.PlaneGeometry(2.06, 1.62), new THREE.MeshBasicMaterial({ color: '#141c1d' }));
  picture.position.set(0, 1.02, 0.02);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.135), new THREE.MeshBasicMaterial({ map: liveBanner(), transparent: true }));
  banner.position.set(-0.4, 1.7, 0.03);
  const box1 = tin();
  box1.scale.setScalar(0.85);
  box1.position.set(1.25, 0, 0.5);
  props.add(box(2.2, 1.76, 0.07, metal, 0, 1.01, -0.03, 0.04), picture, banner, box(2.2, 0.1, 1.1, metal, 0, 0.05, 0.45, 0.04), box(1.9, 0.02, 0.5, paint('#2a3233', 0.6), 0, 0.105, 0.3, 0), box1);
  props.position.set(-0.3, 0, -0.55);
  const stand = new THREE.Vector3(-0.42, 0.24, -0.4);
  const off = new THREE.Color('#141c1d');
  const on = new THREE.Color('#4f8f95');
  return {
    props,
    outfit: 'blazer',
    stand,
    size: 0.8,
    move: 'pointLeft',
    time: 0.7,
    enter(him, t) {
      // Switched on like an old television: a line first, then a picture
      const open = ease(part(t, 0.45, 1));
      banner.visible = t > 0.9;
      picture.material.color.lerpColors(off, on, open);
      him.position.set(stand.x, lerp(1, stand.y, open), stand.z);
      him.scale.set(0.8 * ease(part(t, 0.2, 0.5)) + 0.001, lerp(0.02, 0.8, open), 0.1);
    },
  };
}

/** 404: out of the wall socket, with a plug that belonged to something. */
function socket(): Door {
  const props = new THREE.Group();
  const white = paint('#ece8dc', 0.5);
  const black = paint('#1b1410', 1);
  const face = cylinder(0.3, 0.3, 0.03, paint('#d8d3c4', 0.5), 0, 0.95, 0.07);
  face.rotation.x = PI / 2;
  props.add(box(0.95, 0.95, 0.1, white, 0, 0.95, 0, 0.06), face);
  for (const x of [-0.11, 0.11]) {
    const hole = cylinder(0.045, 0.045, 0.03, black, x, 0.95, 0.09);
    hole.rotation.x = PI / 2;
    props.add(hole);
  }
  props.position.set(-0.95, 0, -0.3);
  const stand = new THREE.Vector3(0.45, 0, 0.3);
  const from = new THREE.Vector3(-0.84, 0.9, 0);
  return {
    props,
    outfit: 'hoodie',
    stand,
    size: 1,
    hangs: true,
    move: 'show',
    time: 0.95,
    enter(him, t) {
      const out = part(t, 0.05, 0.85);
      hop(him, out, from, stand, 0.05, 1, 0.45);
      him.scale.x *= spring(part(t, 0.25, 1));
      him.rotation.z = sin(t * 60) * 0.05 * (1 - t);
    },
  };
}

export const doors: Record<DoorId, () => Door> = { work: bigCup, case: rope, experience: chair, about: curtain, contact: screen, lost: socket };

/** What he pulled out, on a cable that leads nowhere useful. */
export function plug() {
  const group = new THREE.Group();
  const black = paint('#1b2426', 0.6);
  const pin = paint('#c9ccce', 0.3, 0.7);
  group.add(cylinder(0.075, 0.055, 0.15, black, 0, 0.02, 0));
  for (const x of [-0.035, 0.035]) group.add(cylinder(0.012, 0.012, 0.11, pin, x, 0.14, 0));
  const path = new THREE.CatmullRomCurve3([[0, -0.05, 0], [-0.03, -0.3, 0.05], [-0.16, -0.6, 0.1], [-0.4, -0.72, 0.15], [-1.6, -0.74, 0.2]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(path, 40, 0.022, 8), black));
  return group;
}
