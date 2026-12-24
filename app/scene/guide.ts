import * as THREE from 'three';
import { torch } from '../lib/hunt';
import { Body, type Outfit } from './body';
import { Doll } from './doll';
import { Head } from './head';
import { Performer } from './moves';
import { callScreen } from './paint';

/** The small version of him that searches on the other pages. Transparent, and drawn only while it is needed. */
export class Guide {
  /** Where the light points, in window coordinates. */
  readonly aim = { x: 0, y: 0 };
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(20, 1, 0.1, 20);
  private readonly doll = new Doll();
  private readonly performer = new Performer('search');
  private readonly look = { yaw: 0, pitch: 0 };
  private readonly flash = new THREE.Vector3();
  private readonly container: HTMLElement;
  private readonly still: boolean;
  private head: Head | null = null;
  private outfit: Outfit;
  private call: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | null = null;
  private ringTime = -1;
  private frame = 0;
  private last = 0;
  private disposed = false;
  private readonly onVisibility = () => (document.hidden ? this.stop() : this.start());

  constructor(container: HTMLElement, still: boolean, outfit: Outfit) {
    this.container = container;
    this.outfit = outfit;
    this.still = still;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    container.append(this.renderer.domElement);

    const sun = new THREE.DirectionalLight('#fff4e0', 2.4);
    sun.position.set(-3, 5, 5);
    this.scene.add(new THREE.HemisphereLight('#e8fbff', '#8d8068', 1.7), sun, this.doll.group);
    this.camera.position.set(0.2, 1.1, 5.9);
    this.camera.lookAt(0.2, 0.82, 0);
    this.doll.group.visible = false;

    Promise.all([Head.load(true), Body.load(outfit)]).then(
      ([head, body]) => {
        if (this.disposed) return body.dispose();
        this.head = head;
        this.doll.wear(head, body);
        this.doll.group.visible = true;
        document.addEventListener('visibilitychange', this.onVisibility);
        this.start();
        // He may have moved to another page while this was loading
        if (this.outfit !== outfit) void this.dress(this.outfit);
      },
      // Without him the light and the text still work
      () => {},
    );
  }

  async dress(outfit: Outfit) {
    this.outfit = outfit;
    if (!this.head) return;
    const body = await Body.load(outfit).catch(() => null);
    if (!body) return;
    if (this.disposed || this.outfit !== outfit) return body.dispose();
    this.doll.wear(this.head, body);
    if (this.call) this.doll.phone?.add(this.call);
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
    this.disposed = true;
    this.stop();
    torch.origin = null;
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat() as THREE.Material[]) {
        if ('map' in material) (material.map as THREE.Texture | null)?.dispose();
        material.dispose();
      }
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private start() {
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private readonly tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    // With reduced motion he takes the pose and holds it
    const pose = this.performer.update(this.still ? 1 : dt);
    if (this.still) this.performer.rewind();
    const rect = this.container.getBoundingClientRect();
    const ringing = this.ringTime >= 0;
    if (ringing) this.ringTime += dt;

    // Down at the phone first, then up at you
    const down = ringing && this.ringTime < 2.6;
    const yaw = ringing ? (down ? 0.75 : 0) : clamp((this.aim.x - rect.left - rect.width / 2) / 500, 0.9);
    const pitch = ringing ? (down ? 0.35 : -0.05) : clamp((this.aim.y - rect.top) / 700, 0.4);
    const blend = this.still ? 1 : 1 - Math.exp(-dt * 7);
    this.look.yaw += (yaw - this.look.yaw) * blend;
    this.look.pitch += (pitch - this.look.pitch) * blend;

    this.doll.update(pose, null, this.look, this.performer.frame);
    if (this.doll.phone) {
      this.doll.phone.rotation.y = ringing ? Math.PI : 0;
      if (this.call) this.call.visible = ringing;
      if (ringing && !this.still) this.doll.phone.rotation.z += Math.sin(now * 0.09) * 0.025 * Number(this.ringTime % 1.6 < 0.9);
    }
    if (this.head) {
      this.head.smile = 0;
      this.head.wow = this.performer.frame.face[1];
      this.head.gaze.yaw = this.look.yaw * 0.45;
      this.head.gaze.pitch = this.look.pitch * 0.4;
      this.head.update(this.still ? 0 : dt, 0);
    }
    this.renderer.render(this.scene, this.camera);

    if (this.doll.flash(this.flash)) {
      this.flash.project(this.camera);
      torch.origin = { x: rect.left + ((this.flash.x + 1) / 2) * rect.width, y: rect.top + ((1 - this.flash.y) / 2) * rect.height };
    }
  };
}

const clamp = (value: number, limit: number) => Math.min(Math.max(value, -limit), limit);

