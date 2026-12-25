import * as THREE from 'three';
import { STANDING, type Joint, type Pose } from './pose';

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
  /** How far the cup in his left hand tips towards his mouth. */
  cup: [tip: number];
  /** His left hand: from closed to open, and how far it bends sideways. */
  open: [open: number, bend: number];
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
  cup: [0],
  open: [0, 0],
});

/** His cup: how big it is, where his hand holds it (out from its middle, and up), and how far the handle points back at him. */
export const CUP_IN_HAND = { scale: 0.5, grip: [0.3, 0.22], yaw: -0.8 };
/** The rim of `coffee()`: how wide and how high. */
const RIM = [0.23, 0.42];
/** Where his lips meet, from the middle of his head. */
const LIPS = [-0.115, 0.285];

/** Brings the cup in his left hand from `rest` to his lips (`up`), and tips it while his head goes back (`tip`). */
function drink(f: Frame, up: number, tip: number, rest: Vec) {
  const nod = 0.08 * up - 0.3 * tip;
  const lean = 0.2 * up + 0.6 * tip;
  f.head[1] = nod;
  f.torso[1] -= 0.06 * tip;
  f.elbowL = [-1, -0.5, 0];
  f.cup[0] = lean;
  f.face[2] = 0.35 * up + 0.4 * tip;

  // Where his lips are now. The neck bends a little less than the head
  const lipY = NECK * cos(nod * 0.7) + LIPS[0] * cos(nod) - LIPS[1] * sin(nod);
  const lipZ = NECK * sin(nod * 0.7) + LIPS[0] * sin(nod) + LIPS[1] * cos(nod);
  // From the near edge of the rim to his hand, before the cup leans
  const { scale, grip, yaw } = CUP_IN_HAND;
  const y = (grip[1] - RIM[1]) * scale;
  const z = (RIM[0] + grip[0] * sin(yaw)) * scale;
  const goal = [-grip[0] * cos(yaw) * scale, lipY + y * cos(lean) + z * sin(lean), lipZ - y * sin(lean) + z * cos(lean)];
  f.handL = rest.map((from, i) => from + (goal[i] - from) * up) as Vec;
  // Around his beard, not through it
  f.handL[2] += 0.06 * sin(up * PI);
}

/** Shows you something below him, then checks whether you're looking. */
const point = (side: -1 | 1) => (t: number) => {
  const f = stand();
  const c = t % 8;
  const up = hold(c, 0, 0.35, 3.8, 4.3);
  const tap = max(0, sin((c - 0.5) * 7)) * hold(c, 0.5, 0.6, 2.2, 2.4);
  const look = hold(c, 0.1, 0.4, 2.3, 2.7);
  f.hips = [side * 0.02 * up, -0.012 - tap * 0.01, 0];
  f.torso = [side * 0.07 * up, 0.08 * up, 0];
  f.head = [side * 0.1 * look, 0.14 * look, 0];
  f[side < 0 ? 'handL' : 'handR'] = [side * (0.335 + 0.29 * up + tap * 0.03), -0.43 + 0.2 * up - tap * 0.07, 0.02 + 0.2 * up];
  f[side < 0 ? 'elbowL' : 'elbowR'] = [side, -0.3, -0.4];
  f.gaze = [side * 0.3 * look, 0.3 * look];
  f.face[0] = up;
  return f;
};

/** When he bites, in seconds. After the last one there is nothing left. */
export const BITES = [0.9, 3.5, 5, 6.3];
/** How long the cheese holds on after each bite. */
export const SNAP = [1.25, 0.6, 0.4];
export const EATEN = BITES[BITES.length - 1];
/** A moment to enjoy it, and he's done. */
export const MEAL = EATEN + 1.6;

/** While he says hello he doesn't eat: from when, and until when. */
const HELLO = [2.65, 4.75];
/** How far he is with his slice. */
export const mealTime = (move: 'treat' | 'hello', t: number) => (move === 'hello' ? min(t, HELLO[0]) + max(t - HELLO[1], 0) : t);
/** Where he holds the rope of a swing. */
const ON_ROPE: Vec = [0.5, -0.06, 0.02];

/** Pizza, with everything it needs: the bite, the cheese that comes along, and the look afterwards. */
const eat = (t: number) => {
  const f = stand();
  // How much is left between his hand and his mouth
  const left = 0.44 - 0.11 * BITES.reduce((sum, bite) => sum + ramp(t, bite, bite + 0.1), 0);
  const near = max(...BITES.map((bite) => hold(t, bite - 0.45, bite - 0.05, bite + 0.08, bite + 0.5)));
  const pull = BITES.slice(0, 3).reduce((sum, bite, i) => sum + hold(t, bite + 0.1, bite + SNAP[i], bite + SNAP[i] + 0.1, bite + SNAP[i] + 0.5), 0);
  const chewing = BITES.reduce((sum, bite) => sum + hold(t, bite + 0.3, bite + 0.5, bite + 1.1, bite + 1.4), 0);
  const chew = sin(t * 13) * min(chewing, 1);
  const happy = ramp(t, EATEN + 0.2, EATEN + 0.5);
  const done = ramp(t, EATEN + 0.25, EATEN + 0.8);
  f.hips = [0, -0.01 - near * 0.015, 0];
  f.torso = [-0.03 * pull, 0.05 * near - 0.1 * pull, 0];
  f.head = [0.05 * pull + chew * 0.02, 0.1 * near - 0.22 * pull + chew * 0.03, 0.1 * near];
  const x = -0.03 - left * 0.8;
  const y = 0.14 - left * 0.3;
  f.handL = [
    (x - 0.1 * (1 - near) - 0.2 * pull) * (1 - done) - 0.335 * done,
    (y - 0.12 * (1 - near) - 0.2 * pull) * (1 - done) - 0.43 * done,
    (0.36 + 0.06 * pull) * (1 - done) + 0.02 * done,
  ];
  f.elbowL = [-1, -0.7, 0];
  // The other hand catches what falls
  const under = 1 - done;
  f.handR = [0.335 - 0.3 * under, -0.43 + 0.24 * under, 0.02 + 0.28 * under];
  f.elbowR = [1, -0.5, 0];
  const open = max(...BITES.map((bite) => hold(t, bite - 0.35, bite - 0.12, bite - 0.02, bite + 0.06)));
  f.face = [happy, max(open, 0.25 * pull), max(0.5 * min(chewing, 1), happy * 0.5), 0];
  f.gaze = [-0.2 * near, 0.2 * pull];
  return f;
};

const treat = (t: number) => {
  const f = eat(t);
  f.handR = [...ON_ROPE];
  f.elbowR = [1, -0.9, -0.1];
  return f;
};

/** Down a rope with one hand, because the other one has to look relaxed. */
const climb = (t: number) => {
  const f = stand();
  const sway = sin(t * 6);
  f.torso = [-0.1 + sway * 0.04, 0, 0.1];
  f.head = [0.08, 0.06, 0];
  f.handL = [-0.4, 0.34, 0.1];
  f.elbowL = [-1, 0.1, 0.2];
  f.handR = [0.42, -0.24 + sway * 0.04, 0.12];
  f.elbowR = [1, -0.4, -0.3];
  f.footL = [-0.2, 0.2, 0.16];
  f.footR = [0.08, 0.09 + sway * 0.03, 0.04];
  f.face[0] = 1;
  return f;
};


const moves = {
  pointLeft: point(-1),
  pointRight: point(1),

  climb,

  /** On the sill: a look around the room, then he bends his knees. */
  perch(t) {
    const f = climb(0);
    const ready = ramp(t, 0.45, 0.85);
    f.hips = [0, -0.03 - ready * 0.13, 0];
    f.torso = [-0.06, 0.1 + ready * 0.16, 0];
    f.head = [0, -0.06, -0.35 * hold(t, 0.1, 0.3, 0.5, 0.75)];
    f.footL = [-0.14, 0.07, 0.04];
    f.footR = [0.14, 0.07, 0];
    return f;
  },

  /** Holds on with one hand and tucks his legs in. */
  leap(t) {
    const f = climb(0);
    const open = ramp(t, 0.45, 0.85);
    f.torso = [-0.28 + open * 0.2, -0.1, 0.15];
    f.head = [0.12, 0, -0.1];
    f.handR = [0.44, 0.12, 0.1];
    f.elbowR = [1, 0, -0.2];
    f.footL = [-0.22, 0.34 - open * 0.24, 0.24];
    f.footR = [0.06, 0.24 - open * 0.15, 0.2 - open * 0.1];
    f.face = [1 - open * 0.6, open, 0, 0];
    return f;
  },

  /** Knees, arms, and then as if it was nothing. */
  land(t) {
    const f = stand();
    const deep = hold(t, -0.1, 0.02, 0.12, 0.5);
    f.hips = [0, -0.24 * deep, -0.05 * deep];
    f.torso = [0, 0.38 * deep, 0];
    f.head = [0, -0.2 * deep, 0];
    f.handL = [-0.335 - 0.12 * deep, -0.43 + 0.3 * deep, 0.02];
    f.handR = [0.335 + 0.12 * deep, -0.43 + 0.3 * deep, 0.02];
    f.footL[0] -= 0.05 * deep;
    f.footR[0] += 0.05 * deep;
    f.face[0] = 1;
    return f;
  },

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

  eat,

  /** Pizza in one hand, the rope of his swing in the other. */
  treat,

  /** The same on his way down. Once he's there he stops eating, lets go of the rope and waves, one time. */
  hello(t) {
    const f = treat(mealTime('hello', t));
    const up = hold(t, 1.75, 2.3, 4.15, 4.8);
    const waving = hold(t, 2.1, 2.4, 3.8, 4.25);
    const beat = (t - 2.2) * 11.5;
    // His elbow stays where it is, and his arm swings around it like a wiper
    const elbow = [0.42, 0.005 + 0.012 * sin(beat) * waving, 0.12];
    const angle = 0.16 + 0.4 * sin(beat) * waving;
    const goal = [elbow[0] + FOREARM * 0.98 * sin(angle), elbow[1] + FOREARM * 0.98 * cos(angle), elbow[2] + FOREARM * 0.2];
    f.handR = ON_ROPE.map((from, i) => from + (goal[i] - from) * up) as Vec;
    // The elbow points away from the line between shoulder and hand
    const out = [elbow[0] - (0.215 + goal[0]) / 2, elbow[1] - goal[1] / 2, elbow[2] - goal[2] / 2];
    const size = Math.hypot(...out);
    f.elbowR = [1, -0.9, -0.1].map((from, i) => from + (out[i] / size - from) * up) as Vec;
    // The hand comes a little later than the arm
    f.open = [ramp(up, 0.25, 0.85), 0.34 * sin(beat - 1) * waving];
    f.torso[0] += 0.03 * up + 0.008 * sin(beat) * waving;
    f.head[0] += 0.1 * up;
    f.head[1] += 0.06 * hold(t, 2.2, 2.45, 2.55, 2.85);
    f.face[0] = max(f.face[0], up * (1 - f.face[1]));
    return f;
  },

  /** Leans in and takes a slice. */
  grab(t) {
    const f = stand();
    const down = hold(t, 0, 0.35, 0.5, 0.9);
    f.torso = [0.1 * down, 0.2 * down, -0.2 * down];
    f.head = [0, 0.15 * down, 0.2 * down];
    f.handL = [-0.335 + 0.4 * down, -0.43 + 0.3 * down, 0.02 + 0.38 * down];
    f.elbowL = [-1, -0.4, 0];
    f.face[0] = 1;
    return f;
  },

  /** Before coffee. Arms out, eyes half shut. */
  zombie(t) {
    const f = stand();
    const step = sin(t * 5);
    f.hips = [step * 0.05, -0.05 - abs(step) * 0.02, 0];
    f.torso = [step * 0.1, 0.22, step * 0.12];
    f.head = [-0.28 + step * 0.06, 0.05, 0];
    f.handL = [-0.2, 0.02 + step * 0.03, 0.42];
    f.elbowL = [-1, -0.3, 0];
    f.handR = [0.2, 0.02 - step * 0.03, 0.42];
    f.elbowR = [1, -0.3, 0];
    f.footL = [-0.12, 0.07 + max(0, step) * 0.07, step * 0.1];
    f.footR = [0.12, 0.07 + max(0, -step) * 0.02, -step * 0.1];
    f.face[2] = 0.55;
    return f;
  },

  /** One sip, and he's a person again. */
  sip(t) {
    const f = stand();
    drink(f, hold(t, 0, 0.55, 1.5, 2), hold(t, 0.5, 0.85, 1.25, 1.55), [-0.24, -0.2, 0.24]);
    f.face[0] = ramp(t, 1.7, 2);
    return f;
  },

  /** A cup of coffee that he's in no hurry to finish. */
  coffee(t) {
    const f = stand();
    const c = t % 7;
    const happy = hold(c, 4.4, 4.8, 6, 6.6);
    f.torso[1] = 0.03 + sin(t * 1.8) * 0.01;
    drink(f, hold(c, 1.2, 2.1, 3.6, 4.4), hold(c, 2, 2.7, 3.2, 3.7), [-0.2, -0.15, 0.25]);
    f.face[0] = happy;
    f.face[2] = max(f.face[2], happy * 0.3);
    return f;
  },

  /** Short proud steps. */
  walk(t) {
    const f = stand();
    const step = sin(t * 11);
    f.hips = [0, -0.01 - abs(step) * 0.02, 0];
    f.torso = [step * 0.04, 0.03, 0];
    f.handL = [-0.33, -0.42, step * 0.14];
    f.handR = [0.33, -0.42, -step * 0.14];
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
  /** Where his feet are when he sits: how high above the seat, and how far in front of him. Null while he stands. */
  seat: [y: number, z: number] | null = null;
  /** How long he has been doing this. */
  time = 0;
  private from: Frame;
  private seated = 0;
  private feet: [y: number, z: number] = [0, 0];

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

  /** The same movement, sitting down. */
  private sit(f: Frame, dt: number) {
    if (this.seat) this.feet = this.seat;
    this.seated = min(max(this.seated + (this.seat ? dt : -dt) * 4, 0), 1);
    const s = ease(this.seated);
    if (!s) return;
    const to = (from: number, goal: number) => from + (goal - from) * s;
    f.hips = [f.hips[0] * (1 - s * 0.5), to(f.hips[1], -0.4 + f.hips[1] * 0.2), to(f.hips[2], 0)];
    const swing = sin(this.time * 1.7) * 0.03;
    f.footL = [f.footL[0], to(f.footL[1], this.feet[0] + swing), to(f.footL[2], this.feet[1] + swing)];
    f.footR = [f.footR[0], to(f.footR[1], this.feet[0] - swing), to(f.footR[2], this.feet[1] - swing)];
    // His hands rest next to him, not in the seat
    for (const hand of [f.handL, f.handR]) hand[1] = to(hand[1], max(hand[1], -0.27));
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
    this.sit(next, dt);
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
