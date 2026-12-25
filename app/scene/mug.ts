import * as THREE from 'three';
import { CUP_IN_HAND, type Frame } from './moves';
import type { Pose } from './pose';
import { coffee } from './props';

/** The cup he drinks from. He holds it by the handle, so it goes where his left hand goes. */
export class Mug {
  readonly group = coffee();
  private readonly turn = new THREE.Quaternion();
  private readonly euler = new THREE.Euler();
  private readonly grip = new THREE.Vector3();

  constructor() {
    this.group.scale.setScalar(CUP_IN_HAND.scale);
  }

  follow(pose: Pose, { torso, cup }: Frame) {
    const { group, turn, euler, grip } = this;
    // It leans with him, tips towards his mouth, and its handle points back at his hand
    group.quaternion.setFromEuler(euler.set(torso[1], torso[2], -torso[0], 'ZXY'));
    group.quaternion.multiply(turn.setFromEuler(euler.set(-cup[0], CUP_IN_HAND.yaw, 0, 'XYZ')));
    grip.set(-CUP_IN_HAND.grip[0], CUP_IN_HAND.grip[1], 0).multiplyScalar(CUP_IN_HAND.scale).applyQuaternion(group.quaternion);
    group.position.set(pose.handL.x, pose.handL.y, pose.handL.z ?? 0).sub(grip);
  }
}
