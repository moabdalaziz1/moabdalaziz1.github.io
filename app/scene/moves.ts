import * as THREE from 'three';
import { STANDING, type Joint, type Pose } from './ragdoll';

export type Vec = [x: number, y: number, z: number];

/** Everything a movement decides at one moment. Lengths are in scene units, angles in radians. */
export interface Frame {
  /** Moves the hips away from where they are when he stands. */
  hips: Vec;
  /** Torso: towards the right of the picture, forward, and turned around itself. */
  torso: Vec;
  /** Head on top of the torso: tilt, nod and turn. */
  head: Vec;
  /** Hands, measured from the middle of the shoulders. They follow the torso. */
  handL: Vec;
  handR: Vec;
  /** Which way the elbows point. */
  elbowL: Vec;
  elbowR: Vec;
  /** Feet on the ground, relative to where he stands. */
  footL: Vec;
  footR: Vec;
  /** Smile, surprise, closed eyes, hood up: each from 0 to 1. */
  face: [smile: number, wow: number, closed: number, hood: number];
  /** Where the eyes go: sideways and down. */
  gaze: [yaw: number, pitch: number];
}

const TORSO = STANDING.shoulderR.y - STANDING.hipR.y;
const NECK = STANDING.head.y - STANDING.shoulderR.y;
const length = (a: Joint, b: Joint) => Math.hypot(STANDING[a].x - STANDING[b].x, STANDING[a].y - STANDING[b].y);
const UPPER_ARM = length('shoulderR', 'elbowR');
const FOREARM = length('elbowR', 'handR');
const THIGH = length('hipR', 'kneeR');
const SHIN = length('kneeR', 'footR');

const { sin, cos, max, min, abs, PI } = Math;
const ease = (t: number) => t * t * (3 - 2 * t);
/** 0 before `from`, 1 after `to`, smooth in between. */
const ramp = (t: number, from: number, to: number) => ease(min(max((t - from) / (to - from), 0), 1));
/** Rises, holds and falls. */
const hold = (t: number, a: number, b: number, c: number, d: number) => ramp(t, a, b) * (1 - ramp(t, c, d));

const stand = (): Frame => ({
  hips: [0, -0.004, 0],
  torso: [0, 0, 0],
  head: [0, 0, 0],
  handL: [STANDING.handL.x, STANDING.handL.y - STANDING.shoulderL.y, 0.02],
  handR: [STANDING.handR.x, STANDING.handR.y - STANDING.shoulderR.y, 0.02],
  elbowL: [-1, -0.2, -0.5],
  elbowR: [1, -0.2, -0.5],
  footL: [STANDING.footL.x, STANDING.footL.y, 0],
  footR: [STANDING.footR.x, STANDING.footR.y, 0],
  face: [0, 0, 0, 0],
  gaze: [0, 0],
});

const moves = {
  /** Breathes, shifts his weight and looks around as if he forgot something. */
  idle(t) {
    const f = stand();
    const breath = sin(t * 2.2);
    const weight = sin(t * 0.7) * 0.6 + sin(t * 0.31) * 0.4;
    f.hips = [weight * 0.018, -0.008 - abs(weight) * 0.004, 0];
    f.torso = [weight * -0.03, breath * 0.012, 0];
    f.head = [weight * 0.05, 0, 0];
    f.handL[1] += breath * 0.006;
    f.handR[1] += breath * 0.006;
    const glance = hold(t % 9, 5, 5.3, 6.6, 7) - hold(t % 13, 10, 10.3, 11.2, 11.6);
    f.gaze = [glance * 0.35, 0];
    f.head[2] = glance * 0.12;
    return f;
  },

  wave(t) {
    const f = stand();
    const c = t % 3.4;
    const up = hold(c, 0, 0.35, 2.3, 2.8);
    const swing = sin(c * 11) * up;
    f.hips = [0.015 * up, -0.012, 0];
    f.torso = [0.06 * up, 0, -0.08 * up];
    f.head = [-0.12 * up, 0, 0];
    f.handL = [-0.335 - 0.135 * up + swing * 0.07, -0.43 + 0.62 * up, 0.02 + 0.08 * up];
    f.elbowL = [-1, -0.2 - 0.6 * up, -0.5 * (1 - up)];
    f.face[0] = up;
    return f;
  },

  /** Throws the head back, then folds over his own belly. */
  laugh(t) {
    const f = stand();
    const c = t % 3.6;
    const back = hold(c, 0, 0.3, 1.1, 1.5);
    const fold = hold(c, 1.2, 1.7, 3, 3.6);
    const shake = sin(t * 21) * (0.35 + 0.65 * max(back, fold));
    f.hips = [0, -0.02 - fold * 0.05 + shake * 0.006, -fold * 0.06];
    f.torso = [shake * 0.012, -0.16 * back + 0.5 * fold + shake * 0.02, 0];
    f.head = [shake * 0.02, -0.28 * back + 0.12 * fold + shake * 0.03, 0];
    f.handL = [-0.1, -0.2 + shake * 0.008, 0.19];
    f.handR = [0.1, -0.23 + shake * 0.008, 0.18];
    f.elbowL = [-1, -0.3, 0];
    f.elbowR = [1, -0.3, 0];
    f.face = [1, 0, 0.85, 0];
    return f;
  },

  /** Hand on the goatee, eyes on a problem somewhere up there. */
  think(t) {
    const f = stand();
    const side = ramp(t % 7, 3, 3.6) * (1 - ramp(t % 7, 6.4, 7)) * 2 - 1;
    const tap = max(0, sin(t * 5)) * hold(t % 7, 1, 1.2, 2.4, 2.6);
    f.hips = [0.02, -0.01, 0];
    f.torso = [-0.035, 0.03 + sin(t * 1.8) * 0.008, 0.05];
    f.head = [0.1 * side, -0.1, 0.14 * side];
    f.handL = [-0.05, 0.025 - tap * 0.014, 0.29];
    f.handR = [-0.07, -0.21, 0.185];
    f.elbowL = [-0.35, -1, 0.15];
    f.elbowR = [0.9, -0.6, 0];
    f.gaze = [0.38 * side, -0.32];
    return f;
  },

  /** Full commitment, and he enjoys every second of it. */
  dance(t) {
    const f = stand();
    const p = t * PI * 2 * 0.95;
    const s = sin(p);
    const beat = abs(cos(p));
    f.hips = [s * 0.075, -0.05 - beat * 0.035, 0];
    f.torso = [-s * 0.16, 0.05 + beat * 0.05, s * 0.4];
    f.head = [s * 0.16, 0.05 + beat * 0.1, -s * 0.3];
    f.handL = [-0.27, -0.1 + s * 0.2, 0.2 + s * 0.05];
    f.handR = [0.27, -0.1 - s * 0.2, 0.2 - s * 0.05];
    f.elbowL = [-1, -0.7, -0.2];
    f.elbowR = [1, -0.7, -0.2];
    f.footL = [-0.15, 0.07 + max(0, s) * 0.09, max(0, s) * 0.05];
    f.footR = [0.15, 0.07 + max(0, -s) * 0.09, max(0, -s) * 0.05];
    f.face[0] = 1;
    return f;
  },

  /** Five minutes. He sinks lower and lower, catches himself, and continues. */
  sleep(t) {
    const f = stand();
    const breath = sin(t * 1.5);
    const c = t % 7;
    const sink = c < 5.8 ? ease(c / 5.8) : 1 - ramp(c, 5.8, 6.05);
    f.hips = [0, -0.4, -0.12];
    f.torso = [0.05 * sink, 0.16 + 0.12 * sink + breath * 0.02, 0];
    f.head = [0.1 + 0.22 * sink, 0.12 + 0.26 * sink + breath * 0.02, 0];
    f.handL = [-0.13, 0.01, 0.25];
    f.handR = [0.13, 0.01, 0.25];
    f.elbowL = [-1, -0.3, -0.3];
    f.elbowR = [1, -0.3, -0.3];
    f.footL = [-0.14, 0.07, 0.22];
    f.footR = [0.14, 0.07, 0.22];
    f.face = [0, 0, 1, 1];
    return f;
  },

  /** On the edge of the desk, legs hanging, and in no hurry at all. */
  sit(t) {
    const f = stand();
    const breath = sin(t * 2);
    f.hips = [0, 0.13 - STANDING.hipR.y, 0];
    f.torso = [sin(t * 0.8) * 0.03, -0.03 + breath * 0.012, 0];
    f.head = [sin(t * 0.8) * 0.05, 0.02, 0];
    f.handL = [-0.33, -0.4, 0.06];
    f.handR = [0.33, -0.4, 0.06];
    f.footL = [-0.13, -0.16, 0.27 + sin(t * 4.2) * 0.06];
    f.footR = [0.13, -0.16, 0.27 - sin(t * 4.2) * 0.06];
    return f;
  },

  /** One hand over his eyes, the phone under the other arm. Very thorough. */
  search(t) {
    const f = stand();
    const scan = sin(t * 0.9);
    const lean = 0.1 + hold(t % 6, 2.5, 3.1, 4.6, 5.2) * 0.16;
    f.hips = [scan * 0.02, -0.03 - lean * 0.1, -lean * 0.15];
    f.torso = [scan * 0.05, lean, scan * 0.12];
    f.head = [scan * 0.08, -lean * 0.5, scan * 0.2];
    f.handL = [-0.2, 0.33, 0.27];
    f.elbowL = [-1, -0.15, 0.1];
    f.handR = [0.37, -0.4, 0.1];
    f.elbowR = [1, 0, 0.1];
    f.gaze = [scan * 0.2, 0];
    return f;
  },

  /** Frozen, holding the thing he was looking for. */
  caught(t) {
    const f = stand();
    const jump = t < 0.4 ? sin((t / 0.4) * PI) : 0;
    const wow = hold(t, 0, 0.12, 2.4, 2.9);
    f.hips = [0, -0.01 + jump * 0.1, 0];
    f.torso = [0.05 * wow, -0.06 * wow, 0];
    f.handR = [0.37, -0.4, 0.1];
    f.elbowR = [1, 0, 0.1];
    f.footL[1] += jump * 0.1;
    f.footR[1] += jump * 0.1;
    f.face[1] = wow;
    return f;
  },

  /** Before coffee. One arm out, the other one keeps the phone. */
  zombie(t) {
    const f = stand();
    const step = sin(t * 5);
    f.hips = [step * 0.05, -0.05 - abs(step) * 0.02, 0];
    f.torso = [step * 0.1, 0.22, step * 0.12];
    f.head = [-0.28 + step * 0.06, 0.05, 0];
    f.handL = [-0.2, 0.02 + step * 0.03, 0.42];
    f.elbowL = [-1, -0.3, 0];
    f.handR = [0.37, -0.4, 0.1];
    f.elbowR = [1, 0, 0.1];
    f.footL = [-0.12, 0.07 + max(0, step) * 0.07, step * 0.1];
    f.footR = [0.12, 0.07 + max(0, -step) * 0.02, -step * 0.1];
    f.face[2] = 0.55;
    return f;
  },

  /** One sip, and he's a person again. */
  sip(t) {
    const f = stand();
    const up = hold(t, 0.1, 0.6, 1.5, 2);
    f.torso = [0, -0.08 * up, 0];
    f.head = [0, -0.22 * up, 0];
    f.handL = [-0.24 + 0.2 * up, -0.2 + 0.25 * up, 0.24 + 0.11 * up];
    f.elbowL = [-1, -0.5, 0];
    f.face = [ramp(t, 1.7, 2), 0, up * 0.8, 0];
    return f;
  },

  /** Short proud steps. */
  walk(t) {
    const f = stand();
    const step = sin(t * 11);
    f.hips = [0, -0.01 - abs(step) * 0.02, 0];
    f.torso = [step * 0.04, 0.03, 0];
    f.handL = [-0.33, -0.42, step * 0.14];
    f.footL = [-0.12, 0.07 + max(0, step) * 0.08, step * 0.1];
    f.footR = [0.12, 0.07 + max(0, -step) * 0.08, -step * 0.1];
    return f;
  },

  /** One earbud out, to check if somebody said something. Nobody did. */
  listen(t) {
    const f = stand();
    const up = hold(t, 0, 0.35, 2.9, 3.3);
    const away = hold(t, 0.5, 0.9, 2.2, 2.7);
    f.torso = [-0.05 * away, 0, 0];
    f.head = [-0.16 * away, 0, 0.1 * away];
    f.handL = [-0.335 - (0.03 + 0.14 * away) * up, -0.43 + (0.76 - 0.12 * away) * up, 0.02 + 0.1 * up];
    f.elbowL = [-1, -0.4, 0];
    f.gaze = [-0.35 * away, 0];
    return f;
  },

  /** Hand over his eyes: somebody opened the curtains. */
  squint(t) {
    const f = stand();
    const up = hold(t, 0, 0.25, 1.5, 2);
    f.torso = [0, -0.12 * up, 0];
    f.head = [0.12 * up, 0.08 * up, 0];
    f.handL = [-0.335 + 0.26 * up, -0.43 + 0.76 * up, 0.02 + 0.3 * up];
    f.elbowL = [-1, -0.2, 0.1];
    f.face[2] = up * 0.75;
    return f;
  },

  /** Holds something up for you to see. */
  show(t) {
    const f = stand();
    const up = ramp(t, 0, 0.35);
    f.torso = [0.04 * up, 0, 0];
    f.handL = [-0.335 - 0.11 * up, -0.43 + 0.45 * up, 0.02 + 0.12 * up];
    f.elbowL = [-1, -0.6, 0];
    return f;
  },

  /** Jumps, then checks that his hair is still there. */
  surprised(t) {
    const f = stand();
    const c = t % 3.6;
    const jump = c < 0.5 ? sin((c / 0.5) * PI) : 0;
    const fling = hold(c, 0, 0.12, 0.45, 0.75);
    const hair = hold(c, 0.45, 0.8, 2.9, 3.4);
    const wow = hold(c, 0, 0.1, 2.9, 3.3);
    const tremble = sin(t * 38) * hair * 0.004;
    f.hips = [tremble, -0.01 - hair * 0.03 + jump * 0.17, 0];
    f.torso = [0, -0.1 * fling - 0.04 * hair, 0];
    f.head = [tremble * 2, -0.06 * wow, 0];
    const rest = 1 - max(fling, hair);
    const total = max(fling + hair, 1);
    const mix = (from: number, flung: number, onHair: number) => from * rest + ((flung * fling + onHair * hair) / total) * (1 - rest);
    f.handL = [mix(-0.335, -0.56, -0.36), mix(-0.43, 0.2, 0.31), mix(0.02, 0.1, 0.06)];
    f.handR = [mix(0.335, 0.56, 0.36), mix(-0.43, 0.2, 0.31), mix(0.02, 0.1, 0.06)];
    f.elbowL = [-1, -0.2, 0.1];
    f.elbowR = [1, -0.2, 0.1];
    f.footL = [-0.12 - fling * 0.05, 0.07 + jump * 0.16, 0];
    f.footR = [0.12 + fling * 0.05, 0.07 + jump * 0.16, 0];
    f.face[1] = wow;
    return f;
  },
} satisfies Record<string, (t: number) => Frame>;

export type Move = keyof typeof moves;

const KEYS = Object.keys(stand()) as (keyof Frame)[];
const BLEND_TIME = 0.4;

/** Plays one movement at a time and melts each one into the next. */
export class Performer {
  move: Move;
  frame: Frame;
  readonly pose: Pose = structuredClone(STANDING);
  private from: Frame;
  private time = 0;

  constructor(move: Move = 'idle') {
    this.move = move;
    this.frame = moves[move](0);
    this.from = this.frame;
  }

  play(move: Move) {
    this.move = move;
    this.from = this.frame;
    this.time = 0;
  }

  /** Holds the movement still at one second. */
  rewind() {
    this.time = 0;
  }

  update(dt: number): Pose {
    this.time += dt;
    const next: Frame = moves[this.move](this.time);
    const blend = ease(min(this.time / BLEND_TIME, 1));
    if (blend < 1) {
      for (const key of KEYS) {
        const to = next[key];
        for (let i = 0; i < to.length; i++) to[i] = this.from[key][i] + (to[i] - this.from[key][i]) * blend;
      }
    }
    this.frame = next;
    solve(next, this.pose);
    return this.pose;
  }
}

// --- From a frame to joints ----------------------------------------------

const torso = new THREE.Quaternion();
const neck = new THREE.Quaternion();
const euler = new THREE.Euler();
const hips = new THREE.Vector3();
const chest = new THREE.Vector3();
const a = new THREE.Vector3();
const b = new THREE.Vector3();
const middle = new THREE.Vector3();
const reach = new THREE.Vector3();
const side = new THREE.Vector3();

function put(pose: Pose, joint: Joint, v: THREE.Vector3) {
  pose[joint].x = v.x;
  pose[joint].y = v.y;
  pose[joint].z = v.z;
}

/** Bends an arm or a leg so that it ends at `b`, with the elbow or knee towards `side`. */
function bend(first: number, second: number) {
  reach.subVectors(b, a);
  const distance = min(max(reach.length(), 0.05), first + second - 0.0005);
  reach.normalize();
  b.copy(a).addScaledVector(reach, distance);
  const along = (first * first - second * second + distance * distance) / (2 * distance);
  side.addScaledVector(reach, -side.dot(reach)).normalize();
  middle
    .copy(a)
    .addScaledVector(reach, along)
    .addScaledVector(side, Math.sqrt(max(first * first - along * along, 0)));
}

function solve(f: Frame, pose: Pose) {
  hips.set(f.hips[0], STANDING.hipR.y + f.hips[1], f.hips[2]);
  torso.setFromEuler(euler.set(f.torso[1], f.torso[2], -f.torso[0], 'ZXY'));
  chest.set(0, TORSO, 0).applyQuaternion(torso).add(hips);

  // The head turns around the neck, not around its own middle
  neck.setFromEuler(euler.set(f.head[1] * 0.7, 0, -f.head[0], 'ZXY'));
  put(pose, 'head', a.set(0, NECK, 0).applyQuaternion(neck).applyQuaternion(torso).add(chest));

  for (const [tag, sign] of [
    ['L', -1],
    ['R', 1],
  ] as const) {
    a.set(sign * STANDING.shoulderR.x, 0, 0).applyQuaternion(torso).add(chest);
    b.fromArray(f[`hand${tag}`]).applyQuaternion(torso).add(chest);
    side.fromArray(f[`elbow${tag}`]).applyQuaternion(torso);
    put(pose, `shoulder${tag}`, a);
    bend(UPPER_ARM, FOREARM);
    put(pose, `elbow${tag}`, middle);
    put(pose, `hand${tag}`, b);

    a.set(sign * STANDING.hipR.x, 0, 0).add(hips);
    b.fromArray(f[`foot${tag}`]);
    side.set(sign * 0.3, 0.1, 1);
    put(pose, `hip${tag}`, a);
    bend(THIGH, SHIN);
    put(pose, `knee${tag}`, middle);
    put(pose, `foot${tag}`, b);
  }
}
