import * as THREE from 'three';
import { CHAIR_TOP, type World } from './world';

const KEY_COLUMNS = 13;
const KEY_ROWS = 4;

/** Grey-box version of the room: right sizes and positions, no detail yet. */
export class Room {
  readonly group = new THREE.Group();
  private readonly world: World;
  private readonly chair = new THREE.Group();
  private readonly piston: THREE.Mesh;
  private readonly keys: THREE.InstancedMesh;
  private readonly keyLift = new Float32Array(KEY_COLUMNS * KEY_ROWS);
  private readonly keySpeed = new Float32Array(KEY_COLUMNS * KEY_ROWS);
  private readonly matrix = new THREE.Matrix4();
  private readonly screen: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly banner: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly wall: THREE.MeshStandardMaterial;
  private keysMoving = true;

  constructor(world: World) {
    this.world = world;
    const material = (color: string, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness });
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(x, y, z);
      return mesh;
    };

    this.wall = material('#9fcac7', 1);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), this.wall);
    back.position.set(2, 4, -3.4);
    this.group.add(back);

    const desk = material('#d9d5c8');
    this.group.add(box(16.5, 0.6, 5.4, desk, -3.75, -0.3, -0.6));
    this.group.add(box(0.5, 8, 4.6, desk, 3.9, -4.6, -0.8));

    // Laptop
    const { keyboard, cup } = world;
    const metal = material('#a9b1b0', 0.45);
    const dark = material('#2a3233', 0.6);
    const width = keyboard.right - keyboard.left;
    const middle = (keyboard.left + keyboard.right) / 2;
    this.group.add(box(width, 0.13, 2.3, metal, middle, 0.065, 0));
    this.keys = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.06, 0.2), dark, KEY_COLUMNS * KEY_ROWS);
    this.keys.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.group.add(this.keys);

    const lid = new THREE.Group();
    lid.position.set(middle, 0.13, -1.12);
    lid.rotation.x = -0.18;
    lid.add(box(width, 2.15, 0.09, metal, 0, 1.075, -0.05));
    this.screen = new THREE.Mesh(
      new THREE.PlaneGeometry(width - 0.16, 1.98),
      new THREE.MeshBasicMaterial({ color: '#141c1d' }),
    );
    this.screen.position.set(0, 1.08, 0.005);
    lid.add(this.screen);
    this.banner = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 0.2),
      new THREE.MeshBasicMaterial({ map: liveBanner(), transparent: true }),
    );
    this.banner.position.set(-0.62, 1.9, 0.02);
    this.banner.visible = false;
    lid.add(this.banner);
    this.group.add(lid);

    // Coffee cup
    const mug = material('#e6e2d6', 0.4);
    const cupX = (cup.left + cup.right) / 2;
    const cupRadius = (cup.right - cup.left) / 2;
    const side = new THREE.Mesh(new THREE.CylinderGeometry(cupRadius, cupRadius * 0.86, cup.top, 32, 1, true), mug);
    mug.side = THREE.DoubleSide;
    side.position.set(cupX, cup.top / 2, 0);
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(cupRadius * 0.97, 32), material('#3b2417', 0.3));
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.set(cupX, cup.top - 0.22, 0);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.075, 10, 24), mug);
    handle.position.set(cup.left - 0.08, cup.top * 0.52, 0);
    this.group.add(side, coffee, handle);

    // Medical chair. The group's origin is the top of the seat.
    const { seat } = world;
    const fabric = material('#7f8b8a', 0.95);
    const seatWidth = seat.right - 4.6;
    const seatX = (seat.right + 4.6) / 2;
    this.chair.add(box(seatWidth, 0.5, 4.4, fabric, seatX, -0.25, -0.3));
    this.chair.add(box(0.45, 6.4, 3.8, fabric, seat.right + 0.24, 3.4, -0.3));
    this.chair.add(box(0.5, 0.9, 2.4, dark, seat.right + 0.1, 1.2, -0.3));
    this.group.add(this.chair);
    this.piston = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1, 16), metal);
    this.group.add(this.piston);
    this.piston.position.x = seatX;
    this.piston.position.z = -0.3;

    this.group.traverse((object) => {
      if (object instanceof THREE.Mesh && !(object.material instanceof THREE.MeshBasicMaterial)) {
        object.castShadow = object !== back;
        object.receiveShadow = true;
      }
    });
    this.update(0);
  }

  setTheme(dark: boolean) {
    this.wall.color.set(dark ? '#3d7d8c' : '#a8d6d3');
  }

  setLive(texture: THREE.Texture | null) {
    const { material } = this.screen;
    if (material.map === texture) return;
    material.map = texture;
    material.color.set(texture ? '#ffffff' : '#141c1d');
    material.needsUpdate = true;
    this.banner.visible = texture !== null;
  }

  /** Letters fly up around the place he landed. */
  popKeys(x: number, strength: number) {
    for (let i = 0; i < this.keyLift.length; i++) {
      const distance = Math.hypot(this.keyX(i) - x, this.keyZ(i) * 0.7);
      this.keySpeed[i] = Math.max(0, strength * (1 - distance / 1.6)) * (0.6 + ((i * 37) % 10) / 12);
    }
    this.keysMoving = true;
  }

  update(dt: number) {
    const { seat } = this.world;
    this.chair.position.y = seat.top;
    const bottom = CHAIR_TOP - 5;
    this.piston.scale.y = seat.bottom - bottom;
    this.piston.position.y = (seat.bottom + bottom) / 2;

    if (!this.keysMoving) return;
    this.keysMoving = false;
    for (let i = 0; i < this.keyLift.length; i++) {
      if (this.keyLift[i] > 0 || this.keySpeed[i] > 0) {
        this.keySpeed[i] -= 30 * dt;
        this.keyLift[i] = Math.max(0, this.keyLift[i] + this.keySpeed[i] * dt);
        if (this.keyLift[i] === 0) this.keySpeed[i] = 0;
        this.keysMoving = true;
      }
      this.matrix.makeRotationX(this.keyLift[i] * 2.4);
      this.matrix.setPosition(this.keyX(i), 0.15 + this.keyLift[i], this.keyZ(i));
      this.keys.setMatrixAt(i, this.matrix);
    }
    this.keys.instanceMatrix.needsUpdate = true;
  }

  private keyX(i: number) {
    const { left, right } = this.world.keyboard;
    return (left + right) / 2 + ((i % KEY_COLUMNS) - (KEY_COLUMNS - 1) / 2) * 0.235;
  }

  private keyZ(i: number) {
    return -0.72 + Math.floor(i / KEY_COLUMNS) * 0.25;
  }
}

function liveBanner() {
  const canvas = document.createElement('canvas');
  canvas.width = 680;
  canvas.height = 80;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = '#e5382a';
    context.fillRect(0, 0, 170, 80);
    context.fillStyle = 'rgb(10 20 20 / 0.75)';
    context.fillRect(170, 0, 510, 80);
    context.fillStyle = '#fff';
    context.textBaseline = 'middle';
    context.font = '700 46px system-ui, sans-serif';
    context.fillText('LIVE', 34, 43);
    context.font = '500 36px system-ui, sans-serif';
    context.fillText('1 watching. It’s you.', 200, 43);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
