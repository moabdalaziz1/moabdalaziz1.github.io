import * as THREE from 'three';
import { drawers, pulls, type Drawer } from '../data/drawers';
import { huntLines } from '../data/hunt';
import { lines, type Line } from '../data/lines';
import { torch } from '../lib/hunt';
import type { Moment } from '../lib/moments';
import { Actor, type Target } from './actor';
import { Body, type Outfit } from './body';
import { Doll } from './doll';
import { Head } from './head';
import { CHAIR_LIFT, bottleCap, coffee, eraser, paperSheet } from './props';
import { DRAWER_X, Room } from './room';
import { HOME_X } from './world';

export interface StageOptions {
  container: HTMLElement;
  /** Speech bubble element; the stage only moves it. */
  bubble: HTMLElement;
  /** The label on the open drawer. The stage only moves it, like the bubble. */
  label?: HTMLElement;
  reducedMotion: boolean;
  /** He comes from another page, so he climbs out of the coffee cup. */
  fromCup?: boolean;
  /** He has arrived and the first picture is drawn. */
  onReady?: () => void;
  /** This device can't draw him fast enough, even at the lowest quality. */
  onTooSlow?: () => void;
  onDrawer?: (drawer: Drawer | null) => void;
  /** Somebody pulled a locked drawer, and this is how many times he has answered. */
  onPull?: (count: number) => void;
  onSay: (line: Line | null) => void;
  onHit: (target: Target, throws: number) => void;
}

const FOV = 30;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
/** From this width on, the text sits beside him instead of above him (Tailwind's `lg`). */
const BESIDE = '(min-width: 64rem)';
/** Where he stands across the picture. The still image is anchored at the same place (app.css). */
const ANCHOR = { beside: 0.6, stacked: 0.42 };
const DRAWER_DELAY = 1.1;
/** The space the "Throw him" button takes on narrow screens, in pixels. */
const BUTTON = { right: 144, bottom: 60 };
/** A frame slower than this (in seconds) makes the picture simpler. */
const SLOW = 1 / 32;
/** Seconds without a visitor doing anything before he needs coffee. */
const COFFEE_AFTER = 25;
const CUPS = 4;
const SHEET_TIME = 5;
/** He learns. After this many throws he wears a helmet, brings a pillow, and doesn't wait for you anymore. */
const PREPARED = { helmet: 2, pillow: 4, jump: 7 };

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
  /** From the window, so the chair isn't lost in the dark. */
  private readonly moon = new THREE.PointLight('#a9cbe8', 0, 14, 1.1);

  // The live feed. Two targets take turns, so the laptop can show itself showing itself.
  private readonly feedCamera = new THREE.PerspectiveCamera(42, 1.55, 0.1, 40);
  private readonly feeds: THREE.WebGLRenderTarget[];
  private feedIndex = 0;

  private readonly raycaster = new THREE.Raycaster();
  private readonly plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private readonly pointer = { x: 0, y: 0 };
  private readonly look = { yaw: 0, pitch: 0 };
  private readonly vector = new THREE.Vector3();
  /** What the camera looks at; z is how far away it stands. */
  private readonly target = new THREE.Vector3();
  private head: Head | null = null;
  private outfit: Outfit = 'hoodie';
  private wince = 0;
  private drawer: Drawer | null = null;
  /** How often the locked drawer was pulled. */
  private pulled = 0;
  private sittingDown = false;
  private nextDrawer = 0;
  private drawerIn = 0;
  private helloFor = 0;
  private hunting = false;
  private quiet = 0;
  private cups = 0;
  /** After dark with sunglasses on, the next cup he meets is one he walks into. */
  private blind = false;
  private sheetFor = 0;
  private readonly sheet = paperSheet();
  private readonly mug = coffee();
  private readonly helmet = bottleCap();
  private readonly pillow = eraser();
  private quality = 2;
  private frames = 0;
  private frameTime = 0;
  private disposed = false;
  private shake = 0;
  private frame = 0;
  private last = 0;
  private visible = true;
  private size = { width: 1, height: 1 };
  private beside = false;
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
      onSeated: () => this.onSeated(),
      onSip: () => {
        this.cups = this.room.stackCup();
        if (this.cups === CUPS) this.say(lines.coffee, 5);
      },
      onRecovered: (where) => {
        if (where === 'chair') this.say(null);
        else this.say(lines.recovered, 2.4);
        this.doll.wearSunglasses(false);
        this.helmet.visible = this.actor.throws >= PREPARED.helmet;
        this.pillow.visible = this.actor.throws >= PREPARED.pillow;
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
    this.lamp.position.set(-2.3, 3.3, 2.6);
    this.moon.position.set(6, 2.6, 4);
    this.mug.scale.setScalar(0.6);
    this.mug.visible = this.sheet.visible = this.helmet.visible = this.pillow.visible = false;
    this.helmet.rotation.set(-0.12, 0, 0.14);
    this.pillow.position.set(-2.42, 0, 0.95);
    this.scene.add(this.pillow, this.mug, this.sheet, this.moon, this.room.group, this.doll.group, this.sun, this.sun.target, this.sky, this.lamp);

    this.feeds = [0, 1].map(() => {
      const feed = new THREE.WebGLRenderTarget(512, 330, { samples: 2 });
      feed.texture.colorSpace = THREE.SRGBColorSpace;
      return feed;
    });

    // Until he arrives, or if he never does, the grey doll does the job
    Promise.all([Head.load(options.container.clientWidth < 768), Body.load(this.outfit)]).then(
      ([head, body]) => {
        if (this.disposed) return;
        this.head = head;
        this.doll.wear(head, body);
        this.helmet.position.set(-0.04, 0.47, -0.02);
        this.doll.head.add(this.helmet);
        this.arrive();
      },
      () => !this.disposed && this.arrive(),
    );

    this.listen(canvas);
    this.applyTheme();
    this.resize();
    this.updateCamera(100);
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
    this.room.dispose();
    for (const feed of this.feeds) feed.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  /** Changes his clothes. If a file can't load, he keeps what he has on. */
  async dress(outfit: Outfit) {
    this.outfit = outfit;
    const body = await Body.load(outfit).catch(() => null);
    if (!body) return;
    // He left, the head never came, or he already picked something else
    if (this.disposed || !this.head || this.outfit !== outfit) body.dispose();
    else this.doll.wear(this.head, body);
  }

  /** Keyboard, screen reader and reduced-motion way to throw him. */
  throwNext() {
    const order: Target[] = ['keyboard', 'cup', 'chair'];
    const target = order[this.nextTarget++ % order.length];
    this.leave();
    if (this.options.reducedMotion) this.actor.placeAt(target);
    else this.actor.throwAt(target);
  }

  /** While somebody helps him look for his phone, he searches whenever he has nothing better to do. */
  setHunting(on: boolean) {
    if (this.hunting === on) return;
    this.hunting = on;
    this.actor.rest(on && !this.options.reducedMotion ? 'search' : 'idle');
    if (!on) torch.origin = null;
    else if (this.head) this.say({ text: huntLines.start }, 5);
  }

  /** The visitor did something he has an opinion about. */
  react(moment: Moment) {
    if (!this.head) return;
    const { actor } = this;
    const free = actor.state === 'standing' && !this.drawer && !this.options.reducedMotion;
    this.quiet = 0;
    if (moment === 'morning') this.doll.wearSunglasses(true);
    if (moment === 'night' && free) {
      // The line comes from inside the cup
      this.blind = true;
      actor.throwAt('cup');
      actor.throws--;
      return;
    }
    if (moment === 'night') this.doll.wearSunglasses(false);
    if (moment === 'cv') this.sheetFor = SHEET_TIME;
    if (free) {
      actor.performer.play(moment === 'morning' ? 'squint' : moment === 'cv' ? 'show' : 'think');
      this.helloFor = moment === 'cv' ? SHEET_TIME : 2.4;
    }
    this.say(lines[moment], 5);
  }

  /** He looks under the laptop, as gently as he does everything. */
  checkLaptop(line: string) {
    if (!this.options.reducedMotion) {
      this.room.popKeys(1.2, 7);
      this.shake = 0.1;
    }
    this.say({ text: line }, 5);
  }

  // --- Reactions -----------------------------------------------------------

  private onHit(target: Target) {
    if (target === 'cup' && this.blind) {
      this.blind = false;
      this.say(lines.night, 4);
      return;
    }
    if (target === 'keyboard') {
      if (!this.options.reducedMotion) this.room.popKeys(this.actor.pose.head.x, 9);
      this.say(lines.onAir, 4);
      this.drawer = drawers[this.nextDrawer++ % drawers.length];
      this.drawerIn = DRAWER_DELAY;
      if (this.options.reducedMotion) this.showDrawer();
    }
    this.options.onHit(target, this.actor.throws);
  }

  /** He says hello once, so visitors know what he's for. */
  private arrive() {
    this.options.onReady?.();
    if (this.actor.throws || this.actor.state !== 'standing') return;
    if (this.options.fromCup && !this.options.reducedMotion) return this.actor.startInCup();
    this.say(this.hunting ? { text: huntLines.start } : lines.hello, 6);
    if (this.options.reducedMotion || this.hunting) return;
    this.helloFor = 3.2;
    this.actor.performer.play('wave');
  }

  /** A new throw begins: whatever the last one left behind goes away. */
  private leave() {
    this.say(null);
    this.blind = false;
    this.sheetFor = 0;
    this.sheet.visible = false;
    this.helloFor = 0;
    this.drawerIn = 0;
    if (!this.drawer) return;
    this.drawer = null;
    this.pulled = 0;
    this.sittingDown = false;
    this.room.bring(0);
    this.room.openDrawer(null, this.options.reducedMotion);
    this.options.onDrawer?.(null);
  }

  private showDrawer() {
    if (!this.drawer) return;
    this.drawerIn = 0;
    this.room.openDrawer(this.drawer, this.options.reducedMotion);
    this.options.onDrawer?.(this.drawer);
  }

  /** Somebody pulls a locked drawer. He sits on it, and then he brings heavier and heavier things. */
  pull() {
    if (!this.drawer?.locked || this.drawerIn > 0 || this.pulled === pulls.length) return;
    const { reducedMotion } = this.options;
    if (!reducedMotion) this.room.rattleDrawer();
    if (this.sittingDown) return;
    if (this.pulled === 0) {
      this.sittingDown = true;
      this.actor.sitOn(DRAWER_X[this.drawer.side]);
      return;
    }
    this.answer();
    this.room.bring(this.pulled - 1, reducedMotion);
    if (this.pulled === pulls.length) this.actor.sitOn(DRAWER_X[this.drawer.side], CHAIR_LIFT);
    else if (!reducedMotion) this.actor.bump();
  }

  private onSeated() {
    const { reducedMotion } = this.options;
    if (!reducedMotion) this.shake = 0.08;
    if (!this.sittingDown) return;
    this.sittingDown = false;
    this.room.slamDrawer(reducedMotion);
    this.answer();
  }

  private answer() {
    this.say(pulls[this.pulled++], 5);
    this.options.onPull?.(this.pulled);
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
      Object.values(this.actor.pose).some((p) => {
        // `point` is on the plane of the desk. He may be closer to the camera.
        const { x, y, z } = this.camera.position;
        const scale = z / (z - (p.z ?? 0));
        return Math.hypot(x + (p.x - x) * scale - point.x, y + (p.y - y) * scale - point.y) < reach;
      });
    /** The locked drawer can be pulled by its front as well as with the button. */
    const isOnLock = (event: MouseEvent) => {
      if (!this.drawer?.locked || this.drawerIn > 0) return false;
      const rect = canvas.getBoundingClientRect();
      const corner = (side: number) => {
        this.room.drawerFront(this.drawer!, side, this.vector).project(this.camera);
        return { x: rect.left + ((this.vector.x + 1) / 2) * rect.width, y: rect.top + ((1 - this.vector.y) / 2) * rect.height };
      };
      const left = corner(-1);
      const right = corner(1);
      return event.clientX > left.x && event.clientX < right.x && Math.abs(event.clientY - left.y) < (right.x - left.x) * 0.24;
    };
    canvas.addEventListener('click', (event) => isOnLock(event) && this.pull(), { signal });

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
          if (this.actor.throws === PREPARED.jump && this.actor.state === 'standing') return this.throwNext();
          canvas.setPointerCapture(event.pointerId);
          canvas.style.cursor = 'grabbing';
          this.leave();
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

    for (const type of ['scroll', 'keydown', 'pointerdown']) window.addEventListener(type, () => (this.quiet = 0), { signal, passive: true });
    window.addEventListener(
      'pointermove',
      (event) => {
        this.quiet = 0;
        const point = toWorld(event.clientX, event.clientY);
        if (!point) return;
        this.pointer.x = point.x;
        this.pointer.y = point.y;
        if (this.actor.state === 'held') this.actor.drag(point, event.timeStamp);
        else if (event.target === canvas && !reducedMotion) canvas.style.cursor = isOnHim(point, 0.4) ? 'grab' : isOnLock(event) ? 'pointer' : '';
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
    this.sky.intensity = dark ? 0.9 : 1.5;
    this.lamp.intensity = dark ? 20 : 0;
    this.moon.intensity = dark ? 13 : 0;
    this.room.setTheme(dark);
  }

  private resize() {
    const { clientWidth, clientHeight } = this.options.container;
    if (!clientWidth || !clientHeight) return;
    this.size = { width: clientWidth, height: clientHeight };
    this.beside = window.matchMedia(BESIDE).matches;
    const sharpest = clientWidth < 768 ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.quality === 2 ? sharpest : 1));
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
    if (this.hunting) torch.origin = null;
  }

  private readonly tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    this.watchSpeed((now - this.last) / 1000);
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;

    this.actor.update(dt);
    this.room.update(dt);
    if (this.drawerIn > 0 && (this.drawerIn -= dt) <= 0) this.showDrawer();
    if (this.helloFor > 0 && (this.helloFor -= dt) <= 0) this.actor.rest(this.hunting ? 'search' : 'idle');
    this.updateProps(dt);
    this.updateLook(dt);
    this.doll.update(this.actor.pose, this.actor.grip, this.look, this.actor.frame);
    this.updateFace(dt);
    this.updateCamera(dt);
    this.updateFeed();
    this.renderer.render(this.scene, this.camera);
    this.updateBubble(dt);
    this.updateLabel();
    if (this.hunting) this.updateTorch();
  };

  /** Coffee when nobody needs him, and the sheet of paper that is him, but flat. */
  private updateProps(dt: number) {
    const { actor, mug, sheet } = this;
    this.quiet += dt;
    if (this.quiet > COFFEE_AFTER && this.cups < CUPS && !this.hunting && !this.drawer) {
      this.quiet = 0;
      actor.fetchCoffee();
    }
    mug.visible = actor.isSipping;
    const { handL } = actor.pose;
    mug.position.set(handL.x, handL.y - 0.08, (handL.z ?? 0) + 0.1);

    if (this.sheetFor <= 0) return;
    this.sheetFor -= dt;
    const up = this.options.reducedMotion ? 1 : Math.min((SHEET_TIME - this.sheetFor) / 0.5, this.sheetFor / 0.3, 1);
    sheet.visible = this.sheetFor > 0;
    sheet.scale.y = Math.max(up, 0.001);
    sheet.position.set(actor.pose.head.x - 0.6, 0, -0.45);
  }

  private updateTorch() {
    if (!this.doll.flash(this.vector)) return;
    this.vector.project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    torch.origin = { x: rect.left + ((this.vector.x + 1) / 2) * rect.width, y: rect.top + ((1 - this.vector.y) / 2) * rect.height };
  }

  /** Too slow? First fewer pixels, then no shadows, then the still image. */
  private watchSpeed(seconds: number) {
    // Loading and switching tabs cause single long frames, which mean nothing
    if (!this.head || seconds > 0.25) return;
    this.frames++;
    // The first frames compile shaders
    if (this.frames < 20) return;
    this.frameTime += seconds;
    if (this.frames < 80) return;
    const slow = this.frameTime / 60 > SLOW;
    this.frames = 0;
    this.frameTime = 0;
    if (!slow) return;
    this.quality--;
    if (this.quality === 1) this.resize();
    else if (this.quality === 0) this.sun.castShadow = false;
    else {
      this.stop();
      this.options.onTooSlow?.();
    }
  }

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
    const { face = [0, 0, 0, 0] } = this.actor.frame ?? {};
    this.head.smile = this.sayTimer > 0 && state === 'standing' && !face[2] ? 1 : face[0];
    const [glance, dip] = this.actor.frame?.gaze ?? [0, 0];
    this.head.gaze.yaw = this.look.yaw * 0.45 + glance;
    this.head.gaze.pitch = this.look.pitch * 0.4 + dip;
    this.head.update(this.options.reducedMotion ? 0 : dt, this.wince > 0 ? 1 : face[2]);
  }

  private updateCamera(dt: number) {
    const { actor, beside } = this;
    const { head } = actor.pose;
    const open = Boolean(this.drawer && this.drawerIn <= 0);
    const base = beside ? 4 : 3.4;
    const { aspect } = this.camera;

    // At rest he stands at the same place in every picture. The camera only moves when it has to.
    let anchor = beside ? ANCHOR.beside : ANCHOR.stacked;
    let zoom = 1;
    let x: number;
    if (beside) {
      // The text keeps the left side. If he goes far right, the camera steps back instead of
      // following him, so the furniture doesn't slide under the words.
      const right = Math.max(head.x, actor.live ? (open ? 4.1 : 3.4) : HOME_X) + 1.6;
      const needed = (right - HOME_X) / (2 * base * aspect);
      anchor = THREE.MathUtils.clamp(1 - needed, 0.53, anchor);
      zoom = Math.max(1, needed / (1 - anchor));
    }
    const halfHeight = base * zoom;
    if (beside || (!actor.live && Math.abs(head.x - HOME_X) < 0.95)) x = HOME_X + halfHeight * aspect * (1 - 2 * anchor);
    else if (actor.live) x = Math.max(this.drawer?.side === 'right' ? 1.3 : 0.7, head.x + 0.8 - halfHeight * aspect);
    else x = THREE.MathUtils.clamp(head.x + 0.4, -2.4, 6.6);
    const rest = (beside ? 1.55 : 1) * zoom - (open ? (beside ? 0.6 : 2) : 0);
    const y = rest + Math.max(0, head.y - 3.2) * 0.45 + Math.min(0, head.y) * 0.5;

    const blend = this.options.reducedMotion ? 1 : 1 - Math.exp(-dt * 4);
    this.target.x += (x - this.target.x) * blend;
    this.target.y += (y - this.target.y) * blend;
    this.target.z += (halfHeight / TAN - this.target.z) * blend;

    const distance = this.target.z;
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
    const y = Math.max(((1 - this.vector.y) / 2) * this.size.height, bubble.offsetHeight + 8);
    // On narrow screens the button is in the top left corner
    const left = !this.beside && y - bubble.offsetHeight < BUTTON.bottom ? BUTTON.right : 0;
    const x = THREE.MathUtils.clamp(((this.vector.x + 1) / 2) * this.size.width, left + half, this.size.width - half);
    bubble.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
  }

  /** Keeps the label on the front of the open drawer, or next to it when there's room. */
  private updateLabel() {
    const { label } = this.options;
    if (!label || !this.drawer) return;
    const { width, height } = this.size;
    const halfWidth = label.offsetWidth / 2 + 8;
    const at = (side: number) => {
      this.room.drawerFront(this.drawer!, side, this.vector).project(this.camera);
      return ((this.vector.x + 1) / 2) * width + side * halfWidth;
    };
    let left = at(this.beside ? 1 : 0);
    if (this.beside && left + halfWidth > width) left = at(-1);
    const x = THREE.MathUtils.clamp(left, halfWidth, width - halfWidth);
    const halfHeight = label.offsetHeight / 2 + 8;
    // On narrow screens it lies along the bottom, below what the drawer shows
    const y = this.beside ? Math.min(((1 - this.vector.y) / 2) * height, height - halfHeight) : height - halfHeight;
    label.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
  }
}
