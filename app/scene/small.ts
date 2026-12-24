import * as THREE from 'three';
import { Body, type Outfit } from './body';
import { Doll } from './doll';
import { Head } from './head';
import { Performer, type Move } from './moves';

/** A small, transparent picture of him on top of a page. Draws only while somebody can see it. */
export abstract class SmallScene {
  protected readonly renderer: THREE.WebGLRenderer;
  protected readonly scene = new THREE.Scene();
  protected readonly camera = new THREE.PerspectiveCamera(20, 1, 0.1, 30);
  protected readonly doll = new Doll();
  protected readonly performer: Performer;
  protected readonly look = { yaw: 0, pitch: 0 };
  protected readonly container: HTMLElement;
  /** Reduced motion: he takes a pose and holds it. */
  protected readonly still: boolean;
  protected head: Head | null = null;
  protected disposed = false;
  private outfit: Outfit;
  private frame = 0;
  private last = 0;
  private onScreen = true;
  private readonly observers: { disconnect(): void }[] = [];
  private readonly toggle = () => (this.onScreen && !document.hidden ? this.start() : this.stop());

  constructor(container: HTMLElement, still: boolean, outfit: Outfit, move: Move) {
    this.container = container;
    this.still = still;
    this.outfit = outfit;
    this.performer = new Performer(move);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    this.renderer.domElement.style.display = 'block';
    container.append(this.renderer.domElement);

    const sun = new THREE.DirectionalLight('#fff4e0', 2.4);
    sun.position.set(-3, 5, 5);
    this.scene.add(new THREE.HemisphereLight('#e8fbff', '#8d8068', 1.7), sun, this.doll.group);
    this.doll.group.visible = false;

    Promise.all([Head.load(true), Body.load(outfit)]).then(
      ([head, body]) => {
        if (this.disposed) return body.dispose();
        this.head = head;
        this.doll.wear(head, body);
        this.doll.group.visible = true;
        this.watch();
        this.onArrive();
        // He may have moved to another page while this was loading
        if (this.outfit !== outfit) void this.dress(this.outfit);
      },
      // Without him the page and the text still work
      () => {},
    );
  }

  async dress(outfit: Outfit) {
    if (this.outfit === outfit && this.head) return;
    this.outfit = outfit;
    if (!this.head) return;
    const body = await Body.load(outfit).catch(() => null);
    if (!body) return;
    if (this.disposed || this.outfit !== outfit) return body.dispose();
    this.doll.wear(this.head, body);
    this.onDress();
  }

  dispose() {
    this.disposed = true;
    this.stop();
    document.removeEventListener('visibilitychange', this.toggle);
    for (const observer of this.observers) observer.disconnect();
    this.scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat() as THREE.Material[]) {
        if ('map' in material) (material.map as THREE.Texture | null)?.dispose();
        material.dispose();
      }
    });
    this.renderer.dispose();
    // Browsers keep only a few of these alive, and every page has its own
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }

  protected onArrive() {}
  protected onDress() {}
  /** Moves everything for one frame. */
  protected abstract update(dt: number, now: number): void;

  /** Turns his head and eyes a little further towards something. */
  protected turn(yaw: number, pitch: number, dt: number) {
    const blend = this.still ? 1 : 1 - Math.exp(-dt * 7);
    this.look.yaw += (yaw - this.look.yaw) * blend;
    this.look.pitch += (pitch - this.look.pitch) * blend;
  }

  protected start() {
    if (this.frame || !this.head || this.disposed) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  protected stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private watch() {
    document.addEventListener('visibilitychange', this.toggle);
    const screen = new IntersectionObserver(([entry]) => {
      this.onScreen = entry.isIntersecting;
      this.toggle();
    });
    screen.observe(this.container);
    const resize = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = this.container;
      if (!clientWidth || !clientHeight) return;
      this.renderer.setSize(clientWidth, clientHeight);
      this.camera.aspect = clientWidth / clientHeight;
      this.camera.updateProjectionMatrix();
    });
    resize.observe(this.container);
    this.observers.push(screen, resize);
  }

  private readonly tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    this.update(dt, now);
    this.renderer.render(this.scene, this.camera);
  };
}

export const clamp = (value: number, limit: number) => Math.min(Math.max(value, -limit), limit);
