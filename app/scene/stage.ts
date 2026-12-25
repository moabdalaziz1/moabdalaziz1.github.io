import * as THREE from 'three';
import { FIRST, drawers, type Drawer } from '../data/drawers';
import type { Moment } from '../lib/moments';
import { Actor, type Target } from './actor';
import { Body, type Outfit } from './body';
import { Doll } from './doll';
import { Head } from './head';
import { bottleCap, coffee, eraser, paperSheet } from './props';
import { Room, drawerX } from './room';
import { HOME_X } from './world';

export interface StageOptions {
  container: HTMLElement;
  /** One button per drawer, in the order of `drawers`. The stage lays each on the front of its drawer. */
  tags?: HTMLElement;
  /** The card of the open drawer. The stage only moves it. */
  card?: HTMLElement;
  reducedMotion: boolean;
  /** He comes from another page, so he climbs out of the coffee cup. */
  fromCup?: boolean;
  /** He has arrived and the first picture is drawn. */
  onReady?: () => void;
  /** This device can't draw him fast enough, even at the lowest quality. */
  onTooSlow?: () => void;
  /** The open drawer was shut, because he has better things to do. */
  onShut?: () => void;
  onHit: (target: Target, throws: number) => void;
}

const FOV = 30;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
/** From this width on, the text sits beside him instead of above him (Tailwind's `lg`). */
const BESIDE = '(min-width: 64rem)';
/** Where he stands across the picture. The still image is anchored at the same place (app.css). */
const ANCHOR = { beside: 0.6, stacked: 0.42 };
/** Where an open drawer may be across a wide picture. */
const IN_PICTURE = { from: 0.55, to: 0.84 };
/** Seconds between the times the first drawer moves, and how often it tries. */
const INVITE = { every: 4, times: 8 };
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
  /** A drawer that has the keyboard focus, so it has to be in the picture. */
  private focused: Drawer['slug'] | null = null;
  /** How often the first drawer still tries to get opened. */
  private invites = INVITE.times;
  private inviteIn = 1;
  private helloFor = 0;
  private proudFor = 0;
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
      onSip: () => void (this.cups = this.room.stackCup()),
      onRecovered: (where) => {
        // As if nothing happened
        if (where !== 'chair') this.proudFor = 2.4;
        this.doll.wearSunglasses(false);
        this.helmet.visible = this.actor.throws >= PREPARED.helmet;
        this.pillow.visible = this.actor.throws >= PREPARED.pillow;
      },
    });
    this.room = new Room(this.actor.world);
    if (options.reducedMotion) this.room.leaveAjar(FIRST, true);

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

  /** Opens a drawer, or shuts it. He walks over and shows it. */
  openDrawer(slug: Drawer['slug'] | null) {
    const { reducedMotion } = this.options;
    this.drawer = drawers.find((drawer) => drawer.slug === slug) ?? null;
    this.quiet = 0;
    this.blind = false;
    this.room.openDrawer(slug, reducedMotion);
    if (!this.drawer) {
      this.actor.guide(null);
      return;
    }
    this.stopInviting();
    this.room.peek(null);
    this.helloFor = this.sheetFor = 0;
    this.sheet.visible = false;
    // Next to the drawer, on the side he comes from
    const x = drawerX(this.drawer.slug);
    this.actor.guide(x < HOME_X ? { x: x + 0.8, move: 'pointLeft' } : { x: x - 0.8, move: 'pointRight' });
  }

  /** Somebody points at a drawer, or reached it with the keyboard. */
  peek(slug: Drawer['slug'] | null, focused = false) {
    this.focused = focused ? slug : null;
    if (!this.options.reducedMotion) this.room.peek(slug);
  }

  /** The first drawer has done its job. */
  private stopInviting() {
    this.invites = 0;
    this.room.leaveAjar(null, this.options.reducedMotion);
    this.actor.rest('idle');
  }

  /** The visitor did something he reacts to. */
  react(moment: Moment) {
    if (!this.head) return;
    const { actor } = this;
    const free = actor.state === 'standing' && !this.drawer && !this.options.reducedMotion;
    this.quiet = 0;
    if (moment === 'morning') this.doll.wearSunglasses(true);
    if (moment === 'night' && free) {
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
  }

  // --- Reactions -----------------------------------------------------------

  private onHit(target: Target) {
    if (target === 'cup' && this.blind) {
      this.blind = false;
      return;
    }
    if (target === 'keyboard' && !this.options.reducedMotion) this.room.popKeys(this.actor.pose.head.x, 9);
    this.options.onHit(target, this.actor.throws);
  }

  /** He waves once, and then shows you where to start. */
  private arrive() {
    this.options.onReady?.();
    if (this.actor.throws || this.actor.state !== 'standing' || this.drawer) return;
    this.actor.rest(this.resting);
    if (this.options.reducedMotion) return;
    if (this.options.fromCup) return this.actor.startInCup();
    this.helloFor = 3;
    this.actor.performer.play('wave');
  }

  private get resting() {
    return this.invites > 0 && !this.options.reducedMotion ? 'pointLeft' : 'idle';
  }

  /** A new throw begins: whatever he was showing goes away. */
  private leave() {
    this.blind = false;
    this.sheetFor = 0;
    this.sheet.visible = false;
    this.helloFor = 0;
    if (!this.drawer) return;
    this.drawer = null;
    this.room.openDrawer(null, this.options.reducedMotion);
    this.options.onShut?.();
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
  }

  private readonly tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    this.watchSpeed((now - this.last) / 1000);
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;

    this.actor.update(dt);
    this.room.update(dt);
    this.updateInvite(dt);
    if (this.helloFor > 0 && (this.helloFor -= dt) <= 0) {
      this.actor.performer.play(this.resting);
      this.actor.rest(this.resting);
    }
    this.updateProps(dt);
    this.updateLook(dt);
    this.doll.update(this.actor.pose, this.actor.grip, this.look, this.actor.frame);
    this.updateFace(dt);
    this.updateCamera(dt);
    this.updateFeed();
    this.renderer.render(this.scene, this.camera);
    this.updateTags();
    this.updateCard();
  };

  /** The first drawer shakes now and then, until somebody opens one. If nobody does, it stays ajar. */
  private updateInvite(dt: number) {
    if (this.invites <= 0 || !this.head || this.options.reducedMotion || this.actor.state !== 'standing') return;
    this.inviteIn -= dt;
    if (this.inviteIn > 0) return;
    this.inviteIn = INVITE.every;
    this.room.shake(FIRST);
    if (--this.invites > 0) return;
    this.room.leaveAjar(FIRST);
    this.actor.rest('idle');
  }

  /** Coffee when nobody needs him, and the sheet of paper that is him, but flat. */
  private updateProps(dt: number) {
    const { actor, mug, sheet } = this;
    this.quiet += dt;
    if (this.quiet > COFFEE_AFTER && this.cups < CUPS && !this.drawer && this.invites <= 0) {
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
    // On air, on the sinking chair or while he shows something he faces you. Otherwise he watches the pointer.
    const shows = actor.performer.move === 'pointLeft' || actor.performer.move === 'pointRight';
    const stares = actor.live || actor.isOnChair || actor.state !== 'standing' || shows;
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
    this.proudFor -= dt;
    // The smile is rare: only while pretending that nothing happened
    const { face = [0, 0, 0, 0] } = this.actor.frame ?? {};
    this.head.smile = this.proudFor > 0 && state === 'standing' && !face[2] ? 1 : face[0];
    const [glance, dip] = this.actor.frame?.gaze ?? [0, 0];
    this.head.gaze.yaw = this.look.yaw * 0.45 + glance;
    this.head.gaze.pitch = this.look.pitch * 0.4 + dip;
    this.head.update(this.options.reducedMotion ? 0 : dt, this.wince > 0 ? 1 : face[2]);
  }

  private updateCamera(dt: number) {
    const { actor, beside } = this;
    const { head } = actor.pose;
    // The drawer that has to be in the picture
    const shown = this.drawer?.slug ?? this.focused;
    const open = this.drawer !== null;
    const base = beside ? 4 : 3.4;
    const { aspect } = this.camera;

    // At rest he stands at the same place in every picture. The camera only moves when it has to.
    let anchor = beside ? ANCHOR.beside : ANCHOR.stacked;
    let zoom = 1;
    let x: number;
    if (beside && !shown) {
      // The text keeps the left side. If he goes far right, the camera steps back instead of
      // following him, so the furniture doesn't slide under the words.
      const right = Math.max(head.x, actor.live ? 3.4 : HOME_X) + 1.6;
      const needed = (right - HOME_X) / (2 * base * aspect);
      anchor = THREE.MathUtils.clamp(1 - needed, 0.53, anchor);
      zoom = Math.max(1, needed / (1 - anchor));
    }
    const halfHeight = base * zoom;
    if (shown) {
      x = drawerX(shown);
      if (beside) {
        // The camera moves only as far as it has to, so nothing slides under the words. The fronts of the
        // drawers are nearer than the desk, so they are further apart in the picture.
        const width = (2 * halfHeight * aspect) / 1.2;
        const now = 0.5 + (x - HOME_X) / width + (anchor - 0.5) * 1.2;
        x -= (THREE.MathUtils.clamp(now, IN_PICTURE.from, IN_PICTURE.to) - 0.5) * width;
      }
    } else if (beside || (!actor.live && Math.abs(head.x - HOME_X) < 0.95)) x = HOME_X + halfHeight * aspect * (1 - 2 * anchor);
    else if (actor.live) x = Math.max(0.7, head.x + 0.8 - halfHeight * aspect);
    else x = THREE.MathUtils.clamp(head.x + 0.4, -2.4, 6.6);
    const rest = (beside ? 1.2 : 0.55) * zoom - (open ? (beside ? 0.6 : 1.7) : 0);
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

  /** Lays the buttons on the fronts of the drawers. */
  private updateTags() {
    const { tags } = this.options;
    if (!tags) return;
    const { width, height } = this.size;
    const at = (slug: Drawer['slug'], side: number, up: number) => {
      this.room.drawerFront(slug, side, up, this.vector).project(this.camera);
      return [((this.vector.x + 1) / 2) * width, ((1 - this.vector.y) / 2) * height];
    };
    drawers.forEach(({ slug }, i) => {
      const { style } = tags.children[i] as HTMLElement;
      const [left, top] = at(slug, -1, 1);
      const [right, bottom] = at(slug, 1, -1);
      const place = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
      if (style.transform === place) return;
      style.transform = place;
      style.width = `${(right - left).toFixed(1)}px`;
      style.height = `${(bottom - top).toFixed(1)}px`;
    });
  }

  /** Keeps the card next to the open drawer when there's room, or along the bottom. */
  private updateCard() {
    const { card } = this.options;
    if (!card || !this.drawer) return;
    const { width, height } = this.size;
    const halfWidth = card.offsetWidth / 2 + 12;
    const halfHeight = card.offsetHeight / 2 + 12;
    let x = width / 2;
    let y = height - halfHeight;
    if (this.beside) {
      this.room.drawerFront(this.drawer.slug, 1, 0, this.vector).project(this.camera);
      x = ((this.vector.x + 1) / 2) * width + halfWidth;
      if (x + halfWidth > width) {
        this.room.drawerFront(this.drawer.slug, -1, 0, this.vector).project(this.camera);
        x = ((this.vector.x + 1) / 2) * width - halfWidth;
      }
      y = Math.min(((1 - this.vector.y) / 2) * height, y);
    }
    card.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
  }
}
