import * as THREE from 'three';
import { Head } from './head';

/** Local tool: the head alone, to spin and judge the likeness. Not part of the site. */
export class HeadViewer {
  head: Head | null = null;
  /** Follow the pointer with his eyes and head. */
  follow = true;
  asleep = false;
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
    Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 });
    const rim = new THREE.DirectionalLight('#ffd9a8', 1.4);
    rim.position.set(3, 2, -4);
    scene.add(sun, rim, new THREE.HemisphereLight('#f4fbff', '#c9a98a', 2.3), pivot);
    camera.position.set(0, 0.15, 7.6);
    camera.lookAt(0, 0, 0);

    Head.load().then((head) => {
      if (this.abort.signal.aborted) return;
      this.head = head;
      pivot.add(head.group);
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
      camera.position.z = 7.6 * Math.max(1, 1 / camera.aspect);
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
      pivot.rotation.set(turn.pitch, turn.yaw, 0);
      renderer.render(scene, camera);
    };
    this.frame = requestAnimationFrame(tick);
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
