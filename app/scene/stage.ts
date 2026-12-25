import * as THREE from 'three';
import { FIRST, drawers, type Drawer } from '../data/drawers';
import type { Moment } from '../lib/moments';
import { deliver, eatSlice, isDelivered, slicesLeft } from '../lib/pizza';
import { Actor } from './actor';
import { Body } from './body';
import { Doll } from './doll';
import { Head } from './head';
import { Delivery, Slice } from './pizza';
import { OpenHand } from './hand';
import { Mug } from './mug';
import { breathe, warmUp } from './warm';
import { paperSheet } from './props';
import { Room, drawerX } from './room';
import { Rope } from './rope';
import { Screen } from './screen';
import { Steam } from './steam';
import { CUP, HOME_X, LAPTOP } from './world';

export interface StageOptions {
  container: HTMLElement;
  /** One button per drawer, in the order of `drawers`. The stage lays each on the front of its drawer. */
  tags?: HTMLElement;
  /** Buttons that lie over the desk on wide screens. He never stands behind them. */
  words?: HTMLElement;
  /** The card of the open drawer. The stage only moves it. */
  card?: HTMLElement;
  reducedMotion: boolean;
  /** He is on his way in and the first picture is drawn. */
  onReady?: () => void;
  /** This device can't draw him fast enough, even at the lowest quality. */
  onTooSlow?: () => void;
}

const FOV = 30;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
/** From this width on, the text sits beside him instead of above him (Tailwind's `lg`). */
const BESIDE = '(min-width: 64rem)';
/**
 * The whole room: half the height of the picture, where he stands across it (the still image is anchored at the
 * same place, see app.css) and what is in the middle of its height.
 */
const ROOM = { beside: { half: 5.4, at: 0.5, y: 2.45 }, stacked: { half: 5.3, at: 0.3, y: 2.5 } };
/** Closer, while a drawer is open. Beside the text it only looks down a little, so nothing slides under the words. */
const CLOSE = { beside: { half: 5.45, at: 0.5, y: 1.95 }, stacked: { half: 3.4, at: 0.5, y: -1.15 } };
/** Seconds between the times the first drawer moves, and how often it tries. */
const INVITE = { every: 4, times: 8 };
/** The most pixels to draw, at the best quality and at the simpler ones: on a 4K screen every pixel is too much work. */
const PIXELS = { best: 3.2e6, simpler: 1.3e6 };
/** A frame slower than this (in seconds) makes the picture simpler. */
const SLOW = 1 / 32;
/** Seconds without a visitor doing anything before he needs coffee. */
const COFFEE_AFTER = 25;
const CUPS = 4;
/** Seconds between his hello and the pizza, and between the pizza and his first slice. */
const PIZZA_AFTER = 4.5;
const SLICE_AFTER = 0.6;
const SHEET_TIME = 5;
/** When less of the room than this is still in view, it holds still. */
const STRIP = 0.35;
/** How much further than his head his eyes turn. */
const EYES = { yaw: 0.45, pitch: 0.4 };

/** Draws the room, listens to the visitor and runs only while it is visible. */
export class Stage {
  readonly actor: Actor;
  private readonly options: StageOptions;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  private readonly doll = new Doll();
  private readonly room: Room;
  private readonly rope = new Rope();
  private readonly steam = new Steam();
  /** On a phone his laptop is small, and there's less to draw with. */
  private readonly small: boolean;
  private readonly screen: Screen;
  private readonly pizza: Delivery;
  private readonly slice: Slice;
  private pizzaIn = PIZZA_AFTER;
  /** Seconds until he goes and gets a slice of the pizza that has just come in. */
  private sliceIn = Infinity;
  private readonly sun = new THREE.DirectionalLight('#fff4e0', 2.6);
  private readonly sky = new THREE.HemisphereLight('#e8fbff', '#8d8068', 1.5);
  private readonly lamp = new THREE.PointLight('#ffc48a', 0, 11, 1.2);
  /** From the window, so the chair isn't lost in the dark. */
  private readonly moon = new THREE.PointLight('#a9cbe8', 0, 14, 1.1);

  private readonly look = { yaw: 0, pitch: 0 };
  private readonly vector = new THREE.Vector3();
  /** What the camera looks at; z is how far away it stands. */
  private readonly target = new THREE.Vector3();
  private head: Head | null = null;
  private drawer: Drawer | null = null;
  /** A drawer that has the keyboard focus, so it has to be in the picture. */
  private focused: Drawer['slug'] | null = null;
  /** How often the first drawer still tries to get opened. */
  private invites = INVITE.times;
  private inviteIn = 1;
  private helloFor = 0;
  private quiet = 0;
  private dark = true;
  private cups = 0;
  private sheetFor = 0;
  private readonly sheet = paperSheet();
  private readonly mug = new Mug();
  private readonly palm = new OpenHand();
  private quality = 2;
  private shadowsOld = false;
  private frames = 0;
  private frameTime = 0;
  private disposed = false;
  /** Ready to be drawn. */
  private loaded = false;
  private frame = 0;
  private last = 0;
  private visible = true;
  private size = { width: 1, height: 1 };
  private beside = false;
  private readonly abort = new AbortController();
  private readonly observers: { disconnect(): void }[] = [];

  /** Null if the visitor left before it was built. */
  static async build(options: StageOptions, cancelled: () => boolean) {
    // He's on his way while the room is being built
    const him = Promise.all([Head.load(options.container.clientWidth < 768), Body.load('hoodie')]);
    him.catch(() => {});
    const room = await Room.build();
    const pizza = new Delivery(slicesLeft());
    await breathe();
    const slice = new Slice();
    await breathe();
    if (cancelled()) {
      room.dispose();
      return null;
    }
    return new Stage(options, room, pizza, slice, him);
  }

  private constructor(options: StageOptions, room: Room, pizza: Delivery, slice: Slice, him: Promise<[Head, Body]>) {
    this.options = options;
    this.room = room;
    this.pizza = pizza;
    this.slice = slice;
    this.small = options.container.clientWidth < 768;
    this.screen = new Screen(this.small ? 256 : 640);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    // Asking for errors makes the page wait for the graphics card
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
    const canvas = this.renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.display = 'block';
    options.container.prepend(canvas);

    this.actor = new Actor(options.reducedMotion, {
      onArrived: () => this.greet(),
      onSip: () => void (this.cups = this.room.stackCup()),
      onSlice: () => {
        eatSlice();
        this.pizza.box.count = slicesLeft();
      },
    });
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
    this.steam.group.position.set((CUP.left + CUP.right) / 2, CUP.top - 0.2, 0);
    this.mug.group.visible = this.sheet.visible = false;
    this.scene.add(this.rope.mesh, this.steam.group, this.screen.mesh, this.pizza.group, this.slice.group, this.mug.group, this.palm.group, this.sheet, this.moon, this.room.group, this.doll.group, this.sun, this.sun.target, this.sky, this.lamp);

    if (isDelivered() || options.reducedMotion) this.pizza.start(true);

    // Until he arrives, or if he never does, the grey doll does the job
    void him
      .then(
        ([head, body]) => {
          if (this.disposed) return;
          this.head = head;
          this.doll.wear(head, body);
          this.palm.replace(body);
          this.applyTheme();
        },
        () => {},
      )
      .then(() => warmUp(this.renderer, this.scene, this.camera, () => this.disposed))
      .then(() => !this.disposed && this.arrive());

    this.listen();
    this.applyTheme();
    this.resize();
    this.updateCamera(100);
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
    this.screen.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  /** Opens a drawer, or shuts it. He walks over and shows it. */
  openDrawer(slug: Drawer['slug'] | null) {
    const { reducedMotion } = this.options;
    this.drawer = drawers.find((drawer) => drawer.slug === slug) ?? null;
    this.quiet = 0;
    this.room.openDrawer(slug, reducedMotion);
    if (!this.drawer) {
      this.actor.guide(null);
      return;
    }
    this.stopInviting();
    this.room.peek(null);
    this.helloFor = this.sheetFor = 0;
    this.sheet.visible = false;
    // Next to the drawer, on the side where he doesn't hide the screen of his laptop
    const x = drawerX(this.drawer.slug);
    this.actor.guide(x < HOME_X || x > (LAPTOP.left + LAPTOP.right) / 2 ? { x: Math.max(x + 0.8, this.leftmost()), move: 'pointLeft' } : { x: x - 0.8, move: 'pointRight' });
  }

  /** How far left he can stand without disappearing behind the buttons. */
  private leftmost() {
    const { words, container } = this.options;
    if (!words || !this.beside) return -Infinity;
    const { half, at } = CLOSE.beside;
    const { left, width } = container.getBoundingClientRect();
    const share = (words.lastElementChild!.getBoundingClientRect().right - left) / width;
    // At the front of the desk things look a little bigger
    return HOME_X + ((share - at) * 2 * half * this.camera.aspect) / 1.1 + 0.65;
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
    if (moment === 'cv') this.sheetFor = SHEET_TIME;
    if (free) {
      actor.performer.play(moment === 'morning' ? 'squint' : moment === 'cv' ? 'show' : 'surprised');
      this.helloFor = moment === 'cv' ? SHEET_TIME : 2.4;
    }
  }

  /** Loaded: he comes in, unless a visitor was faster and waits at a drawer. */
  private arrive() {
    this.loaded = true;
    this.toggle();
    this.options.onReady?.();
    this.actor.rest(this.resting);
    this.actor.arrive();
  }

  /** He waves once, and then shows you where to start. */
  private greet() {
    if (this.drawer || this.options.reducedMotion) return;
    this.helloFor = 3;
    this.actor.performer.play('wave');
  }

  private get resting() {
    return this.invites > 0 && !this.options.reducedMotion ? 'pointLeft' : 'idle';
  }

  // --- Input ---------------------------------------------------------------

  private listen() {
    const { signal } = this.abort;
    const { container } = this.options;
    for (const type of ['scroll', 'keydown', 'pointerdown', 'pointermove']) window.addEventListener(type, () => (this.quiet = 0), { signal, passive: true });
    document.addEventListener('visibilitychange', () => this.toggle(), { signal });
    const onScreen = new IntersectionObserver(
      ([{ isIntersecting, intersectionRatio, boundingClientRect }]) => {
        // On a phone the last strip above the page is only drawers, and further down he's on his swing
        this.visible = isIntersecting && !(this.small && boundingClientRect.top < 0 && intersectionRatio < STRIP);
        this.toggle();
      },
      { threshold: [0, STRIP] },
    );
    onScreen.observe(container);
    const resize = new ResizeObserver(() => this.resize());
    resize.observe(container);
    const theme = new MutationObserver(() => this.applyTheme());
    theme.observe(document.documentElement, { attributeFilter: ['class'] });
    this.observers.push(onScreen, resize, theme);
  }

  private applyTheme() {
    const dark = (this.dark = document.documentElement.classList.contains('dark'));
    this.scene.background = new THREE.Color(dark ? '#0f2527' : '#bfe3e1');
    this.sun.color.set(dark ? '#8fb8d8' : '#fff4e0');
    this.sun.intensity = dark ? 0.7 : 2.6;
    this.sky.intensity = dark ? 0.9 : 1.5;
    this.lamp.intensity = dark ? 20 : 0;
    this.moon.intensity = dark ? 13 : 0;
    this.doll.wearSunglasses(!dark);
    this.room.setTheme(dark);
    this.steam.setTheme(dark);
  }

  private resize() {
    const { clientWidth, clientHeight } = this.options.container;
    if (!clientWidth || !clientHeight) return;
    this.size = { width: clientWidth, height: clientHeight };
    this.beside = window.matchMedia(BESIDE).matches;
    const sharpest = clientWidth < 768 ? 1.5 : 2;
    const most = Math.sqrt((this.quality === 2 ? PIXELS.best : PIXELS.simpler) / (clientWidth * clientHeight));
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.quality === 2 ? sharpest : 1, most));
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
    if (this.frame || !this.loaded) return;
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
    // Never negative: the clock of the first frame can be a little behind
    const dt = THREE.MathUtils.clamp((now - this.last) / 1000, 0, 0.05);
    this.last = now;

    this.actor.update(dt);
    this.room.update(dt);
    this.updateInvite(dt);
    if (this.helloFor > 0 && (this.helloFor -= dt) <= 0) {
      this.actor.performer.play(this.resting);
      this.actor.rest(this.resting);
    }
    this.updateProps(dt);
    this.updatePizza(dt);
    this.updateLook(dt);
    this.rope.update(this.options.reducedMotion ? 0 : dt, this.actor.rope ?? this.pizza.rope);
    this.steam.update(this.options.reducedMotion ? 0 : dt);
    this.doll.update(this.actor.pose, this.look, this.actor.performer.frame, this.actor.isInAir);
    this.palm.update(this.actor.pose, this.actor.performer.frame.open);
    this.slice.update(dt, this.actor.slice, this.actor.pose.handL, this.doll.head);
    this.updateFace(dt);
    this.updateCamera(dt);
    const filmed = this.screen.update(dt, this.renderer, this.scene, this.filmRate);
    if (this.small) {
      // Shadows only every other frame, and never in one that has a film to draw as well
      const { shadowMap } = this.renderer;
      shadowMap.autoUpdate = false;
      this.shadowsOld = !this.shadowsOld;
      if (!filmed && this.shadowsOld) shadowMap.needsUpdate = true;
    }
    this.renderer.render(this.scene, this.camera);
    // The card is measured, so before anything on the page moves
    this.updateCard();
    this.updateTags();
  };

  /** The room on his laptop is a second picture to draw, so it's the first thing to slow down. */
  private get filmRate() {
    if (this.quality < 1) return 0;
    if (this.small) return 8;
    return this.quality < 2 ? 15 : 30;
  }

  /** The first drawer shakes now and then, until somebody opens one. If nobody does, it stays ajar. */
  private updateInvite(dt: number) {
    if (this.invites <= 0 || !this.head || this.options.reducedMotion || (this.actor.state !== 'standing' && this.actor.state !== 'snacking')) return;
    this.inviteIn -= dt;
    if (this.inviteIn > 0) return;
    this.inviteIn = INVITE.every;
    this.room.shake(FIRST);
    if (--this.invites > 0) return;
    this.room.leaveAjar(FIRST);
    this.actor.rest('idle');
  }

  /** The pizza comes in on the rope once he has said hello, and he can't leave it alone. */
  private updatePizza(dt: number) {
    const { actor, pizza } = this;
    const free = actor.state === 'standing' && !this.drawer && this.helloFor <= 0 && this.head;
    if (pizza.isWaiting) {
      if (!free || (this.pizzaIn -= dt) > 0) return;
      pizza.start();
      actor.performer.play('surprised');
      this.sliceIn = SLICE_AFTER;
      deliver();
    }
    pizza.update(dt);
    if (pizza.isComing || !free || (this.sliceIn -= dt) > 0) return;
    this.sliceIn = Infinity;
    if (slicesLeft() > 0) actor.fetchPizza();
  }

  /** When nobody needs him he eats at night and drinks coffee in the morning. And the sheet of paper that is him, but flat. */
  private updateProps(dt: number) {
    const { actor, mug, sheet } = this;
    this.quiet += dt;
    if (this.quiet > COFFEE_AFTER && !this.drawer && this.invites <= 0) {
      this.quiet = 0;
      if (this.dark && !this.pizza.isWaiting && slicesLeft() > 0) actor.fetchPizza();
      else if (this.cups < CUPS) actor.fetchCoffee();
    }
    mug.group.visible = actor.isSipping;
    if (actor.isSipping) mug.follow(actor.pose, actor.performer.frame);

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
    // Sixty frames, or three seconds when they come slower than that
    if (this.frames < 80 && this.frameTime < 3) return;
    const slow = this.frameTime / (this.frames - 19) > SLOW;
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
    const { actor } = this;
    const { head } = actor.pose;
    // He looks at you, unless there's pizza coming in
    const watched = this.pizza.isComing ? this.pizza.position : null;
    // You are where the camera is. His eyes add to the turn of his head (see updateFace), so the head goes only part of the way.
    const you = this.camera.position;
    const away = you.z - (head.z ?? 0);
    const yaw = watched ? THREE.MathUtils.clamp((watched.x - head.x) * 0.25, -0.8, 0.8) : Math.atan2(you.x - head.x, away) / (1 + EYES.yaw);
    const pitch = watched ? THREE.MathUtils.clamp((head.y - watched.y) * 0.2, -0.45, 0.4) : Math.atan2(head.y - you.y, away) / (1 + EYES.pitch);
    const blend = 1 - Math.exp(-dt * 8);
    // While he drinks his head stays with the cup
    const free = actor.isSipping ? 0 : 1;
    this.look.yaw += (yaw * free - this.look.yaw) * blend;
    this.look.pitch += (pitch * free - this.look.pitch) * blend;
  }

  private updateFace(dt: number) {
    if (!this.head) return;
    const { face, gaze } = this.actor.performer.frame;
    this.head.smile = face[0];
    this.head.wow = face[1];
    this.head.gaze.yaw = this.look.yaw * EYES.yaw + gaze[0];
    this.head.gaze.pitch = this.look.pitch * EYES.pitch + gaze[1];
    this.head.update(this.options.reducedMotion ? 0 : dt, face[2]);
  }

  private updateCamera(dt: number) {
    const { beside } = this;
    const open = this.drawer?.slug;
    const { half, at, y } = (open ? CLOSE : ROOM)[beside ? 'beside' : 'stacked'];
    const halfWidth = half * this.camera.aspect;
    let x = HOME_X + halfWidth * (1 - 2 * at);
    if (open && !beside) x = drawerX(open);
    else if (this.focused) {
      // The fronts of the drawers are nearer than the desk, so fewer of them fit in the picture
      const reach = halfWidth / 1.2 - 1.35;
      x = THREE.MathUtils.clamp(x, drawerX(this.focused) - reach, drawerX(this.focused) + reach);
    }

    const blend = this.options.reducedMotion ? 1 : 1 - Math.exp(-dt * 4);
    this.target.x += (x - this.target.x) * blend;
    this.target.y += (y - this.target.y) * blend;
    this.target.z += (half / TAN - this.target.z) * blend;
    const { x: atX, y: atY, z: distance } = this.target;
    this.camera.position.set(atX, atY + distance * 0.2, distance);
    this.camera.lookAt(atX, atY, 0);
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
