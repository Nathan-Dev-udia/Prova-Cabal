import * as THREE from 'three';
import type { CaseObjectKind } from '../caseTypes';

/** 'hold': o objeto flutua na frente da câmera. 'focus': a câmera vai até o objeto. */
export type InspectionView = 'hold' | 'focus';

type Vec3 = [number, number, number];

/** Enquadramento de um objeto fixo, em coordenadas locais do grupo dele. */
interface FocusShot {
  position: Vec3;
  target: Vec3;
  /** Ponto de passagem da câmera (ex.: descer por cima da cadeira ao sentar). */
  via?: Vec3;
  fov: number;
  duration: number;
  /** Interface encaixada no objeto: a câmera não pode girar nem ceder espaço ao painel. */
  isAligned?: boolean;
}

/**
 * Os enquadramentos do PC e do alarme precisam bater com o tamanho da tela em PcModal e AlarmModal:
 * a altura visível na distância da tela é 2 * distância * tan(fov / 2).
 */
const FOCUS_SHOTS: Partial<Record<CaseObjectKind, FocusShot>> = {
  pc: { position: [-0.22, 0.97, 0.676], target: [-0.22, 0.97, 0.078], via: [-0.22, 1.62, 0.8], fov: 40, duration: 1.3, isAligned: true },
  warrant_desk: { position: [0.35, 1.25, 1.0], target: [0.35, 0.76, 0.05], via: [0.35, 1.62, 1.3], fov: 55, duration: 1.1, isAligned: true },
  alarm: { position: [0, 1.52, 0.68], target: [0, 1.52, 0.09], fov: 40, duration: 0.8, isAligned: true },
  cctv: { position: [0.1, 0.92, 1.08], target: [0.1, 0.9, 0.022], fov: 44, duration: 0.85, isAligned: true },
  painting: { position: [0, 1.6, 1.0], target: [0, 1.6, 0], fov: 50, duration: 0.8 },
  window: { position: [0.1, 1.6, 1.15], target: [0.1, 1.05, -0.9], fov: 62, duration: 0.9 },
  safe: { position: [0.1, 1.2, 1.5], target: [0, 0.6, 0], fov: 52, duration: 0.9 },
};

const BASE_FOV = 72;
const HOLD_FOV = 50;
const HOLD_DURATION = 0.7;
/** Fração da largura da tela que o objeto se desloca para a esquerda, abrindo espaço ao painel. */
const PANEL_SHIFT = 0.13;
const PANEL_YAW = -0.15;
const DRAG_SPEED = 0.009;
const LOOK_SPEED = 0.0018;
const MAX_LOOK_YAW = 0.55;
const MAX_LOOK_PITCH = 0.4;

const X_AXIS = new THREE.Vector3(1, 0, 0);
const Y_AXIS = new THREE.Vector3(0, 1, 0);

const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));

/** Orientação do objeto de mão virado para quem olha (definida em interiorObjects). */
export interface HoldSpec {
  tiltX: number;
  turnY: number;
}

interface HeldItem {
  source: THREE.Object3D;
  pivot: THREE.Group;
  startPosition: THREE.Vector3;
  startQuaternion: THREE.Quaternion;
  baseQuaternion: THREE.Quaternion;
  userQuaternion: THREE.Quaternion;
  radius: number;
}

/**
 * Anima a câmera e o objeto durante um exame. O objeto de mão é um clone desenhado numa
 * cena própria, por cima do cômodo: não atravessa paredes e tem luz mesmo à noite.
 */
export class Inspection {
  /** Cena do objeto de mão; null quando nada está sendo segurado. */
  public get overlay(): THREE.Scene | null {
    return this.held ? this.heldScene : null;
  }

  public get isActive(): boolean {
    return this.duration > 0;
  }

  private readonly heldScene = new THREE.Scene();
  private readonly keyLight = new THREE.DirectionalLight('#fff4e0', 2.1);
  private readonly dimmer: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

  private held: HeldItem | null = null;
  private shot: FocusShot | null = null;
  private readonly goalPosition = new THREE.Vector3();
  private readonly viaPosition = new THREE.Vector3();
  private readonly goalQuaternion = new THREE.Quaternion();

  private duration = 0;
  private progress = 0;
  private isLeaving = false;
  private zoom = 1;
  private lookYaw = 0;
  private lookPitch = 0;
  private time = 0;
  private onArrive: ((photoCenterX: number) => void) | null = null;

  constructor(private readonly camera: THREE.PerspectiveCamera) {
    this.heldScene.add(new THREE.HemisphereLight('#dfe6f2', '#4a4038', 1.5), this.keyLight, this.keyLight.target);
    this.dimmer = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 20),
      new THREE.MeshBasicMaterial({ color: '#05070a', transparent: true, opacity: 0, depthWrite: false })
    );
    this.dimmer.renderOrder = -1;
    this.heldScene.add(this.dimmer);
  }

  /** Começa o exame. `onArrive` roda no primeiro frame com a animação completa. */
  public begin(
    kind: CaseObjectKind,
    group: THREE.Group,
    eye: THREE.Vector3,
    onArrive: (photoCenterX: number) => void
  ): InspectionView {
    this.clear();
    this.onArrive = onArrive;
    group.updateMatrixWorld(true);

    const source = group.children.find((child) => child.userData.hold);
    if (source) {
      this.duration = HOLD_DURATION;
      this.held = this.pickUp(source);
    } else {
      const shot = FOCUS_SHOTS[kind] ?? null;
      this.shot = shot;
      this.duration = shot?.duration ?? 0.9;
      const target = new THREE.Vector3();
      if (shot) {
        this.goalPosition.set(...shot.position).applyMatrix4(group.matrixWorld);
        target.set(...shot.target).applyMatrix4(group.matrixWorld);
      } else {
        // Objeto no chão: agacha do lado em que o detetive está
        new THREE.Box3().setFromObject(group).getCenter(target);
        const side = new THREE.Vector3(eye.x - target.x, 0, eye.z - target.z).normalize();
        this.goalPosition.copy(target).addScaledVector(side, 1.1).setY(1.2);
      }
      if (shot?.via) this.viaPosition.set(...shot.via).applyMatrix4(group.matrixWorld);
      else this.viaPosition.lerpVectors(eye, this.goalPosition, 0.5);
      this.goalQuaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(this.goalPosition, target, Y_AXIS));
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) this.duration = 0.01;
    return this.held ? 'hold' : 'focus';
  }

  /** Devolve o objeto e a câmera ao lugar, a partir de onde a animação estiver. */
  public end(): void {
    this.isLeaving = true;
    this.onArrive = null;
  }

  public drag(dx: number, dy: number): void {
    if (this.isLeaving) return;
    if (this.held) {
      const turn = new THREE.Quaternion().setFromAxisAngle(Y_AXIS, dx * DRAG_SPEED);
      turn.multiply(new THREE.Quaternion().setFromAxisAngle(X_AXIS, dy * DRAG_SPEED));
      this.held.userQuaternion.premultiply(turn).normalize();
    } else if (!this.shot?.isAligned) {
      this.lookYaw = clamp(this.lookYaw + dx * LOOK_SPEED, -MAX_LOOK_YAW, MAX_LOOK_YAW);
      this.lookPitch = clamp(this.lookPitch + dy * LOOK_SPEED, -MAX_LOOK_PITCH, MAX_LOOK_PITCH);
    }
  }

  public zoomBy(deltaY: number): void {
    if (this.isLeaving || this.shot?.isAligned) return;
    this.zoom = clamp(this.zoom * (deltaY > 0 ? 1.1 : 0.9), 0.5, 1.4);
  }

  /** Posiciona câmera e objeto neste frame. `rest` é a pose normal do jogador. */
  public update(deltaTime: number, restPosition: THREE.Vector3, restQuaternion: THREE.Quaternion): void {
    this.time += deltaTime;
    const direction = this.isLeaving ? -1.35 : 1;
    this.progress = clamp(this.progress + (direction * deltaTime) / this.duration, 0, 1);
    const p = easeInOut(this.progress);

    if (this.held) this.updateHeld(this.held, p, restPosition, restQuaternion);
    else this.updateFocus(p, restPosition, restQuaternion);

    if (this.isLeaving && this.progress === 0) {
      this.clear();
      this.setFov(BASE_FOV);
    }
  }

  /** Chamar logo após o render: só aqui o frame da foto existe. */
  public afterRender(): void {
    if (this.progress < 1 || !this.onArrive) return;
    const callback = this.onArrive;
    this.onArrive = null;
    callback(this.shot?.isAligned ? 0.5 : 0.5 - PANEL_SHIFT);
  }

  public dispose(): void {
    this.clear();
    this.dimmer.geometry.dispose();
    this.dimmer.material.dispose();
  }

  private clear(): void {
    if (this.held) {
      // O clone divide geometria e materiais com o original: só sai da cena
      this.heldScene.remove(this.held.pivot);
      this.held.source.visible = true;
    }
    this.held = null;
    this.shot = null;
    this.onArrive = null;
    this.duration = 0;
    this.progress = 0;
    this.isLeaving = false;
    this.zoom = 1;
    this.lookYaw = 0;
    this.lookPitch = 0;
  }

  private setFov(fov: number): void {
    if (this.camera.fov === fov) return;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }

  private pickUp(source: THREE.Object3D): HeldItem {
    const bounds = new THREE.Box3().setFromObject(source);
    const center = bounds.getCenter(new THREE.Vector3());
    const quaternion = source.getWorldQuaternion(new THREE.Quaternion());

    // O pivô fica no centro do objeto, para girar em torno dele mesmo
    const pivot = new THREE.Group();
    const clone = source.clone(true);
    clone.position
      .copy(source.getWorldPosition(new THREE.Vector3()))
      .sub(center)
      .applyQuaternion(quaternion.clone().invert());
    clone.quaternion.identity();
    source.getWorldScale(clone.scale);
    pivot.add(clone);
    this.heldScene.add(pivot);
    source.visible = false;

    const spec = source.userData.hold as HoldSpec;
    return {
      source,
      pivot,
      startPosition: center,
      startQuaternion: quaternion,
      baseQuaternion: new THREE.Quaternion().setFromEuler(new THREE.Euler(spec.tiltX, spec.turnY, 0, 'XYZ')),
      userQuaternion: new THREE.Quaternion(),
      radius: bounds.getSize(new THREE.Vector3()).length() / 2,
    };
  }

  private updateHeld(held: HeldItem, p: number, restPosition: THREE.Vector3, restQuaternion: THREE.Quaternion): void {
    const camera = this.camera;
    camera.position.copy(restPosition);
    camera.quaternion.copy(restQuaternion);
    this.setFov(THREE.MathUtils.lerp(BASE_FOV, HOLD_FOV, p));

    const halfTan = Math.tan(THREE.MathUtils.degToRad(HOLD_FOV / 2));
    const distance = Math.max(0.2, (held.radius / (halfTan * 0.72)) * this.zoom);
    const shiftX = -2 * distance * halfTan * camera.aspect * PANEL_SHIFT;
    const bob = Math.sin(this.time * 1.6) * held.radius * 0.03;
    const goal = new THREE.Vector3(shiftX, bob, -distance).applyQuaternion(restQuaternion).add(restPosition);
    const goalQuaternion = restQuaternion.clone().multiply(held.userQuaternion).multiply(held.baseQuaternion);
    held.pivot.position.lerpVectors(held.startPosition, goal, p);
    held.pivot.quaternion.slerpQuaternions(held.startQuaternion, goalQuaternion, p);

    this.keyLight.position.set(-0.8, 1.2, 0.6).applyQuaternion(restQuaternion).add(restPosition);
    this.keyLight.target.position.copy(goal);
    this.dimmer.position.set(0, 0, -5).applyQuaternion(restQuaternion).add(restPosition);
    this.dimmer.quaternion.copy(restQuaternion);
    this.dimmer.material.opacity = p * 0.6;
  }

  private updateFocus(p: number, restPosition: THREE.Vector3, restQuaternion: THREE.Quaternion): void {
    const camera = this.camera;
    const q = 1 - p;
    camera.position
      .copy(restPosition)
      .multiplyScalar(q * q)
      .addScaledVector(this.viaPosition, 2 * q * p)
      .addScaledVector(this.goalPosition, p * p);

    const yaw = this.lookYaw + (this.shot?.isAligned ? 0 : PANEL_YAW);
    const goal = new THREE.Quaternion()
      .setFromAxisAngle(Y_AXIS, yaw)
      .multiply(this.goalQuaternion)
      .multiply(new THREE.Quaternion().setFromAxisAngle(X_AXIS, this.lookPitch));
    camera.quaternion.slerpQuaternions(restQuaternion, goal, p);
    this.setFov(THREE.MathUtils.lerp(BASE_FOV, (this.shot?.fov ?? 58) * this.zoom, p));
  }
}
