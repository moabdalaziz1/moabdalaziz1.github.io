import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import url from '../assets/character/head.glb?url';
import lightUrl from '../assets/character/head-light.glb?url';

const BLINK_ANGLE = 0.78;
/** The smile lifts his heavy lids, so he looks happy and not sleepy. */
const SMILE_LID = 0.24;
const WOW_LID = 0.5;
/** How much of the modelled grin he uses. All of it is too wide for his face. */
const GRIN = 0.45;

/** Only the big shapes cast shadows. Drawing every curl twice would cost more than the rest of him. */
const SHADOWS = new Set(['face', 'hairCap']);

/** His head: expressions, eyes that follow you, and curls with a life of their own. */
export class Head {
  readonly group = new THREE.Group();
  /** 0 = deadpan, 1 = smiling. */
  smile = 0;
  /** 1 = surprised: brows up, round mouth. */
  wow = 0;
  /** With the hood up, the curls are pressed flat and have no room to swing. */
  hooded = false;
  /** Clear glasses, worn with the plaid shirt. */
  readonly glasses: THREE.Object3D | undefined;
  /** Where he looks, in radians. */
  readonly gaze = { yaw: 0, pitch: 0 };

  private curls: THREE.Mesh | undefined;
  private readonly earbud: THREE.Object3D | undefined;
  private clear: THREE.Material | undefined;
  private dark: THREE.Material | undefined;
  private readonly morphs: THREE.Mesh[] = [];
  private readonly eyes: THREE.Object3D[] = [];
  private readonly lids: THREE.Object3D[] = [];
  private readonly uniforms = { swing: { value: new THREE.Vector3() }, twist: { value: 0 } };

  private currentSmile = 0;
  private currentWow = 0;
  private blinkIn = 2;
  private blinking = 0;
  private time = 0;

  // The curls follow a point on a spring that trails behind the head
  private readonly anchor = new THREE.Vector3();
  private readonly trail = new THREE.Vector3();
  private readonly speed = new THREE.Vector3();
  private readonly rotation = new THREE.Quaternion();
  private readonly scale = new THREE.Vector3();
  private readonly offset = new THREE.Vector3();
  private lastYaw = 0;
  private twistSpeed = 0;
  private started = false;

  /** `light` has simpler curls, for phones. */
  static async load(light = false): Promise<Head> {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const { scene } = await loader.loadAsync(light ? lightUrl : url);
    return new Head(scene);
  }

  private constructor(scene: THREE.Object3D) {
    this.group.add(scene);
    scene.traverse((object) => {
      if (/^eye[LR]$/.test(object.name)) this.eyes.push(object);
      if (/^lid[LR]$/.test(object.name)) this.lids.push(object);
      if (!(object instanceof THREE.Mesh)) return;
      object.receiveShadow = !(object.material as THREE.Material).transparent;
      object.castShadow = SHADOWS.has(object.name);
      if (object.morphTargetInfluences?.length) this.morphs.push(object);
      if (object.geometry.hasAttribute('uv')) this.loosen(object);
    });
    this.earbud = scene.getObjectByName('earbudL');
    this.glasses = scene.getObjectByName('glasses');
    if (this.glasses) this.glasses.visible = false;
  }

  /** Puts dark lenses in his glasses (one of them is modelled inside out, so both sides are drawn). Without them he only wears the glasses if they belong to his outfit. */
  shade(dark: boolean, always: boolean) {
    if (!this.glasses) return;
    this.glasses.visible = dark || always;
    const lenses = this.glasses.getObjectByName('glassesLenses');
    if (!(lenses instanceof THREE.Mesh)) return;
    this.clear ??= lenses.material as THREE.Material;
    lenses.material = dark ? (this.dark ??= new THREE.MeshStandardMaterial({ color: '#10181a', roughness: 0.15, side: THREE.DoubleSide })) : this.clear;
  }

  /** Takes one earbud out. */
  set listening(on: boolean) {
    if (this.earbud) this.earbud.visible = !on;
  }

  /** Lets the curls swing: `uv.y` says how loose a point is, `uv.x` gives each curl its own rhythm. */
  private loosen(curls: THREE.Mesh) {
    const material = (curls.material as THREE.MeshStandardMaterial).clone();
    material.onBeforeCompile = (shader) => {
      shader.uniforms.swing = this.uniforms.swing;
      shader.uniforms.twist = this.uniforms.twist;
      shader.vertexShader = `uniform vec3 swing;\nuniform float twist;\n${shader.vertexShader}`.replace(
        '#include <begin_vertex>',
        /* glsl */ `#include <begin_vertex>
        float loose = uv.y * uv.y * (0.75 + 0.5 * uv.x);
        transformed += swing * loose + vec3(position.z, 0.0, -position.x) * twist * loose;`,
      );
      // three.js only declares uv when a texture needs it
      if (!/#define USE_UV/.test(shader.vertexShader)) {
        shader.vertexShader = `#define USE_UV\n${shader.vertexShader}`;
        shader.fragmentShader = `#define USE_UV\n${shader.fragmentShader}`;
      }
    };
    curls.material = material;
    this.curls = curls;
  }

  /** `closed` keeps the eyes shut, for sleeping or hitting something hard. */
  update(dt: number, closed = 0) {
    this.time += dt;
    const blend = 1 - Math.exp(-dt * 11);
    this.currentSmile += (this.smile - this.currentSmile) * blend;
    this.currentWow += (this.wow - this.currentWow) * (1 - Math.exp(-dt * 24));
    for (const { morphTargetInfluences } of this.morphs) {
      morphTargetInfluences![0] = GRIN * this.currentSmile * (1 - this.currentWow);
      morphTargetInfluences![1] = this.currentWow;
    }

    this.blinkIn -= dt;
    if (this.blinkIn < 0) {
      this.blinking = 1;
      this.blinkIn = 1.8 + Math.random() * 3.5;
    }
    this.blinking = Math.max(0, this.blinking - dt * 6);
    const lid = Math.max(closed, Math.sin(this.blinking * Math.PI));
    for (const pivot of this.lids) {
      pivot.rotation.x = lid * BLINK_ANGLE - (1 - lid) * (this.currentSmile * SMILE_LID * (1 - this.currentWow) + this.currentWow * WOW_LID);
    }
    for (const eye of this.eyes) eye.rotation.set(this.gaze.pitch, this.gaze.yaw, 0);

    this.curls?.scale.setScalar(this.hooded ? 0.93 : 1);
    this.swingCurls(dt);
  }

  private swingCurls(dt: number) {
    if (dt <= 0) return;
    this.group.updateWorldMatrix(true, false);
    // A point near the crown, so tilting the head moves the curls too
    this.anchor.set(0, 0.9, 0).applyMatrix4(this.group.matrixWorld);
    this.group.matrixWorld.decompose(this.offset, this.rotation, this.scale);
    const yaw = Math.atan2(
      2 * (this.rotation.w * this.rotation.y + this.rotation.x * this.rotation.z),
      1 - 2 * (this.rotation.y ** 2 + this.rotation.x ** 2),
    );
    if (!this.started) {
      this.trail.copy(this.anchor);
      this.lastYaw = yaw;
      this.started = true;
    }

    const steps = Math.ceil(dt / 0.008);
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.offset.subVectors(this.anchor, this.trail);
      this.speed.addScaledVector(this.offset, 420 * h).multiplyScalar(Math.exp(-13 * h));
      this.trail.addScaledVector(this.speed, h);
    }
    this.offset.subVectors(this.trail, this.anchor).divideScalar(this.scale.x).clampLength(0, 0.34);
    if (this.offset.lengthSq() >= 0.115) {
      // Never let the spring fall far behind on a fast throw
      this.trail.copy(this.offset).multiplyScalar(this.scale.x).add(this.anchor);
    }
    this.uniforms.swing.value.copy(this.offset.applyQuaternion(this.rotation.invert())).multiplyScalar(this.hooded ? 0.15 : 1);

    let turn = yaw - this.lastYaw;
    if (turn > Math.PI) turn -= 2 * Math.PI;
    if (turn < -Math.PI) turn += 2 * Math.PI;
    this.lastYaw = yaw;
    const { twist } = this.uniforms;
    twist.value = THREE.MathUtils.clamp(twist.value - turn, -0.5, 0.5);
    this.twistSpeed = (this.twistSpeed - twist.value * 380 * dt) * Math.exp(-9 * dt);
    twist.value += this.twistSpeed * dt;
  }
}
