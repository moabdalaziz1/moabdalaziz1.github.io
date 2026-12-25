/** Order matters: the renderer and the poses index into the same list. */
export const JOINTS = [
  'head',
  'shoulderL',
  'shoulderR',
  'hipL',
  'hipR',
  'elbowL',
  'elbowR',
  'handL',
  'handR',
  'kneeL',
  'kneeR',
  'footL',
  'footR',
] as const;
export type Joint = (typeof JOINTS)[number];

export interface Point {
  x: number;
  y: number;
  /** Towards the camera. */
  z?: number;
}
export type Pose = Record<Joint, Point>;

/** Standing pose. The origin is on the ground between his feet. */
export const STANDING: Pose = {
  head: { x: 0, y: 1.2 },
  shoulderL: { x: -0.215, y: 0.82 },
  shoulderR: { x: 0.215, y: 0.82 },
  hipL: { x: -0.09, y: 0.53 },
  hipR: { x: 0.09, y: 0.53 },
  elbowL: { x: -0.315, y: 0.61 },
  elbowR: { x: 0.315, y: 0.61 },
  handL: { x: -0.335, y: 0.39 },
  handR: { x: 0.335, y: 0.39 },
  kneeL: { x: -0.105, y: 0.3 },
  kneeR: { x: 0.105, y: 0.3 },
  footL: { x: -0.12, y: 0.07 },
  footR: { x: 0.12, y: 0.07 },
};
