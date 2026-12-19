import * as THREE from 'three';
import { useGameStore, type TimeOfDay } from '../../store/useGameStore';
import type { CarAudioState } from '../audio/StreetAudio';
import { resolveAxisAABB, resolveOBBvsAABBs } from '../collision';
import type { PixelRenderer } from '../render/PixelRenderer';
import {
  SIDEWALK_HEIGHT,
  getDistrictAt,
  isOnRoad,
  lotBounds,
  type BuildingSpec,
  type SceneData,
} from '../scenes/sceneData';
import { animateWalk, buildDetective, type CharacterRig } from '../street/characters';
import {
  buildPlayerCar,
  buildStreet,
  DEFAULT_PLAYER_CAR_POSE,
  type PlayerCarPose,
  type PlayerCarRig,
  type StreetBuild,
} from '../street/streetBuilder';
import { streetMapState } from '../street/streetMapState';
import type { AABB, Interactable } from '../types';
import { disposeObjectTree, type GameMode, type ModeFrame } from './GameMode';

const WALK_SPEED = 5.0;
const RUN_SPEED = 8.0;
const PLAYER_RADIUS = 0.34;
const CAR_MAX_SPEED = 14.0;
const CAR_MAX_REVERSE = -5.5;
const CAR_ACCEL = 11.0;
const CAR_REVERSE_ACCEL = 7.0;
const CAR_BRAKE_DECEL = 22.0;
const CAR_HANDBRAKE_DECEL = 24.0;
const CAR_COAST_DECEL = 6.0;
const CAR_TURN_RATE = 1.75;
const CAR_STEER_RESPONSE = 7.5;
const CAR_STEER_RETURN = 10.5;
const CAR_HALF_LENGTH = 2.05;
const CAR_HALF_WIDTH = 0.82;
const CAR_INTERACT_RADIUS = 2.7;
const IMPACT_PARTICLE_COUNT = 24;
const TURN_SPEED = 12;
const CAMERA_FOLLOW_SPEED = 6;
/**
 * Câmera vista de cima, inclinada (~52°). Gira em passos de 90° (Z/C);
 * com giro 0, "cima" na tela = norte (-z).
 */
const CAMERA_OFFSET = new THREE.Vector3(0, 17, 13);
const CAMERA_TURN_SPEED = 7;
const CHASE_DISTANCE = 8.5;
const CHASE_HEIGHT = 4.2;
const CHASE_TURN_SPEED = 7.0;
const CHASE_CAM_LERP = 10.5;
const MIN_ZOOM = 0.6;
const MAX_ZOOM = 1.6;
const SIREN_INTERVAL = 0.28;
const RAIN_DROPS = 700;
/** Folga em volta do lote ao testar se ele tapa o jogador. */
const FADE_MARGIN = 0.6;
const FADED_OPACITY = 0.2;
const FADE_SPEED = 8;
const RAIN_AREA = { x: 34, y: 14, z: 26 };

interface StreetLook {
  ambient: number;
  ambientColor: string;
  sun: number;
  sunColor: string;
  sunDir: THREE.Vector3;
  lamps: number;
  windows: number;
  sirens: number;
  background: string;
  fogNear: number;
  fogFar: number;
  rainOpacity: number;
}

const STREET_LOOKS: Record<TimeOfDay, StreetLook> = {
  day: {
    ambient: 1.1, ambientColor: '#cfd8e3', sun: 1.8, sunColor: '#fff1d6',
    sunDir: new THREE.Vector3(-6, 14, 8), lamps: 0, windows: 0, sirens: 6,
    background: '#8fa5ba', fogNear: 30, fogFar: 70, rainOpacity: 0.18,
  },
  dusk: {
    ambient: 0.45, ambientColor: '#8a84a6', sun: 0.9, sunColor: '#ff9e63',
    sunDir: new THREE.Vector3(-14, 6, 4), lamps: 22, windows: 0.8, sirens: 9,
    background: '#2f2a42', fogNear: 28, fogFar: 65, rainOpacity: 0.38,
  },
  night: {
    ambient: 0.42, ambientColor: '#6d88ba', sun: 0.78, sunColor: '#a3bff5',
    sunDir: new THREE.Vector3(6, 14, -4), lamps: 38, windows: 1.3, sirens: 16,
    background: '#0d1524', fogNear: 30, fogFar: 68, rainOpacity: 0.5,
  },
};

interface ImpactParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

/** Rua em 3D vista de cima (estilo The Precinct): andar a pé, entrar nos locais. */
export class StreetMode implements GameMode {
  public readonly usesPointerLock = false;

  private readonly pixelRenderer: PixelRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly street: StreetBuild;
  private readonly player: CharacterRig;
  private readonly car: PlayerCarRig;
  private readonly flashlight: THREE.SpotLight;
  private readonly ambient: THREE.AmbientLight;
  private readonly sun: THREE.DirectionalLight;
  private readonly rain: THREE.LineSegments;
  private readonly rainPositions: Float32Array;
  private readonly doorMarkers = new Map<string, THREE.Mesh>();

  private readonly obstacles: AABB[];
  private readonly carObstacle: AABB = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };
  private readonly onFootObstacles: AABB[];
  private readonly worldBounds: AABB;
  private readonly interactables: Interactable[];

  private appliedTimeOfDay: TimeOfDay | null = null;
  private baseLampIntensity = 0;
  private focused: Interactable | null = null;
  private x: number;
  private z: number;
  private facing = Math.PI;
  private walkPhase = 0;
  private walkAmount = 0;
  private isDriving = false;
  private carX: number;
  private carZ: number;
  private carHeading: number;
  private carSpeed = 0;
  private carSteer = 0;
  private carPitch = 0;
  private carRoll = 0;
  private carJolt = 0;
  private impactCooldown = 0;
  private shakeTime = 0;
  private shakeIntensity = 0;
  private audioCtx: AudioContext | null = null;
  private isAccelerating = false;
  private isBraking = false;
  private isHandbraking = false;
  private isReversing = false;
  private chaseHeading: number;
  private driveZoomBoost = 1;
  private zoom = 1;
  /** Giro atual da câmera em torno do jogador (rad) e o alvo do giro. */
  private cameraYaw = 0;
  private cameraYawTarget = 0;
  private lastDistrict = '';
  private readonly heldKeys = new Set<string>();
  private readonly sortedLampIndices: number[];
  private readonly impactParticles: ImpactParticle[] = [];
  private readonly waypointBeacon = new THREE.Group();
  private readonly cameraTarget = new THREE.Vector3();
  private readonly camPos = new THREE.Vector3();
  private readonly camLook = new THREE.Vector3();
  private readonly desiredCamPos = new THREE.Vector3();
  private readonly desiredCamLook = new THREE.Vector3();

  constructor(pixelRenderer: PixelRenderer, data: SceneData, carPose: PlayerCarPose = DEFAULT_PLAYER_CAR_POSE) {
    this.pixelRenderer = pixelRenderer;
    this.obstacles = data.obstacles;
    this.onFootObstacles = [...data.obstacles, this.carObstacle];
    this.worldBounds = data.worldBounds;
    this.interactables = data.interactables;
    this.x = data.spawnPoint.x;
    this.z = data.spawnPoint.z;
    this.carX = carPose.x;
    this.carZ = carPose.z;
    this.carHeading = carPose.heading;
    this.chaseHeading = carPose.heading;

    this.camera = new THREE.PerspectiveCamera(38, pixelRenderer.aspect, 0.5, 120);

    this.street = buildStreet(useGameStore.getState().activeCaseId);
    this.scene.add(this.street.group);
    this.sortedLampIndices = this.street.lampPositions.map((_, i) => i);

    this.ambient = new THREE.AmbientLight('#ffffff', 0.4);
    this.scene.add(this.ambient);

    // Sol/lua com sombra; a câmera de sombra acompanha o jogador
    this.sun = new THREE.DirectionalLight('#ffffff', 1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    const shadowCam = this.sun.shadow.camera;
    shadowCam.left = -20;
    shadowCam.right = 20;
    shadowCam.top = 20;
    shadowCam.bottom = -20;
    shadowCam.near = 1;
    shadowCam.far = 60;
    this.sun.shadow.bias = -0.0015;
    this.scene.add(this.sun, this.sun.target);

    this.player = buildDetective();
    this.scene.add(this.player.root);

    this.car = buildPlayerCar();
    this.car.root.rotation.order = 'YXZ';
    this.scene.add(this.car.root);
    this.syncCarTransform();
    this.buildImpactParticles();
    this.buildWaypointBeacon();

    // Lanterna na mão do detetive, apontando para frente
    this.flashlight = new THREE.SpotLight('#fff1d6', 0, 18, Math.PI / 6.5, 0.5, 1.2);
    this.flashlight.position.set(0.3, 1.2, 0.3);
    this.flashlight.castShadow = true;
    this.flashlight.shadow.mapSize.set(512, 512);
    this.flashlight.shadow.bias = -0.002;
    const flashTarget = new THREE.Object3D();
    flashTarget.position.set(0.3, 0, 6);
    this.player.root.add(this.flashlight, flashTarget);
    this.flashlight.target = flashTarget;

    this.buildDoorMarkers();

    const rain = this.buildRain();
    this.rain = rain.mesh;
    this.rainPositions = rain.positions;
    this.scene.add(this.rain);

    this.updatePlayerTransform();
    this.cameraTarget.set(this.x, 0, this.z);
    this.updateCamera(1);
    this.pixelRenderer.compile(this.scene, this.camera);
  }

  /** Pose atual do carro do jogador na rua (para preservar ao entrar em locais). */
  public getCarPose(): PlayerCarPose {
    return { x: this.carX, z: this.carZ, heading: this.carHeading };
  }

  /** Estado atual do carro para síntese de som (motor, aceleração, rodagem e freio). */
  public getCarAudioState(): CarAudioState {
    return {
      isDriving: this.isDriving,
      speed: this.carSpeed,
      maxSpeed: CAR_MAX_SPEED,
      isAccelerating: this.isAccelerating,
      isBraking: this.isBraking,
      isHandbraking: this.isHandbraking,
      isReversing: this.isReversing,
    };
  }

  /** Posiciona o detetive diretamente (atalho de desenvolvimento). */
  public setPose(x: number, z: number, yawDeg: number): void {
    this.x = x;
    this.z = z;
    this.facing = (yawDeg * Math.PI) / 180;
    this.updatePlayerTransform();
    this.cameraTarget.set(x, 0, z);
    this.updateCamera(1);
  }

  /** Gira a câmera para um ângulo fixo (atalho de desenvolvimento). */
  public setCameraYaw(yawDeg: number): void {
    this.cameraYaw = this.cameraYawTarget = (yawDeg * Math.PI) / 180;
    this.updateCamera(1);
  }

  public onResize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  public onWheel(deltaY: number): void {
    const factor = deltaY < 0 ? 0.92 : 1.08;
    this.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.zoom * factor));
  }

  public getFocusedInteractable(): Interactable | null {
    return this.focused;
  }

  public step(frame: ModeFrame): void {
    this.impactCooldown = Math.max(0, this.impactCooldown - frame.deltaTime);
    this.shakeTime = Math.max(0, this.shakeTime - frame.deltaTime);
    this.carJolt = Math.max(0, this.carJolt - frame.deltaTime * 0.9);

    if (frame.canAct) {
      if (!this.isDriving) this.handleCameraKeys(frame.keys);
      if (this.isDriving) {
        this.drive(frame.deltaTime, frame.keys);
      } else {
        this.move(frame.deltaTime, frame.keys);
      }
      this.focused = this.findNearestInteractable();
    } else {
      this.focused = null;
      this.walkAmount = 0;
      this.isAccelerating = false;
      this.isBraking = false;
      this.isHandbraking = false;
      if (this.isDriving) {
        this.carSpeed = this.moveTowardZero(this.carSpeed, CAR_COAST_DECEL * 2 * frame.deltaTime);
        this.carSteer = this.moveTowardZero(this.carSteer, CAR_STEER_RETURN * frame.deltaTime);
        this.carPitch += (0 - this.carPitch) * Math.min(1, 10 * frame.deltaTime);
        this.carRoll += (0 - this.carRoll) * Math.min(1, 10 * frame.deltaTime);
        this.applyCarMovement(frame.deltaTime);
      }
    }

    animateWalk(this.player, this.walkPhase, this.walkAmount);
    if (!this.isDriving) this.updatePlayerTransform();
    this.syncCarTransform();
    this.updateParkedVehicleWobble(frame.deltaTime);
    this.updateImpactParticles(frame.deltaTime);
    this.updateWaypointBeacon(frame.elapsedSec);

    if (this.isDriving) {
      let hDiff = this.carHeading - this.chaseHeading;
      hDiff = Math.atan2(Math.sin(hDiff), Math.cos(hDiff));
      const turnRate = this.carSpeed < -0.5 ? 2.2 : CHASE_TURN_SPEED;
      this.chaseHeading += hDiff * Math.min(1, turnRate * frame.deltaTime);
    }

    const targetZoomBoost = this.isDriving ? 1 + Math.min(0.22, Math.abs(this.carSpeed) * 0.015) : 1;
    this.driveZoomBoost += (targetZoomBoost - this.driveZoomBoost) * Math.min(1, 5 * frame.deltaTime);

    this.cameraYaw += (this.cameraYawTarget - this.cameraYaw) * Math.min(1, CAMERA_TURN_SPEED * frame.deltaTime);
    const camLerp = Math.min(1, (this.isDriving ? CHASE_CAM_LERP : CAMERA_FOLLOW_SPEED) * frame.deltaTime);
    this.updateCamera(camLerp);
    this.fadeOccludingBuildings(frame.deltaTime);

    if (frame.timeOfDay !== this.appliedTimeOfDay) this.applyTimeOfDay(frame.timeOfDay);
    this.animateSirens(frame.elapsedSec);
    this.animateMarkers(frame.elapsedSec);
    this.animateRain(frame.deltaTime);
    this.flashlight.intensity = !this.isDriving && frame.flashlightOn ? 30 : 0;
    this.updateCarLights(frame.timeOfDay);
    this.updatePooledLamps();
    this.syncMapState();

    this.pixelRenderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    useGameStore.getState().setDriving(false);
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    disposeObjectTree(this.scene);
  }

  /** Z/C giram a câmera 90° (só na borda do aperto, não enquanto segura). */
  private handleCameraKeys(keys: ReadonlySet<string>): void {
    for (const [code, dir] of [['KeyZ', -1], ['KeyC', 1]] as [string, number][]) {
      const down = keys.has(code);
      if (down && !this.heldKeys.has(code)) this.cameraYawTarget += dir * (Math.PI / 2);
      if (down) this.heldKeys.add(code);
      else this.heldKeys.delete(code);
    }
  }

  /** Gira um vetor do espaço da tela (x direita, z para baixo) para o mundo. */
  private screenToWorld(x: number, z: number): { x: number; z: number } {
    const c = Math.cos(this.cameraYaw);
    const s = Math.sin(this.cameraYaw);
    return { x: x * c + z * s, z: -x * s + z * c };
  }

  private move(deltaTime: number, keys: ReadonlySet<string>): void {
    let inputX = 0;
    let inputZ = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) inputX -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) inputX += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) inputZ -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) inputZ += 1;

    if (inputX === 0 && inputZ === 0) {
      this.walkAmount = Math.max(0, this.walkAmount - deltaTime * 6);
      return;
    }

    const len = Math.hypot(inputX, inputZ);
    const { x: dx, z: dz } = this.screenToWorld(inputX / len, inputZ / len);
    const running = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const speed = running ? RUN_SPEED : WALK_SPEED;
    const stepX = dx * speed * deltaTime;
    const stepZ = dz * speed * deltaTime;

    const prevX = this.x;
    const prevZ = this.z;
    this.x = resolveAxisAABB(this.x + stepX, this.z, stepX, 'x', PLAYER_RADIUS, this.onFootObstacles, this.worldBounds);
    this.z = resolveAxisAABB(this.z + stepZ, this.x, stepZ, 'z', PLAYER_RADIUS, this.onFootObstacles, this.worldBounds);

    // Vira suavemente para a direção do movimento
    const targetFacing = Math.atan2(dx, dz);
    let diff = targetFacing - this.facing;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.facing += diff * Math.min(1, TURN_SPEED * deltaTime);

    const moved = Math.hypot(this.x - prevX, this.z - prevZ);
    this.walkPhase += moved * (running ? 2.4 : 3.2);
    this.walkAmount = Math.min(1, this.walkAmount + deltaTime * 8);
  }

  /**
   * Lotes que ficam entre a câmera e o jogador ficam translúcidos (como no The Precinct),
   * para não esconder o detetive. Vale para qualquer giro da câmera: anda do jogador
   * em direção à câmera até a altura do raio passar do topo do prédio.
   */
  private fadeOccludingBuildings(deltaTime: number): void {
    const blend = Math.min(1, FADE_SPEED * deltaTime);
    const dx = this.camera.position.x - this.x;
    const dz = this.camera.position.z - this.z;
    const horizDist = Math.hypot(dx, dz);
    const toCamera = horizDist > 0.01 ? { x: dx / horizDist, z: dz / horizDist } : this.screenToWorld(0, 1);
    const rise = horizDist > 0.01 ? Math.max(0.2, this.camera.position.y - 0.9) / horizDist : CAMERA_OFFSET.y / CAMERA_OFFSET.z;
    for (const building of this.street.buildings) {
      const target = this.occludesPlayer(building.spec, toCamera, rise) ? FADED_OPACITY : 1;
      const current = building.materials[0]?.opacity ?? 1;
      if (Math.abs(current - target) < 0.005) continue;

      const opacity = current + (target - current) * blend;
      const settled = Math.abs(opacity - 1) < 0.01;
      for (const mat of building.materials) {
        mat.opacity = settled ? 1 : opacity;
        if (mat.transparent === settled) {
          mat.transparent = !settled;
          mat.depthWrite = settled;
          mat.needsUpdate = true;
        }
      }
    }
  }

  private occludesPlayer(spec: BuildingSpec, toCamera: { x: number; z: number }, rise: number): boolean {
    // Altura efetiva: corpo + telhado/caixa d'água. O raio parte do meio do corpo (~0,9 m)
    // e sobe na inclinação da câmera; muros baixos não contam.
    if (spec.height <= 0) return false;
    const roof = spec.style === 'casa' || spec.style === 'sobrado' ? 1.5 : 0.5;
    const reach = (spec.height + roof - 0.9) / rise + FADE_MARGIN;
    const lot = lotBounds(spec);
    const minX = lot.minX - FADE_MARGIN;
    const maxX = lot.maxX + FADE_MARGIN;
    const minZ = spec.z - spec.depth / 2 - FADE_MARGIN;
    const maxZ = spec.z + spec.depth / 2 + FADE_MARGIN;
    for (let t = 0.4; t <= reach; t += 0.4) {
      const px = this.x + toCamera.x * t;
      const pz = this.z + toCamera.z * t;
      if (px > minX && px < maxX && pz > minZ && pz < maxZ) return true;
    }
    return false;
  }

  private moveTowardZero(value: number, amount: number): number {
    if (value > 0) return Math.max(0, value - amount);
    if (value < 0) return Math.min(0, value + amount);
    return 0;
  }

  private drive(deltaTime: number, keys: ReadonlySet<string>): void {
    const accelInput = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const steerInput = (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) - (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0);
    const handbrake = keys.has('Space');

    this.isAccelerating = false;
    this.isBraking = false;
    this.isHandbraking = handbrake;
    this.isReversing = false;
    let targetPitch = 0;

    if (handbrake) {
      this.carSpeed = this.moveTowardZero(this.carSpeed, CAR_HANDBRAKE_DECEL * deltaTime);
      this.isBraking = true;
      if (Math.abs(this.carSpeed) > 0.5) targetPitch = -0.025 * Math.sign(this.carSpeed);
    } else if (accelInput > 0) {
      if (this.carSpeed < 0) {
        this.carSpeed = Math.min(0, this.carSpeed + CAR_BRAKE_DECEL * deltaTime);
        this.isBraking = true;
        targetPitch = 0.025;
      } else {
        this.carSpeed = Math.min(CAR_MAX_SPEED, this.carSpeed + CAR_ACCEL * deltaTime);
        this.isAccelerating = true;
        targetPitch = 0.022;
      }
    } else if (accelInput < 0) {
      if (this.carSpeed > 0.2) {
        this.carSpeed = Math.max(0, this.carSpeed - CAR_BRAKE_DECEL * deltaTime);
        this.isBraking = true;
        targetPitch = -0.03;
      } else {
        this.carSpeed = Math.max(CAR_MAX_REVERSE, this.carSpeed - CAR_REVERSE_ACCEL * deltaTime);
        this.isAccelerating = true;
        this.isReversing = true;
        targetPitch = -0.015;
      }
    } else {
      this.carSpeed = this.moveTowardZero(this.carSpeed, CAR_COAST_DECEL * deltaTime);
    }

    if (this.carSpeed < -0.1) this.isReversing = true;

    const steerRate = steerInput !== 0 ? CAR_STEER_RESPONSE : CAR_STEER_RETURN;
    if (steerInput > this.carSteer) {
      this.carSteer = Math.min(steerInput, this.carSteer + steerRate * deltaTime);
    } else if (steerInput < this.carSteer) {
      this.carSteer = Math.max(steerInput, this.carSteer - steerRate * deltaTime);
    }

    const absSpeed = Math.abs(this.carSpeed);
    const lowSpeedScale = Math.min(1, absSpeed / 1.8);
    const highSpeedScale = 1 / (1 + Math.max(0, absSpeed - 5.5) * 0.085);
    const turning = Math.abs(this.carSteer) > 0.01 && lowSpeedScale > 0;
    if (turning) {
      const dir = this.carSpeed >= 0 ? 1 : -1;
      const handbrakeTurn = handbrake ? 1.22 : 1;
      this.carHeading += this.carSteer * dir * CAR_TURN_RATE * lowSpeedScale * highSpeedScale * handbrakeTurn * deltaTime;
    }

    const targetRoll = this.carSteer * Math.min(1, absSpeed / 8) * 0.038 * (this.carSpeed >= 0 ? 1 : -1);
    this.carPitch += (targetPitch - this.carPitch) * Math.min(1, 10 * deltaTime);
    this.carRoll += (targetRoll - this.carRoll) * Math.min(1, 10 * deltaTime);

    this.applyCarMovement(deltaTime, turning);
  }

  private applyCarMovement(deltaTime: number, steered = false): void {
    const fx = Math.cos(this.carHeading);
    const fz = -Math.sin(this.carHeading);
    const stepX = fx * this.carSpeed * deltaTime;
    const stepZ = fz * this.carSpeed * deltaTime;

    if (stepX === 0 && stepZ === 0 && !steered) return;

    const result = resolveOBBvsAABBs(
      {
        x: this.carX + stepX,
        z: this.carZ + stepZ,
        halfL: CAR_HALF_LENGTH,
        halfW: CAR_HALF_WIDTH,
        heading: this.carHeading,
      },
      this.obstacles,
      this.worldBounds
    );

    this.carX = result.x;
    this.carZ = result.z;
    this.x = this.carX;
    this.z = this.carZ;

    if (result.hit && Math.abs(this.carSpeed) > 0.05) {
      const pushLen = Math.hypot(result.pushX, result.pushZ);
      if (pushLen > 0.0001) {
        const nx = result.pushX / pushLen;
        const nz = result.pushZ / pushLen;
        const velX = fx * this.carSpeed;
        const velZ = fz * this.carSpeed;
        const intoWall = -(velX * nx + velZ * nz);

        if (intoWall > 3.2 && this.impactCooldown <= 0) {
          this.triggerCarImpact(intoWall, nx, nz);
        }

        if (intoWall > 0) {
          const alignment = Math.min(1, intoWall / Math.max(0.1, Math.abs(this.carSpeed)));
          if (intoWall > 3.5 && alignment > 0.45) {
            this.carSpeed = -Math.sign(this.carSpeed) * Math.min(2.0, intoWall * 0.2);
          } else {
            this.carSpeed *= Math.max(0.15, 1 - alignment * 0.85);
          }
        }
      }
    }
  }

  private triggerCarImpact(intoWall: number, nx: number, nz: number): void {
    const strength = Math.min(1, (intoWall - 1.5) / 10);
    this.impactCooldown = 0.18;
    this.carJolt = Math.max(this.carJolt, 0.14 + strength * 0.18);
    this.carPitch = -Math.sign(this.carSpeed || 1) * (0.04 + strength * 0.05);
    this.shakeTime = Math.max(this.shakeTime, 0.18 + strength * 0.16);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.08 + strength * 0.22);

    // Ponto aproximado de contato na carroceria voltado contra a normal
    const fx = Math.cos(this.carHeading);
    const fz = -Math.sin(this.carHeading);
    const rx = Math.sin(this.carHeading);
    const rz = Math.cos(this.carHeading);
    const frontProj = -(nx * fx + nz * fz);
    const sideProj = -(nx * rx + nz * rz);
    const hitX = this.carX + fx * frontProj * CAR_HALF_LENGTH + rx * sideProj * CAR_HALF_WIDTH;
    const hitZ = this.carZ + fz * frontProj * CAR_HALF_LENGTH + rz * sideProj * CAR_HALF_WIDTH;

    this.spawnImpactSparks(hitX, hitZ, nx, nz, Math.round(10 + strength * 8), strength);
    this.playCrashSound(strength);

    // Balança carros estacionados/viaturas próximos ao ponto de impacto
    for (const v of this.street.parkedVehicles) {
      const dist = Math.hypot(v.baseX - hitX, v.baseZ - hitZ);
      if (dist <= 3.9) {
        v.wobble = Math.min(1, Math.max(v.wobble, 0.5 + strength * 0.6));
        v.wobbleDirX = -nx;
        v.wobbleDirZ = -nz;
      }
    }
  }

  private updateParkedVehicleWobble(deltaTime: number): void {
    for (const v of this.street.parkedVehicles) {
      if (v.wobble <= 0) continue;
      v.wobble = Math.max(0, v.wobble - deltaTime * 2.2);
      const osc = Math.sin(v.wobble * 24) * v.wobble;
      const cosY = Math.cos(v.baseRotY);
      const sinY = Math.sin(v.baseRotY);
      const localX = v.wobbleDirX * cosY - v.wobbleDirZ * sinY;
      const localZ = v.wobbleDirX * sinY + v.wobbleDirZ * cosY;
      v.group.rotation.x = osc * 0.09 * (Math.abs(localZ) + 0.35) * Math.sign(localZ || 1);
      v.group.rotation.z = -osc * 0.07 * (Math.abs(localX) + 0.35) * Math.sign(localX || 1);
      v.group.position.x = v.baseX + v.wobbleDirX * Math.abs(osc) * 0.08;
      v.group.position.z = v.baseZ + v.wobbleDirZ * Math.abs(osc) * 0.08;
      if (v.wobble === 0) {
        v.group.rotation.x = 0;
        v.group.rotation.z = 0;
        v.group.position.x = v.baseX;
        v.group.position.z = v.baseZ;
      }
    }
  }

  private buildWaypointBeacon(): void {
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#c084fc',
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 16, 10, 1, true), beamMat);
    beam.position.y = 8;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.35, 16),
      new THREE.MeshBasicMaterial({ color: '#c084fc', side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    this.waypointBeacon.add(beam, ring);
    this.waypointBeacon.visible = false;
    this.scene.add(this.waypointBeacon);
  }

  private updateWaypointBeacon(elapsedSec: number): void {
    const waypoint = useGameStore.getState().mapWaypoint;
    if (!waypoint) {
      this.waypointBeacon.visible = false;
      return;
    }
    if (Math.hypot(this.x - waypoint.x, this.z - waypoint.z) <= 6.0) {
      useGameStore.getState().setMapWaypoint(null);
      this.waypointBeacon.visible = false;
      return;
    }
    this.waypointBeacon.visible = true;
    this.waypointBeacon.position.set(waypoint.x, this.groundHeightAt(waypoint.x, waypoint.z), waypoint.z);
    const pulse = 1 + Math.sin(elapsedSec * 4) * 0.12;
    this.waypointBeacon.scale.set(pulse, 1, pulse);
  }

  private buildImpactParticles(): void {
    const sparkGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const colors = ['#fde047', '#fb923c', '#94a3b8'];
    for (let i = 0; i < IMPACT_PARTICLE_COUNT; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: colors[i % colors.length] });
      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.impactParticles.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.35 });
    }
  }

  private spawnImpactSparks(x: number, z: number, nx: number, nz: number, count: number, strength: number): void {
    let spawned = 0;
    for (const p of this.impactParticles) {
      if (p.life > 0) continue;
      const spread = 1.8 + strength * 3.5;
      p.mesh.position.set(x + (Math.random() - 0.5) * 0.35, 0.55 + Math.random() * 0.35, z + (Math.random() - 0.5) * 0.35);
      p.vx = nx * (2.2 + Math.random() * 2.5) + (Math.random() - 0.5) * spread;
      p.vy = 2.0 + Math.random() * (2.5 + strength * 2.0);
      p.vz = nz * (2.2 + Math.random() * 2.5) + (Math.random() - 0.5) * spread;
      p.maxLife = 0.25 + Math.random() * 0.18;
      p.life = p.maxLife;
      p.mesh.scale.setScalar(0.8 + strength * 0.8);
      p.mesh.visible = true;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  private updateImpactParticles(deltaTime: number): void {
    for (const p of this.impactParticles) {
      if (p.life <= 0) continue;
      p.life -= deltaTime;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 14 * deltaTime;
      p.mesh.position.x += p.vx * deltaTime;
      p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * deltaTime);
      p.mesh.position.z += p.vz * deltaTime;
      p.mesh.scale.setScalar((p.life / p.maxLife) * 1.1);
    }
  }

  private playCrashSound(strength: number): void {
    try {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      if (!this.audioCtx) this.audioCtx = new AudioCtor();
      if (this.audioCtx.state === 'suspended') void this.audioCtx.resume();

      const { masterVolume, sfxVolume } = useGameStore.getState();
      const volScale = masterVolume * sfxVolume;
      if (volScale <= 0.005) return;

      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const vol = (0.14 + strength * 0.22) * volScale;

      // Grave de impacto
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.16);
      oscGain.gain.setValueAtTime(vol, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(oscGain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);

      // Ruído metálico curto
      const sampleCount = Math.floor(ctx.sampleRate * 0.14);
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 950;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(vol * 0.75, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      noise.connect(filter).connect(noiseGain).connect(ctx.destination);
      noise.start(now);
    } catch {
      // Sem suporte a Web Audio ou bloqueado pelo navegador
    }
  }

  private updatePooledLamps(): void {
    const positions = this.street.lampPositions;
    const lights = this.street.lampLights;
    if (positions.length === 0 || lights.length === 0) return;

    this.sortedLampIndices.sort((a, b) => {
      const da = (positions[a].x - this.x) ** 2 + (positions[a].z - this.z) ** 2;
      const db = (positions[b].x - this.x) ** 2 + (positions[b].z - this.z) ** 2;
      return da - db;
    });
    for (let i = 0; i < lights.length; i++) {
      const pos = positions[this.sortedLampIndices[i]];
      lights[i].position.copy(pos);
      const dist = Math.hypot(pos.x - this.x, pos.z - this.z);
      const fade = dist <= 24 ? 1 : Math.max(0, 1 - (dist - 24) / 12);
      lights[i].intensity = this.baseLampIntensity * fade;
    }
  }

  private syncMapState(): void {
    streetMapState.playerX = this.x;
    streetMapState.playerZ = this.z;
    streetMapState.playerHeading = this.isDriving ? this.carHeading : this.facing - Math.PI * 0.5;
    streetMapState.carX = this.carX;
    streetMapState.carZ = this.carZ;
    streetMapState.carHeading = this.carHeading;
    streetMapState.isDriving = this.isDriving;
    const district = getDistrictAt(this.x, this.z);
    if (district !== this.lastDistrict) {
      this.lastDistrict = district;
      useGameStore.getState().setSceneName(district);
    }
  }

  private enterCar(): void {
    this.isDriving = true;
    this.walkAmount = 0;
    this.carSpeed = 0;
    this.carSteer = 0;
    this.carPitch = 0;
    this.carRoll = 0;
    this.chaseHeading = this.carHeading;
    this.player.root.visible = false;
    this.x = this.carX;
    this.z = this.carZ;
    useGameStore.getState().setDriving(true);
  }

  private exitCar(): void {
    this.isDriving = false;
    this.carSpeed = 0;
    this.carSteer = 0;
    this.carPitch = 0;
    this.carRoll = 0;
    this.isAccelerating = false;
    this.isBraking = false;
    this.isHandbraking = false;
    this.isReversing = false;
    this.player.root.visible = true;
    useGameStore.getState().setDriving(false);

    const fx = Math.cos(this.carHeading);
    const fz = -Math.sin(this.carHeading);
    const rx = -fz;
    const rz = fx;
    const candidates: [number, number][] = [
      [this.carX - rx * 1.75, this.carZ - rz * 1.75],
      [this.carX + rx * 1.75, this.carZ + rz * 1.75],
      [this.carX - fx * 2.75, this.carZ - fz * 2.75],
      [this.carX + fx * 2.75, this.carZ + fz * 2.75],
    ];
    for (const [cx, cz] of candidates) {
      if (this.isPointFreeForPlayer(cx, cz)) {
        this.x = cx;
        this.z = cz;
        this.updatePlayerTransform();
        return;
      }
    }
    this.x = this.carX;
    this.z = this.carZ;
    this.updatePlayerTransform();
  }

  private isPointFreeForPlayer(px: number, pz: number): boolean {
    if (
      px - PLAYER_RADIUS < this.worldBounds.minX ||
      px + PLAYER_RADIUS > this.worldBounds.maxX ||
      pz - PLAYER_RADIUS < this.worldBounds.minZ ||
      pz + PLAYER_RADIUS > this.worldBounds.maxZ
    ) {
      return false;
    }
    for (const box of this.obstacles) {
      if (
        px + PLAYER_RADIUS > box.minX &&
        px - PLAYER_RADIUS < box.maxX &&
        pz + PLAYER_RADIUS > box.minZ &&
        pz - PLAYER_RADIUS < box.maxZ
      ) {
        return false;
      }
    }
    return true;
  }

  private syncCarTransform(): void {
    const joltY = Math.sin(this.carJolt * 28) * this.carJolt * 0.35;
    this.car.root.position.set(this.carX, this.groundHeightAt(this.carX, this.carZ) + Math.abs(joltY), this.carZ);
    this.car.root.rotation.set(this.carRoll, this.carHeading, this.carPitch);
    const halfX = Math.abs(Math.cos(this.carHeading)) * 2.02 + Math.abs(Math.sin(this.carHeading)) * 0.82;
    const halfZ = Math.abs(Math.sin(this.carHeading)) * 2.02 + Math.abs(Math.cos(this.carHeading)) * 0.82;
    this.carObstacle.minX = this.carX - halfX;
    this.carObstacle.maxX = this.carX + halfX;
    this.carObstacle.minZ = this.carZ - halfZ;
    this.carObstacle.maxZ = this.carZ + halfZ;
  }

  private updateCarLights(timeOfDay: TimeOfDay): void {
    if (this.isDriving) {
      this.car.headlight.intensity = timeOfDay === 'day' ? 6 : 26;
      for (const mat of this.car.headlightMeshes) mat.color.set('#fff9db');
      this.car.taillightMaterial.color.set(
        this.isBraking ? '#ff2424' : this.isReversing ? '#e2e8f0' : '#991b1b'
      );
    } else {
      this.car.headlight.intensity = 0;
      for (const mat of this.car.headlightMeshes) mat.color.set('#9ca3af');
      this.car.taillightMaterial.color.set('#5c1414');
    }
  }

  private findNearestInteractable(): Interactable | null {
    if (this.isDriving) {
      return {
        id: 'exit_car',
        x: this.carX,
        z: this.carZ,
        radius: 99,
        prompt: '[E] Sair do Carro',
        onInteract: () => this.exitCar(),
      };
    }

    let closest: Interactable | null = null;
    let closestDist = Infinity;
    for (const item of this.interactables) {
      const dist = Math.hypot(this.x - item.x, this.z - item.z);
      if (dist <= item.radius && dist < closestDist) {
        closest = item;
        closestDist = dist;
      }
    }
    const carDist = Math.hypot(this.x - this.carX, this.z - this.carZ);
    if (carDist <= CAR_INTERACT_RADIUS && carDist < closestDist) {
      return {
        id: 'enter_car',
        x: this.carX,
        z: this.carZ,
        radius: CAR_INTERACT_RADIUS,
        prompt: '[E] Dirigir Carro',
        onInteract: () => this.enterCar(),
      };
    }
    return closest;
  }

  private groundHeightAt(x: number, z: number): number {
    return isOnRoad(x, z) ? 0 : SIDEWALK_HEIGHT;
  }

  private updatePlayerTransform(): void {
    this.player.root.position.set(this.x, this.groundHeightAt(this.x, this.z), this.z);
    this.player.root.rotation.y = this.facing;
  }

  private updateCamera(lerpFactor: number): void {
    if (this.isDriving) {
      const cfx = Math.cos(this.chaseHeading);
      const cfz = -Math.sin(this.chaseHeading);
      const dist = CHASE_DISTANCE * this.zoom * this.driveZoomBoost;
      const height = CHASE_HEIGHT * this.zoom * this.driveZoomBoost;
      const lookAhead = 2.6 + Math.max(0, this.carSpeed) * 0.16;
      this.desiredCamPos.set(this.carX - cfx * dist, height, this.carZ - cfz * dist);
      this.desiredCamLook.set(this.carX + cfx * lookAhead, 1.3, this.carZ + cfz * lookAhead);
    } else {
      const back = this.screenToWorld(0, CAMERA_OFFSET.z * this.zoom);
      const ahead = this.screenToWorld(0, -0.5);
      this.desiredCamPos.set(this.x + back.x, CAMERA_OFFSET.y * this.zoom, this.z + back.z);
      this.desiredCamLook.set(this.x + ahead.x, 1, this.z + ahead.z);
    }

    if (lerpFactor >= 1) {
      this.camPos.copy(this.desiredCamPos);
      this.camLook.copy(this.desiredCamLook);
    } else {
      this.camPos.lerp(this.desiredCamPos, lerpFactor);
      this.camLook.lerp(this.desiredCamLook, lerpFactor);
    }

    this.camera.position.copy(this.camPos);
    if (this.shakeTime > 0) {
      const s = this.shakeIntensity * (this.shakeTime / 0.34);
      this.camera.position.x += (Math.random() - 0.5) * 2 * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
      this.camera.position.z += (Math.random() - 0.5) * 2 * s;
    }
    this.camera.lookAt(this.camLook);
    this.cameraTarget.set(this.x, 0, this.z);

    // A sombra do sol cobre só a área ao redor do jogador
    const look = STREET_LOOKS[this.appliedTimeOfDay ?? 'dusk'];
    this.sun.target.position.set(this.x, 0, this.z);
    this.sun.position.copy(this.sun.target.position).add(look.sunDir);
  }

  private applyTimeOfDay(timeOfDay: TimeOfDay): void {
    const look = STREET_LOOKS[timeOfDay];
    this.appliedTimeOfDay = timeOfDay;
    this.baseLampIntensity = look.lamps;
    this.ambient.intensity = look.ambient;
    this.ambient.color.set(look.ambientColor);
    this.sun.intensity = look.sun;
    this.sun.color.set(look.sunColor);
    this.updatePooledLamps();
    this.street.lampBulbMaterial.color.set(look.lamps > 0 ? '#ffd28a' : '#8a8578');
    for (const mat of this.street.litWindowMaterials) mat.emissiveIntensity = look.windows;
    this.scene.background = new THREE.Color(look.background);
    this.scene.fog = new THREE.Fog(look.background, look.fogNear, look.fogFar);
    (this.rain.material as THREE.LineBasicMaterial).opacity = look.rainOpacity;
  }

  private animateSirens(elapsedSec: number): void {
    const redPhase = Math.floor(elapsedSec / SIREN_INTERVAL) % 2 === 0;
    const intensity = STREET_LOOKS[this.appliedTimeOfDay ?? 'dusk'].sirens;
    for (const siren of this.street.sirens) {
      const on = siren.isRed === redPhase;
      siren.light.intensity = on ? intensity : 0;
      siren.material.color.set(on ? (siren.isRed ? '#ff3030' : '#3a7bff') : '#2a1010');
    }
  }

  /** Losango amarelo flutuando sobre cada porta que dá para um local. */
  private buildDoorMarkers(): void {
    const geometry = new THREE.OctahedronGeometry(0.22, 0);
    for (const item of this.interactables) {
      const material = new THREE.MeshBasicMaterial({ color: '#facc15' });
      const marker = new THREE.Mesh(geometry.clone(), material);
      marker.position.set(item.x, 2.4, item.z);
      this.scene.add(marker);
      this.doorMarkers.set(item.id, marker);

      const matMaterial = new THREE.MeshLambertMaterial({ color: item.id.includes('delegacia') ? '#1d4ed8' : '#b45309' });
      const mat = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), matMaterial);
      mat.rotation.x = -Math.PI / 2;
      mat.position.set(item.x, this.groundHeightAt(item.x, item.z) + 0.01, item.z);
      mat.receiveShadow = true;
      this.scene.add(mat);
    }
    geometry.dispose();
  }

  private animateMarkers(elapsedSec: number): void {
    for (const [id, marker] of this.doorMarkers) {
      const isFocused = this.focused?.id === id;
      marker.position.y = 2.4 + Math.sin(elapsedSec * 3 + marker.position.x) * 0.12;
      marker.rotation.y = elapsedSec * 1.5;
      marker.scale.setScalar(isFocused ? 1.4 : 1);
      (marker.material as THREE.MeshBasicMaterial).color.set(isFocused ? '#fef08a' : '#facc15');
    }
  }

  private buildRain(): { mesh: THREE.LineSegments; positions: Float32Array } {
    const positions = new Float32Array(RAIN_DROPS * 6);
    for (let i = 0; i < RAIN_DROPS; i++) {
      const x = (Math.random() - 0.5) * RAIN_AREA.x;
      const y = Math.random() * RAIN_AREA.y;
      const z = (Math.random() - 0.5) * RAIN_AREA.z;
      positions.set([x, y, z, x + 0.08, y - 0.6, z + 0.05], i * 6);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.LineBasicMaterial({ color: '#a9bccf', transparent: true, opacity: 0.4 });
    const mesh = new THREE.LineSegments(geometry, material);
    mesh.frustumCulled = false;
    return { mesh, positions };
  }

  /** Chuva caindo numa caixa que acompanha a câmera. */
  private animateRain(deltaTime: number): void {
    const fall = 16 * deltaTime;
    const p = this.rainPositions;
    for (let i = 0; i < RAIN_DROPS; i++) {
      const o = i * 6;
      p[o + 1] -= fall;
      p[o + 4] -= fall;
      if (p[o + 4] < 0) {
        p[o + 1] += RAIN_AREA.y;
        p[o + 4] += RAIN_AREA.y;
      }
    }
    this.rain.position.set(this.cameraTarget.x, 0, this.cameraTarget.z);
    this.rain.rotation.y = this.cameraYaw;
    this.rain.geometry.attributes.position.needsUpdate = true;
  }
}
