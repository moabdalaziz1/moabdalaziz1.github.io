import * as THREE from 'three';
import { Body, type Outfit } from './body';
import { Doll, HEAD_HEIGHT, HEAD_SCALE } from './doll';
import { Head } from './head';
import { Performer, type Move } from './moves';

/** The phone under his arm like a surfboard: the arm goes over it. */
const CARRYING = { elbowL: { x: -0.385, y: 0.66 }, handL: { x: -0.4, y: 0.44 } };

/** Local tool: him alone, to spin and judge the likeness. Not part of the site. */
export class HeadViewer {
  head: Head | null = null;
  /** Follow the pointer with his eyes and head. */
  follow = true;
  smile = false;
  readonly performer = new Performer();
  /** Show the whole body, or only the face. */
  full = true;
  private body: Body | null = null;
  private readonly doll = new Doll();
  private readonly look = { yaw: 0, pitch: 0 };
  private phone = false;
  private carrying = 0;
  private zoom = 1;
  private outfit: Outfit = 'hoodie';
  private readonly renderer = new THREE.WebGLRenderer({ antialias: true });
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
  private readonly pivot = new THREE.Group();
  private readonly turn = { yaw: 0, pitch: 0, toYaw: 0, toPitch: 0 };
  private readonly pointer = { x: 0, y: 0 };
  private readonly abort = new AbortController();
  private readonly observers: { disconnect(): void }[] = [];
  private frame = 0;
  private last = performance.now();
  private hop = 0;

  constructor(container: HTMLElement, onReady: () => void, onError: () => void) {
    const { renderer, scene, camera, pivot } = this;
    renderer.shadowMap.enabled = true;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const canvas = renderer.domElement;
    canvas.style.cssText = 'display:block;cursor:grab;touch-action:pan-y';
    container.append(canvas);

    const sun = new THREE.DirectionalLight('#fff4e0', 2);
    sun.position.set(-2.5, 3, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = 0.02;
    sun.shadow.radius = 6;
    sun.shadow.intensity = 0.6;
    Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 2.5, bottom: -5 });
    const rim = new THREE.DirectionalLight('#ffd9a8', 1.4);
    rim.position.set(3, 2, -4);
    scene.add(sun, rim, new THREE.HemisphereLight('#f4fbff', '#c9a98a', 2.3), pivot);
    camera.position.set(0, 0.15, 7.6);
    camera.lookAt(0, 0, 0);

    Promise.all([Head.load(), Body.load(this.outfit)]).then(([head, body]) => {
      if (this.abort.signal.aborted) return;
      this.head = head;
      this.wear(body);
      pivot.add(this.doll.group);
      onReady();
    }, onError);

    const theme = () => {
      const dark = document.documentElement.classList.contains('dark');
      scene.background = new THREE.Color(dark ? '#1d4a50' : '#a8d6d3');
      sun.intensity = dark ? 1.4 : 2;
    };
    theme();
    const themes = new MutationObserver(theme);
    themes.observe(document.documentElement, { attributeFilter: ['class'] });
    const resize = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = container;
      renderer.setSize(clientWidth, clientHeight);
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
    });
    resize.observe(container);
    this.observers.push(themes, resize);

    const { signal } = this.abort;
    let dragging = false;
    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      canvas.setPointerCapture(e.pointerId);
    }, { signal });
    for (const type of ['pointerup', 'pointercancel'] as const) {
      canvas.addEventListener(type, () => (dragging = false), { signal });
    }
    window.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = THREE.MathUtils.clamp((e.clientX - rect.left - rect.width / 2) / rect.width, -0.7, 0.7);
      this.pointer.y = THREE.MathUtils.clamp((e.clientY - rect.top - rect.height / 2) / rect.height, -0.7, 0.7);
      if (!dragging) return;
      this.turn.toYaw += e.movementX * 0.011;
      this.turn.toPitch = THREE.MathUtils.clamp(this.turn.toPitch + e.movementY * 0.008, -0.6, 0.6);
    }, { signal });

    const tick = (now: number) => {
      this.frame = requestAnimationFrame(tick);
      const dt = Math.min((now - this.last) / 1000, 0.05);
      this.last = now;
      const { turn } = this;
      const blend = 1 - Math.exp(-dt * 14);
      turn.yaw += (turn.toYaw - turn.yaw) * blend;
      turn.pitch += (turn.toPitch - turn.pitch) * blend;
      this.hop = Math.max(0, this.hop - dt * 1.9);
      pivot.position.y = Math.abs(Math.sin(this.hop * Math.PI * 2)) * 0.3 * this.hop;
      const facing = Math.abs(Math.sin(turn.yaw / 2)) < 0.4;
      this.perform(dt, this.follow && !dragging && facing);
      this.zoom += (Number(this.full) - this.zoom) * (1 - Math.exp(-dt * 6));
      camera.position.y = THREE.MathUtils.lerp(0.1, -1.05, this.zoom);
      camera.position.z = THREE.MathUtils.lerp(7.6, 14.5, this.zoom) * Math.max(1, 0.8 / camera.aspect);
      camera.lookAt(0, THREE.MathUtils.lerp(0, -1.3, this.zoom), 0);
      pivot.rotation.set(turn.pitch, turn.yaw, 0);
      renderer.render(scene, camera);
    };
    this.frame = requestAnimationFrame(tick);
  }

  private perform(dt: number, watching: boolean) {
    const { head, body, look, performer } = this;
    if (!head || !body) return;
    const pose = performer.update(dt);
    const { face, gaze } = performer.frame;

    body.phone.visible = this.phone && performer.move === 'idle';
    this.carrying += (Number(body.phone.visible) - this.carrying) * (1 - Math.exp(-dt * 9));
    for (const joint of ['elbowL', 'handL'] as const) {
      const at = pose[joint];
      at.x += (CARRYING[joint].x - at.x) * this.carrying;
      at.y += (CARRYING[joint].y - at.y) * this.carrying;
      at.z = (at.z ?? 0) * (1 - this.carrying);
    }

    // He only follows the pointer when he has nothing better to do
    const attention = watching && performer.move === 'idle' ? 1 : 0;
    const blend = 1 - Math.exp(-dt * 5);
    look.yaw += (this.pointer.x * 0.7 * attention - look.yaw) * blend;
    look.pitch += (this.pointer.y * 0.35 * attention - look.pitch) * blend;
    this.doll.update(pose, null, look, performer.frame);

    head.smile = Math.max(face[0], Number(this.smile));
    head.wow = face[1];
    head.gaze.yaw = look.yaw * 1.1 + gaze[0];
    head.gaze.pitch = look.pitch * 1.4 + gaze[1];
    head.update(dt, face[2]);
  }

  private wear(body: Body) {
    this.body = body;
    // The face stays at the center of the picture, at its own size
    this.doll.group.scale.setScalar(1 / HEAD_SCALE);
    this.doll.group.position.y = -HEAD_HEIGHT / HEAD_SCALE;
    body.phone.position.set(-0.27, 0.36, 0.02);
    body.phone.rotation.set(0, -Math.PI / 2, Math.PI / 2, 'YXZ');
    if (this.head) this.doll.wear(this.head, body);
  }

  async dress(outfit: Outfit) {
    this.outfit = outfit;
    const body = await Body.load(outfit).catch(() => null);
    if (!body) return;
    if (this.abort.signal.aborted || !this.head || this.outfit !== outfit) body.dispose();
    else this.wear(body);
  }

  carry(phone: boolean) {
    this.phone = phone;
    if (phone) this.play('idle');
  }

  play(move: Move) {
    this.performer.play(move);
  }

  face(yaw: number) {
    this.turn.toYaw = yaw;
    this.turn.toPitch = 0;
  }

  bounce() {
    this.hop = 1;
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.abort.abort();
    for (const observer of this.observers) observer.disconnect();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
