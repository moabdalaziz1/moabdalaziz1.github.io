import * as THREE from 'three';
import { LAPTOP } from './world';

const SIZE = { width: LAPTOP.right - LAPTOP.left - 0.16, height: 1.98 };
const ASPECT = SIZE.width / SIZE.height;
const PIXELS = 640;
/** What the laptop films: half the height of its picture, and its middle. The laptop itself is near the middle. */
const FILM = { half: 4.5, x: 1, y: 2.5, distance: 17 };

/** His laptop. It shows this very room, live, with a laptop in it that shows the room again, and so on. */
export class Screen {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(Math.atan(FILM.half / FILM.distance)) * 2, ASPECT, 0.1, 80);
  /** Two pictures: one is on the screen while the next one is drawn, which is what makes the laptop in the laptop work. */
  private readonly films = [0, 1].map(() => {
    const film = new THREE.WebGLRenderTarget(PIXELS, Math.round(PIXELS / ASPECT), {
      samples: 4,
      colorSpace: THREE.SRGBColorSpace,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    film.texture.anisotropy = 4;
    return film;
  });
  private next = 0;
  private wait = 0;

  constructor() {
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(SIZE.width, SIZE.height), new THREE.MeshBasicMaterial());
    // On the lid that Room.addLaptop builds
    this.mesh.position.set((LAPTOP.left + LAPTOP.right) / 2, 0.13, -1.12);
    this.mesh.rotation.x = -0.18;
    this.mesh.translateY(1.08).translateZ(0.005);
    this.camera.position.set(FILM.x, FILM.y + FILM.distance * 0.2, FILM.distance);
    this.camera.lookAt(FILM.x, FILM.y, 0);
  }

  /**
   * Draws what is on the screen. `rate` is how many pictures of the room it films per second; with 0 the last one stays.
   * Call it before the room itself is drawn.
   */
  update(dt: number, renderer: THREE.WebGLRenderer, scene: THREE.Scene, rate: number) {
    const { material } = this.mesh;
    this.wait -= dt;
    if (material.map && (!rate || this.wait > 0)) return;
    this.wait = rate ? Math.max(this.wait, -1 / rate) + 1 / rate : 0;
    const film = this.films[(this.next = 1 - this.next)];
    // The laptop inside the laptop shows the picture before this one
    if (!material.map) {
      material.map = this.films[1 - this.next].texture;
      // Having a map or not is another shader
      material.needsUpdate = true;
    }
    const { autoUpdate } = renderer.shadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(film);
    renderer.render(scene, this.camera);
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = autoUpdate;
    material.map = film.texture;
  }

  dispose() {
    for (const film of this.films) film.dispose();
  }
}
