import * as THREE from 'three';
import { Body, type Outfit } from './body';
import { HEAD_HEIGHT, HEAD_SCALE } from './doll';
import { Head } from './head';
import { STANDING, type Pose } from './ragdoll';

/** The phone under his arm like a surfboard: the arm goes over it. */
const CARRYING: Pose = { ...STANDING, elbowL: { x: -0.385, y: 0.66 }, handL: { x: -0.4, y: 0.44 } };

/** Local tool: him alone, to spin and judge the likeness. Not part of the site. */
export class HeadViewer {
  head: Head | null = null;
  /** Follow the pointer with his eyes and head. */
  follow = true;
  asleep = false;
  /** Show the whole body, or only the face. */
  full = true;
  private body: Body | null = null;
  private readonly pose: Pose = structuredClone(STANDING);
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
      pivot.add(head.group);
      this.wear(body);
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
      const { head } = this;
      if (head) {
        const watching = this.follow && !dragging && !this.asleep && Math.abs(Math.sin(turn.yaw / 2)) < 0.4;
        const yaw = watching ? this.pointer.x : 0;
        const pitch = watching ? this.pointer.y : 0;
        head.gaze.yaw += (yaw * 0.8 - head.gaze.yaw) * blend;
        head.gaze.pitch += (pitch * 0.5 - head.gaze.pitch) * blend;
        const slow = 1 - Math.exp(-dt * 5);
        head.group.rotation.y += (yaw * 0.7 - head.group.rotation.y) * slow;
        head.group.rotation.x += ((this.asleep ? 0.3 : pitch * 0.35) - head.group.rotation.x) * slow;
        head.update(dt, this.asleep ? 1 : 0);
      }
      if (this.body) this.move(this.body, dt);
      this.zoom += (Number(this.full) - this.zoom) * (1 - Math.exp(-dt * 6));
      camera.position.y = THREE.MathUtils.lerp(0.1, -1.05, this.zoom);
      camera.position.z = THREE.MathUtils.lerp(7.6, 14.5, this.zoom) * Math.max(1, 0.8 / camera.aspect);
      camera.lookAt(0, THREE.MathUtils.lerp(0, -1.3, this.zoom), 0);
      pivot.rotation.set(turn.pitch, turn.yaw, 0);
      renderer.render(scene, camera);
    };
    this.frame = requestAnimationFrame(tick);
  }

  private move(body: Body, dt: number) {
    const target = body.phone.visible ? CARRYING : STANDING;
    const blend = 1 - Math.exp(-dt * 9);
    for (const joint of ['elbowL', 'handL'] as const) {
      this.pose[joint].x += (target[joint].x - this.pose[joint].x) * blend;
      this.pose[joint].y += (target[joint].y - this.pose[joint].y) * blend;
    }
    body.update(this.pose);
  }

  private wear(body: Body) {
    const phone = this.body?.phone.visible ?? false;
    this.body?.dispose();
    this.body = body;
    // The head sits at the center, at its own size
    body.group.scale.setScalar(1 / HEAD_SCALE);
    body.group.position.y = -HEAD_HEIGHT / HEAD_SCALE;
    body.phone.position.set(-0.27, 0.36, 0.02);
    body.phone.rotation.set(0, -Math.PI / 2, Math.PI / 2, 'YXZ');
    body.phone.visible = phone;
    if (this.head?.glasses) this.head.glasses.visible = body.outfit === 'plaid';
    this.pivot.add(body.group);
  }

  async dress(outfit: Outfit) {
    this.outfit = outfit;
    const body = await Body.load(outfit).catch(() => null);
    if (!body) return;
    if (this.abort.signal.aborted || !this.head || this.outfit !== outfit) body.dispose();
    else this.wear(body);
  }

  carry(phone: boolean) {
    if (this.body) this.body.phone.visible = phone;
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
