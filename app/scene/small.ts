import * as THREE from 'three';
import { Body, type Outfit } from './body';
import { Doll } from './doll';
import { Head } from './head';
import { Performer, type Move } from './moves';
import { warmUp } from './warm';

/** A small, transparent picture of him on top of a page. Draws only while somebody can see it. */
export abstract class SmallScene {
  protected readonly renderer: THREE.WebGLRenderer;
  protected readonly scene = new THREE.Scene();
  protected readonly camera = new THREE.PerspectiveCamera(20, 1, 0.1, 30);
  protected readonly doll = new Doll();
  protected readonly performer: Performer;
  /** Straight at you. */
  protected readonly look = { yaw: 0, pitch: 0 };
  protected readonly container: HTMLElement;
  /** Reduced motion: he takes a pose and holds it. */
  protected readonly still: boolean;
  protected head: Head | null = null;
  protected body: Body | null = null;
  protected disposed = false;
  protected readonly sun = new THREE.DirectionalLight('#fff4e0', 2.4);
  private readonly sky = new THREE.HemisphereLight('#e8fbff', '#8d8068', 1.7);
  /** Shows only the shadows that fall on it. */
  protected readonly desk = new THREE.Mesh(new THREE.PlaneGeometry(9, 4), new THREE.ShadowMaterial({ opacity: 0.32 }));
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
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
    container.append(this.renderer.domElement);

    const { sun } = this;
    sun.position.set(-3, 5, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(512, 512);
    sun.shadow.bias = -0.002;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.8, bottom: -1.6, near: 1, far: 14 });
    this.renderer.shadowMap.enabled = true;
    // The desk is part of the page, so only the shadow on it is drawn
    const { desk } = this;
    desk.rotation.x = -Math.PI / 2;
    desk.receiveShadow = true;
    this.scene.add(this.sky, sun, desk, this.doll.group);
    const theme = new MutationObserver(() => this.applyTheme());
    theme.observe(document.documentElement, { attributeFilter: ['class'] });
    this.observers.push(theme);
    this.doll.group.visible = false;

    Promise.all([Head.load(true), Body.load(outfit)]).then(
      async ([head, body]) => {
        if (this.disposed) return body.dispose();
        this.head = head;
        this.body = body;
        this.doll.wear(head, body);
        this.doll.group.visible = true;
        this.applyTheme();
        await warmUp(this.renderer, this.scene, this.camera, () => this.disposed);
        if (this.disposed) return;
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
    this.body = body;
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

  private applyTheme() {
    const dark = document.documentElement.classList.contains('dark');
    this.sun.color.set(dark ? '#ffdcae' : '#fff4e0');
    this.sun.intensity = dark ? 2 : 2.4;
    this.sky.intensity = dark ? 1.1 : 1.7;
    this.doll.wearSunglasses(!dark);
    this.onTheme?.(dark);
  }

  /** It got dark, or light. Also called once at the start. */
  protected onTheme?(dark: boolean): void;
  protected onResize?(width: number, height: number): void;
  protected onArrive() {}
  protected onDress() {}
  /** Moves everything for one frame. */
  protected abstract update(dt: number, now: number): void;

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
      this.onResize?.(clientWidth, clientHeight);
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
