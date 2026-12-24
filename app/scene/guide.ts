import * as THREE from 'three';
import { torch } from '../lib/hunt';
import type { Outfit } from './body';
import { callScreen } from './paint';
import { SmallScene, clamp } from './small';

/** The small version of him that searches on the other pages. */
export class Guide extends SmallScene {
  /** Where the light points, in window coordinates. */
  readonly aim = { x: 0, y: 0 };
  private readonly flash = new THREE.Vector3();
  private call: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | null = null;
  private ringTime = -1;

  constructor(container: HTMLElement, still: boolean, outfit: Outfit) {
    super(container, still, outfit, 'search');
    this.camera.position.set(0.2, 1.1, 5.9);
    this.camera.lookAt(0.2, 0.82, 0);
  }

  /** Somebody rings the phone. It lights up under his arm. */
  ring() {
    this.ringTime = 0;
    this.performer.play('caught');
    this.call = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 1.44), new THREE.MeshBasicMaterial({ map: callScreen() }));
    this.call.position.z = -0.046;
    this.call.rotation.y = Math.PI;
    this.doll.phone?.add(this.call);
  }

  /** After the secret, he starts all over again. */
  searchAgain() {
    this.ringTime = -1;
    this.performer.play('search');
  }

  dispose() {
    super.dispose();
    torch.origin = null;
  }

  protected onDress() {
    if (this.call) this.doll.phone?.add(this.call);
  }

  protected update(dt: number, now: number) {
    const pose = this.performer.update(this.still ? 1 : dt);
    if (this.still) this.performer.rewind();
    const rect = this.container.getBoundingClientRect();
    const ringing = this.ringTime >= 0;
    if (ringing) this.ringTime += dt;

    // Down at the phone first, then up at you
    const down = ringing && this.ringTime < 2.6;
    if (ringing) this.turn(down ? 0.75 : 0, down ? 0.35 : -0.05, dt);
    else this.turn(clamp((this.aim.x - rect.left - rect.width / 2) / 500, 0.9), clamp((this.aim.y - rect.top) / 700, 0.4), dt);

    this.doll.update(pose, null, this.look, this.performer.frame);
    if (this.doll.phone) {
      this.doll.phone.rotation.y = ringing ? Math.PI : 0;
      if (this.call) this.call.visible = ringing;
      if (ringing && !this.still) this.doll.phone.rotation.z += Math.sin(now * 0.09) * 0.025 * Number(this.ringTime % 1.6 < 0.9);
    }
    if (this.head) {
      this.head.wow = this.performer.frame.face[1];
      this.head.gaze.yaw = this.look.yaw * 0.45;
      this.head.gaze.pitch = this.look.pitch * 0.4;
      this.head.update(this.still ? 0 : dt, 0);
    }

    if (this.doll.flash(this.flash)) {
      this.flash.project(this.camera);
      torch.origin = { x: rect.left + ((this.flash.x + 1) / 2) * rect.width, y: rect.top + ((1 - this.flash.y) / 2) * rect.height };
    }
  }
}
