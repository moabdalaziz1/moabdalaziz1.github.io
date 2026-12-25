import * as THREE from 'three';
import { LAPTOP } from './world';

const SIZE = { width: LAPTOP.right - LAPTOP.left - 0.16, height: 1.98 };
const ASPECT = SIZE.width / SIZE.height;
/** What the laptop films: half the height of its picture, and its middle. The laptop itself is near the middle. */
const FILM = { half: 4.5, x: 1, y: 2.5, distance: 17 };

/** The film already has the colors of a finished picture, so they go on the screen as they are. */
const vertexShader = /* glsl */ `
varying vec2 at;
void main() {
  at = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const fragmentShader = /* glsl */ `
uniform sampler2D film;
varying vec2 at;
void main() {
  gl_FragColor = vec4(texture2D(film, at).rgb, 1.0);
}`;

/** His laptop. It shows this very room, live, with a laptop in it that shows the room again, and so on. */
export class Screen {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(Math.atan(FILM.half / FILM.distance)) * 2, ASPECT, 0.1, 80);
  /** Two pictures: one is on the screen while the next one is drawn, which is what makes the laptop in the laptop work. */
  private readonly films: THREE.WebGLRenderTarget[];
  private filmed = false;
  private next = 0;
  private wait = 0;

  /** `pixels` is how wide the film is. */
  constructor(pixels: number) {
    this.films = [0, 1].map(() => {
      const film = new THREE.WebGLRenderTarget(pixels, Math.round(pixels / ASPECT), {
        samples: 4,
        colorSpace: THREE.SRGBColorSpace,
        // Plain numbers: the shaders have already turned the light into colors
        internalFormat: 'RGBA8',
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
      });
      film.texture.anisotropy = 4;
      // Makes three.js finish the colors in the shader, as it does for the page. Otherwise every material needs a second
      // shader for the film, and changes between the two in every frame.
      return Object.assign(film, { isXRRenderTarget: true });
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(SIZE.width, SIZE.height), new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { film: { value: this.films[1].texture } } }));
    // On the lid that Room.addLaptop builds
    this.mesh.position.set((LAPTOP.left + LAPTOP.right) / 2, 0.13, -1.12);
    this.mesh.rotation.x = -0.18;
    this.mesh.translateY(1.08).translateZ(0.005);
    this.camera.position.set(FILM.x, FILM.y + FILM.distance * 0.2, FILM.distance);
    this.camera.lookAt(FILM.x, FILM.y, 0);
  }

  /**
   * Draws what is on the screen. `rate` is how many pictures of the room it films per second; with 0 the last one stays.
   * Call it before the room itself is drawn. True if it did film something.
   */
  update(dt: number, renderer: THREE.WebGLRenderer, scene: THREE.Scene, rate: number) {
    this.wait -= dt;
    if (this.filmed && (!rate || this.wait > 0)) return false;
    this.wait = rate ? Math.max(this.wait, -1 / rate) + 1 / rate : 0;
    const film = this.films[(this.next = 1 - this.next)];
    this.filmed = true;
    const { autoUpdate } = renderer.shadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(film);
    renderer.render(scene, this.camera);
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = autoUpdate;
    // Until now it showed the picture before this one, which is the laptop inside the laptop
    this.mesh.material.uniforms.film.value = film.texture;
    return true;
  }

  dispose() {
    for (const film of this.films) film.dispose();
  }
}
