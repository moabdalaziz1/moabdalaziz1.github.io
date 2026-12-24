import * as THREE from 'three';
import { lines, type Line } from '../data/lines';
import { Actor, type Target } from './actor';
import { Body, type Outfit } from './body';
import { Doll } from './doll';
import { Head } from './head';
import { Room } from './room';

export interface StageOptions {
  container: HTMLElement;
  /** Speech bubble element; the stage only moves it. */
  bubble: HTMLElement;
  reducedMotion: boolean;
  onSay: (line: Line | null) => void;
  onHit: (target: Target, throws: number) => void;
}

const FOV = 30;

/** Draws the room, listens to the pointer and runs only while it is visible. */
export class Stage {
  readonly actor: Actor;
  private readonly options: StageOptions;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  private readonly doll = new Doll();
  private readonly room: Room;
  private readonly sun = new THREE.DirectionalLight('#fff4e0', 2.6);
  private readonly sky = new THREE.HemisphereLight('#e8fbff', '#8d8068', 1.5);
  private readonly lamp = new THREE.PointLight('#ffc48a', 0, 11, 1.2);

  // The live feed. Two targets take turns, so the laptop can show itself showing itself.
  private readonly feedCamera = new THREE.PerspectiveCamera(42, 1.55, 0.1, 40);
  private readonly feeds: THREE.WebGLRenderTarget[];
  private feedIndex = 0;

  private readonly raycaster = new THREE.Raycaster();
  private readonly plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private readonly pointer = { x: 0, y: 0 };
  private readonly look = { yaw: 0, pitch: 0 };
  private readonly vector = new THREE.Vector3();
  private readonly target = new THREE.Vector3(2, 0.8, 0);
  private head: Head | null = null;
  private outfit: Outfit = 'hoodie';
  private wince = 0;
  private disposed = false;
  private shake = 0;
  private frame = 0;
  private last = 0;
  private visible = true;
  private size = { width: 1, height: 1 };
  private sayTimer = 0;
  private nextTarget = 0;
  private readonly abort = new AbortController();
  private readonly observers: { disconnect(): void }[] = [];

  constructor(options: StageOptions) {
    this.options = options;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    const canvas = this.renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.display = 'block';
    options.container.prepend(canvas);

    this.actor = new Actor({
      onHit: (target) => this.onHit(target),
      onImpact: (speed) => {
        this.wince = 0.35;
        if (!options.reducedMotion) this.shake = Math.min(0.16, this.shake + speed * 0.005);
      },
      onRecovered: (where) => {
        if (where === 'chair') this.say(null);
        else this.say(lines.recovered, 2.4);
      },
    });
    this.room = new Room(this.actor.world);

    this.sun.position.set(-6, 11, 9);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.03;
    Object.assign(this.sun.shadow.camera, { left: -11, right: 11, top: 10, bottom: -9, near: 1, far: 36 });
    this.sun.target.position.set(2, 0, 0);
    this.lamp.position.set(-4.2, 3.6, 2.6);
    this.scene.add(this.room.group, this.doll.group, this.sun, this.sun.target, this.sky, this.lamp);

    this.feeds = [0, 1].map(() => {
      const feed = new THREE.WebGLRenderTarget(512, 330);
      feed.texture.colorSpace = THREE.SRGBColorSpace;
      return feed;
    });

    // Until he arrives, or if he never does, the grey doll does the job
    Promise.all([Head.load(), Body.load(this.outfit)]).then(
      ([head, body]) => {
        if (this.disposed) return;
        this.head = head;
        this.doll.wear(head, body);
      },
      () => undefined,
    );

    this.listen(canvas);
    this.applyTheme();
    this.resize();
    this.start();
  }

  dispose() {
    this.disposed = true;
    this.stop();
    this.abort.abort();
    for (const observer of this.observers) observer.disconnect();
    this.scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat() as THREE.Material[]) {
        if (material instanceof THREE.MeshBasicMaterial) material.map?.dispose();
        material.dispose();
      }
    });
    for (const feed of this.feeds) feed.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  /** Keyboard, screen reader and reduced-motion way to throw him. */
  /** Changes his clothes. If a file can't load, he keeps what he has on. */
  async dress(outfit: Outfit) {
    this.outfit = outfit;
    const body = await Body.load(outfit).catch(() => null);
    if (!body) return;
    // He left, the head never came, or he already picked something else
    if (this.disposed || !this.head || this.outfit !== outfit) body.dispose();
    else this.doll.wear(this.head, body);
  }

  throwNext() {
    const order: Target[] = ['keyboard', 'cup', 'chair'];
    const target = order[this.nextTarget++ % order.length];
    this.say(null);
    if (this.options.reducedMotion) this.actor.placeAt(target);
    else this.actor.throwAt(target);
  }

  // --- Reactions -----------------------------------------------------------

  private onHit(target: Target) {
    if (target === 'keyboard') {
      if (!this.options.reducedMotion) this.room.popKeys(this.actor.pose.head.x, 9);
      this.say(lines.onAir, 4);
    }
    this.options.onHit(target, this.actor.throws);
  }

  private say(line: Line | null, seconds = 0) {
    this.sayTimer = line ? seconds : 0;
    this.options.onSay(line);
  }

  // --- Input ---------------------------------------------------------------

  private listen(canvas: HTMLCanvasElement) {
    const { signal } = this.abort;
    const { container, reducedMotion } = this.options;

    const toWorld = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((clientY - rect.top) / rect.height) * 2,
      );
      this.raycaster.setFromCamera(ndc, this.camera);
      const hit = this.raycaster.ray.intersectPlane(this.plane, this.vector);
      return hit ? { x: hit.x, y: hit.y } : null;
    };
    const isOnHim = (point: { x: number; y: number }, reach: number) =>
      Object.values(this.actor.pose).some((p) => Math.hypot(p.x - point.x, p.y - point.y) < reach);

    this.actor.still = reducedMotion;
    if (!reducedMotion) {
      // Only a touch that starts on him is ours. Everywhere else the page scrolls.
      canvas.addEventListener(
        'touchstart',
        (event) => {
          const touch = event.changedTouches[0];
          const point = toWorld(touch.clientX, touch.clientY);
          if (point && isOnHim(point, 0.6)) event.preventDefault();
        },
        { passive: false, signal },
      );
      canvas.addEventListener(
        'pointerdown',
        (event) => {
          if (event.button !== 0) return;
          const point = toWorld(event.clientX, event.clientY);
          if (!point || !isOnHim(point, event.pointerType === 'touch' ? 0.6 : 0.4)) return;
          canvas.setPointerCapture(event.pointerId);
          canvas.style.cursor = 'grabbing';
          this.say(null);
          this.actor.grab(point, event.timeStamp);
        },
        { signal },
      );
      const drop = (event: PointerEvent) => {
        canvas.style.cursor = '';
        this.actor.release(event.timeStamp);
      };
      canvas.addEventListener('pointerup', drop, { signal });
      canvas.addEventListener('pointercancel', drop, { signal });
    }

    window.addEventListener(
      'pointermove',
      (event) => {
        const point = toWorld(event.clientX, event.clientY);
        if (!point) return;
        this.pointer.x = point.x;
        this.pointer.y = point.y;
        if (this.actor.state === 'held') this.actor.drag(point, event.timeStamp);
        else if (event.target === canvas && !reducedMotion) canvas.style.cursor = isOnHim(point, 0.4) ? 'grab' : '';
      },
      { signal },
    );

    document.addEventListener('visibilitychange', () => this.toggle(), { signal });
    const onScreen = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.toggle();
    });
    onScreen.observe(container);
    const resize = new ResizeObserver(() => this.resize());
    resize.observe(container);
    const theme = new MutationObserver(() => this.applyTheme());
    theme.observe(document.documentElement, { attributeFilter: ['class'] });
    this.observers.push(onScreen, resize, theme);
  }

  private applyTheme() {
    const dark = document.documentElement.classList.contains('dark');
    this.scene.background = new THREE.Color(dark ? '#0f2527' : '#bfe3e1');
    this.sun.color.set(dark ? '#8fb8d8' : '#fff4e0');
    this.sun.intensity = dark ? 0.7 : 2.6;
    this.sky.intensity = dark ? 0.75 : 1.5;
    this.lamp.intensity = dark ? 16 : 0;
    this.room.setTheme(dark);
  }

  private resize() {
    const { clientWidth, clientHeight } = this.options.container;
    if (!clientWidth || !clientHeight) return;
    this.size = { width: clientWidth, height: clientHeight };
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, clientWidth < 768 ? 1.5 : 2));
    this.renderer.setSize(clientWidth, clientHeight);
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
  }

  // --- Loop ----------------------------------------------------------------

  private toggle() {
    if (this.visible && !document.hidden) this.start();
    else this.stop();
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

    this.actor.update(dt);
    this.room.update(dt);
    this.updateLook(dt);
    this.doll.update(this.actor.pose, this.actor.grip, this.look, this.actor.frame);
    this.updateFace(dt);
    this.updateCamera(dt);
    this.updateFeed();
    this.renderer.render(this.scene, this.camera);
    this.updateBubble(dt);
  };

  private updateLook(dt: number) {
    const { actor, pointer } = this;
    const { head } = actor.pose;
    // On air or on the sinking chair he stares at you. Otherwise he watches the pointer.
    const stares = actor.live || actor.isOnChair || actor.state !== 'standing';
    const yaw = stares ? 0 : THREE.MathUtils.clamp((pointer.x - head.x) * 0.25, -0.8, 0.8);
    const pitch = stares ? -0.08 : THREE.MathUtils.clamp((head.y - pointer.y) * 0.2, -0.45, 0.4);
    const blend = 1 - Math.exp(-dt * 8);
    this.look.yaw += (yaw - this.look.yaw) * blend;
    this.look.pitch += (pitch - this.look.pitch) * blend;
  }

  private updateFace(dt: number) {
    if (!this.head) return;
    const { state } = this.actor;
    this.wince -= dt;
    // The smile is rare: only while pretending that nothing happened
    this.head.smile = this.sayTimer > 0 && state === 'standing' ? 1 : 0;
    const [glance, dip] = this.actor.frame?.gaze ?? [0, 0];
    this.head.gaze.yaw = this.look.yaw * 0.45 + glance;
    this.head.gaze.pitch = this.look.pitch * 0.4 + dip;
    this.head.update(this.options.reducedMotion ? 0 : dt, this.wince > 0 ? 1 : 0);
  }

  private updateCamera(dt: number) {
    const { head } = this.actor.pose;
    const wide = this.camera.aspect > 1.25;
    // Wide screens see the whole desk and chair. Tall ones follow him.
    const halfWidth = wide ? 7.6 : 3.5;
    const x = wide ? 1.9 + (head.x - 1.9) * 0.08 : THREE.MathUtils.clamp(this.actor.live ? (head.x + 1.2) / 2 : head.x + 0.6, -2.2, 6.6);
    const y = 0.7 + Math.max(0, head.y - 2.5) * 0.45 + Math.min(0, head.y) * (wide ? 0.25 : 0.6);

    const blend = this.options.reducedMotion ? 1 : 1 - Math.exp(-dt * 5);
    this.target.x += (x - this.target.x) * blend;
    this.target.y += (y - this.target.y) * blend;

    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const distance = Math.max(halfWidth / (tan * this.camera.aspect), 3.3 / tan);
    this.shake *= Math.exp(-dt * 9);
    const jitterX = Math.sin(this.last * 0.09) * this.shake;
    const jitterY = Math.cos(this.last * 0.11) * this.shake;
    this.camera.position.set(this.target.x + jitterX, this.target.y + distance * 0.2 + jitterY, distance);
    this.camera.lookAt(this.target.x + jitterX, this.target.y + jitterY, 0);
  }

  /** While he's live, the laptop shows him, with the laptop behind him showing him again. */
  private updateFeed() {
    if (!this.actor.live) {
      this.room.setLive(null);
      return;
    }
    const { head } = this.actor.pose;
    this.feedCamera.position.set(head.x + 0.25, head.y + 0.35, 4.6);
    this.feedCamera.lookAt(head.x + 0.1, head.y - 0.05, 0);

    const next = 1 - this.feedIndex;
    this.room.setLive(this.feeds[this.feedIndex].texture);
    this.renderer.setRenderTarget(this.feeds[next]);
    this.renderer.render(this.scene, this.feedCamera);
    this.renderer.setRenderTarget(null);
    this.room.setLive(this.feeds[next].texture);
    this.feedIndex = next;
  }

  private updateBubble(dt: number) {
    if (this.sayTimer <= 0) return;
    // With reduced motion the line stays until the next throw
    if (!this.options.reducedMotion) {
      this.sayTimer -= dt;
      if (this.sayTimer <= 0) {
        this.options.onSay(null);
        return;
      }
    }
    const { head } = this.actor.pose;
    const { bubble } = this.options;
    // On air, stay above the laptop screen: it's the best part of the joke
    const top = this.actor.live ? Math.max(head.y + 0.55, 2.35) : head.y + 0.55;
    this.vector.set(head.x, top, 0).project(this.camera);
    const half = bubble.offsetWidth / 2 + 8;
    const x = THREE.MathUtils.clamp(((this.vector.x + 1) / 2) * this.size.width, half, this.size.width - half);
    const y = Math.max(((1 - this.vector.y) / 2) * this.size.height, bubble.offsetHeight + 8);
    bubble.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
  }
}
