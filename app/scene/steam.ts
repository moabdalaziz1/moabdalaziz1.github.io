import * as THREE from 'three';

const SIZE = { width: 1.1, height: 1.75 };

const vertexShader = /* glsl */ `
varying vec2 at;
void main() {
  at = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/** Three wisps that sway more, get wider and thin out the higher they are. */
const fragmentShader = /* glsl */ `
uniform float time;
uniform float strength;
varying vec2 at;

float wisp(float start, float phase, float speed) {
  float t = time * speed;
  float sway = sin(at.y * 5.0 - t + phase) * 0.13 + sin(at.y * 9.0 - t * 1.6 + phase * 2.3) * 0.05;
  float middle = start + sway * at.y;
  float width = mix(0.035, 0.12, at.y);
  float line = exp(-pow((at.x - middle) / width, 2.0));
  // Rises in puffs, so it never looks like a ribbon
  return line * (0.65 + 0.35 * sin(at.y * 7.0 - t * 2.2 + phase * 1.7));
}

void main() {
  float smoke = wisp(0.36, 0.0, 1.0) + wisp(0.52, 2.1, 1.25) + wisp(0.65, 4.4, 0.85);
  float fade = smoothstep(0.0, 0.1, at.y) * pow(1.0 - at.y, 1.3) * smoothstep(0.0, 0.12, at.x) * smoothstep(1.0, 0.88, at.x);
  gl_FragColor = vec4(1.0, 0.985, 0.95, min(smoke, 1.0) * fade * strength);
  #include <colorspace_fragment>
}`;

/** The steam above a cup. It's always fresh. The origin is where it starts. */
export class Steam {
  readonly group = new THREE.Group();
  private readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

  constructor() {
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { time: { value: 4 }, strength: { value: 1 } },
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(SIZE.width, SIZE.height), material);
    this.mesh.position.y = SIZE.height / 2;
    this.group.add(this.mesh);
  }

  setTheme(dark: boolean) {
    this.mesh.material.uniforms.strength.value = dark ? 0.6 : 1;
  }

  update(dt: number) {
    this.mesh.material.uniforms.time.value += dt;
  }
}
