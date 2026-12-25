import type * as THREE from 'three';

/** Lets the page scroll and paint. */
export const breathe = () => new Promise<void>((done) => setTimeout(done));

/**
 * Gets a scene ready to draw, in small pieces: its shaders are compiled next to the page instead of in the middle of the
 * first frames, also those of things that show up later, and its textures go to the graphics card one by one. Without
 * this a phone stands still for seconds.
 */
export async function warmUp(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, cancelled: () => boolean) {
  const textures = new Set<THREE.Texture>();
  for (const child of scene.children) {
    if ('isLight' in child) continue;
    renderer.compile(child, camera, scene);
    child.traverse((object) => {
      const { material } = object as THREE.Mesh<THREE.BufferGeometry, THREE.Material | THREE.Material[]>;
      for (const one of material ? [material].flat() : []) {
        for (const value of Object.values(one)) if (value?.isTexture && value.image && !value.isRenderTargetTexture) textures.add(value);
      }
    });
    await breathe();
    if (cancelled()) return;
  }
  for (const texture of textures) {
    renderer.initTexture(texture);
    await breathe();
    if (cancelled()) return;
  }
  await renderer.compileAsync(scene, camera);
}
