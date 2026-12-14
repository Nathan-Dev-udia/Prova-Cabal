import * as THREE from 'three';
import type { TimeOfDay } from '../../store/useGameStore';
import { resolveAxisAABB } from '../collision';
import type { PixelRenderer } from '../render/PixelRenderer';
import {
  ROAD_HALF_WIDTH,
  SIDEWALK_HEIGHT,
  lotBounds,
  type BuildingSpec,
  type SceneData,
} from '../scenes/sceneData';
import { animateWalk, buildDetective, type CharacterRig } from '../street/characters';
import { buildStreet, type StreetBuild } from '../street/streetBuilder';
import type { AABB, Interactable } from '../types';
import { disposeObjectTree, type GameMode, type ModeFrame } from './GameMode';

const WALK_SPEED = 5.0;
const RUN_SPEED = 8.0;
const PLAYER_RADIUS = 0.42;
const TURN_SPEED = 12;
const CAMERA_FOLLOW_SPEED = 6;
/**
 * Câmera vista de cima, inclinada (~52°). Gira em passos de 90° (Z/C);
 * com giro 0, "cima" na tela = norte (-z).
 */
const CAMERA_OFFSET = new THREE.Vector3(0, 17, 13);
const CAMERA_TURN_SPEED = 7;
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
    sunDir: new THREE.Vector3(-14, 6, 4), lamps: 9, windows: 0.8, sirens: 9,
    background: '#2f2a42', fogNear: 22, fogFar: 55, rainOpacity: 0.38,
  },
  night: {
    ambient: 0.14, ambientColor: '#4d628f', sun: 0.35, sunColor: '#7d9be0',
    sunDir: new THREE.Vector3(6, 14, -4), lamps: 14, windows: 1, sirens: 12,
    background: '#05080f', fogNear: 18, fogFar: 46, rainOpacity: 0.5,
  },
};

/** Rua em 3D vista de cima (estilo The Precinct): andar a pé, entrar nos locais. */
export class StreetMode implements GameMode {
  public readonly usesPointerLock = false;

  private readonly pixelRenderer: PixelRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly street: StreetBuild;
  private readonly player: CharacterRig;
  private readonly flashlight: THREE.SpotLight;
  private readonly ambient: THREE.AmbientLight;
  private readonly sun: THREE.DirectionalLight;
  private readonly rain: THREE.LineSegments;
  private readonly rainPositions: Float32Array;
  private readonly doorMarkers = new Map<string, THREE.Mesh>();

  private readonly obstacles: AABB[];
  private readonly worldBounds: AABB;
  private readonly interactables: Interactable[];

  private appliedTimeOfDay: TimeOfDay | null = null;
  private focused: Interactable | null = null;
  private x: number;
  private z: number;
  private facing = Math.PI;
  private walkPhase = 0;
  private walkAmount = 0;
  private zoom = 1;
  /** Giro atual da câmera em torno do jogador (rad) e o alvo do giro. */
  private cameraYaw = 0;
  private cameraYawTarget = 0;
  private readonly heldKeys = new Set<string>();
  private readonly cameraTarget = new THREE.Vector3();

  constructor(pixelRenderer: PixelRenderer, data: SceneData) {
    this.pixelRenderer = pixelRenderer;
    this.obstacles = data.obstacles;
    this.worldBounds = data.worldBounds;
    this.interactables = data.interactables;
    this.x = data.spawnPoint.x;
    this.z = data.spawnPoint.z;

    this.camera = new THREE.PerspectiveCamera(38, pixelRenderer.aspect, 0.5, 120);

    this.street = buildStreet();
    this.scene.add(this.street.group);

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
    if (frame.canAct) {
      this.handleCameraKeys(frame.keys);
      this.move(frame.deltaTime, frame.keys);
      this.focused = this.findNearestInteractable();
    } else {
      this.focused = null;
      this.walkAmount = 0;
    }

    animateWalk(this.player, this.walkPhase, this.walkAmount);
    this.fadeOccludingBuildings(frame.deltaTime);
    this.updatePlayerTransform();
    this.cameraYaw += (this.cameraYawTarget - this.cameraYaw) * Math.min(1, CAMERA_TURN_SPEED * frame.deltaTime);
    this.updateCamera(Math.min(1, CAMERA_FOLLOW_SPEED * frame.deltaTime));

    if (frame.timeOfDay !== this.appliedTimeOfDay) this.applyTimeOfDay(frame.timeOfDay);
    this.animateSirens(frame.elapsedSec);
    this.animateMarkers(frame.elapsedSec);
    this.animateRain(frame.deltaTime);
    this.flashlight.intensity = frame.flashlightOn ? 30 : 0;

    this.pixelRenderer.render(this.scene, this.camera);
  }

  public dispose(): void {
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
    this.x = resolveAxisAABB(this.x + stepX, this.z, stepX, 'x', PLAYER_RADIUS, this.obstacles, this.worldBounds);
    this.z = resolveAxisAABB(this.z + stepZ, this.x, stepZ, 'z', PLAYER_RADIUS, this.obstacles, this.worldBounds);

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
    const toCamera = this.screenToWorld(0, 1);
    const rise = CAMERA_OFFSET.y / CAMERA_OFFSET.z;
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

  private findNearestInteractable(): Interactable | null {
    let closest: Interactable | null = null;
    let closestDist = Infinity;
    for (const item of this.interactables) {
      const dist = Math.hypot(this.x - item.x, this.z - item.z);
      if (dist <= item.radius && dist < closestDist) {
        closest = item;
        closestDist = dist;
      }
    }
    return closest;
  }

  private groundHeightAt(z: number): number {
    return Math.abs(z) > ROAD_HALF_WIDTH ? SIDEWALK_HEIGHT : 0;
  }

  private updatePlayerTransform(): void {
    this.player.root.position.set(this.x, this.groundHeightAt(this.z), this.z);
    this.player.root.rotation.y = this.facing;
  }

  private updateCamera(lerpFactor: number): void {
    this.cameraTarget.x += (this.x - this.cameraTarget.x) * lerpFactor;
    this.cameraTarget.z += (this.z - this.cameraTarget.z) * lerpFactor;
    const back = this.screenToWorld(0, CAMERA_OFFSET.z * this.zoom);
    const ahead = this.screenToWorld(0, -0.5);
    this.camera.position.set(this.cameraTarget.x + back.x, CAMERA_OFFSET.y * this.zoom, this.cameraTarget.z + back.z);
    this.camera.lookAt(this.cameraTarget.x + ahead.x, 1, this.cameraTarget.z + ahead.z);

    // A sombra do sol cobre só a área ao redor do jogador
    const look = STREET_LOOKS[this.appliedTimeOfDay ?? 'dusk'];
    this.sun.target.position.set(this.cameraTarget.x, 0, this.cameraTarget.z);
    this.sun.position.copy(this.sun.target.position).add(look.sunDir);
  }

  private applyTimeOfDay(timeOfDay: TimeOfDay): void {
    const look = STREET_LOOKS[timeOfDay];
    this.appliedTimeOfDay = timeOfDay;
    this.ambient.intensity = look.ambient;
    this.ambient.color.set(look.ambientColor);
    this.sun.intensity = look.sun;
    this.sun.color.set(look.sunColor);
    for (const light of this.street.lampLights) light.intensity = look.lamps;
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
      mat.position.set(item.x, this.groundHeightAt(item.z) + 0.01, item.z);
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
