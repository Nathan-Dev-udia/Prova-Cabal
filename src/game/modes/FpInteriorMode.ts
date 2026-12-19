import * as THREE from 'three';
import type { TimeOfDay } from '../../store/useGameStore';
import type { CaseLocation, CaseObject } from '../caseTypes';
import { resolveAxisAABB } from '../collision';
import { buildCasa14Decor } from '../interior/casa14Decor';
import { buildCasa18Decor } from '../interior/casa18Decor';
import { HeldToolView } from '../interior/HeldToolView';
import { Inspection, type InspectionView } from '../interior/Inspection';
import { buildCaseObjectMesh, type RoomBounds } from '../interior/interiorObjects';
import {
  buildPrecinctDecor,
  getPrecinctFloorY,
  PRECINCT_WALL_H,
} from '../interior/precinctDecor';
import type { PixelRenderer } from '../render/PixelRenderer';
import { makePixelTexture } from '../render/pixelTextures';
import type { SceneData } from '../scenes/sceneData';
import type { AABB, Interactable } from '../types';
import { disposeObjectTree, type GameMode, type ModeFrame } from './GameMode';

const EYE_HEIGHT = 1.62;
const WALL_H = 2.6;
const WALL_T = 0.4;
const WALK_SPEED = 3.0;
const RUN_SPEED = 5.2;
const PLAYER_RADIUS = 0.3;
const INTERACT_DISTANCE = 2.4;
const LOOK_SENSITIVITY = 0.0022;
const MAX_PITCH = 1.45;

interface TimeOfDayLook {
  ambient: number;
  ambientColor: string;
  ceiling: number;
  sky: number;
  skyColor: string;
  background: string;
}

const TIME_LOOKS: Record<TimeOfDay, TimeOfDayLook> = {
  day: { ambient: 1.0, ambientColor: '#d8dde6', ceiling: 0, sky: 1.4, skyColor: '#fff2d6', background: '#9fb4c9' },
  dusk: { ambient: 0.4, ambientColor: '#8f8aa8', ceiling: 4, sky: 0.7, skyColor: '#ffad73', background: '#3a3450' },
  night: { ambient: 0.16, ambientColor: '#5a6f9e', ceiling: 1.1, sky: 0.55, skyColor: '#6d8fd6', background: '#060a13' },
};

/** Luzes de teto por local. */
function getCeilingLightSpecs(loc: CaseLocation): { x: number; z: number; color: string }[] {
  if (loc.locationKind === 'precinct') {
    if (loc.id === 'casa_18') {
    return [
      { x: -4.4, z: 4.5, color: '#ffe6a8' },
      { x: 4.6, z: 4.4, color: '#ffe0a0' },
      { x: 5.1, z: -0.4, color: '#ffe6a8' },
      { x: 5.1, z: -4.6, color: '#f0f7ff' },
      { x: -6.1, z: -0.35, color: '#e6f2ff' },
      { x: -5.4, z: -4.6, color: '#ffdfb8' },
      { x: -0.3, z: -4.6, color: '#ffdca0' },
    ];
  }
  return [
      { x: 0, z: -2.5, color: '#cfe8ff' },
      { x: 0, z: 3.4, color: '#ffe6a8' },
    ];
  }
  if (loc.id === 'casa_18') {
    return [
      { x: -4.4, z: 4.5, color: '#ffe6a8' },
      { x: 4.6, z: 4.4, color: '#ffe0a0' },
      { x: 5.1, z: -0.4, color: '#ffe6a8' },
      { x: 5.1, z: -4.6, color: '#f0f7ff' },
      { x: -6.1, z: -0.35, color: '#e6f2ff' },
      { x: -5.4, z: -4.6, color: '#ffdfb8' },
      { x: -0.3, z: -4.6, color: '#ffdca0' },
    ];
  }
  return [
    { x: -4.8, z: 4.5, color: '#ffe6a8' },
    { x: 4.5, z: 4.8, color: '#ffe6a8' },
    { x: -0.7, z: -4.1, color: '#ffdca0' },
    { x: 4.8, z: -4.1, color: '#ffe0b2' },
    { x: 5.7, z: 0.6, color: '#e6f2ff' },
    { x: -5.5, z: -0.6, color: '#f0f5fa' },
    { x: -5.5, z: -5.1, color: '#eef2f7' },
  ];
}

/**
 * Interior em primeira pessoa: monta o cômodo a partir do JSON do caso,
 * controla câmera/colisão e faz raycast de interação a partir do centro da tela.
 */
export class FpInteriorMode implements GameMode {
  public readonly usesPointerLock = true;

  private readonly pixelRenderer: PixelRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly raycaster = new THREE.Raycaster();
  private readonly screenCenter = new THREE.Vector2(0, 0);

  private readonly obstacles: AABB[];
  private readonly worldBounds: AABB;
  private readonly interactablesById = new Map<string, Interactable>();
  /** Alvos do raycast: caixas invisíveis dos interativos + paredes (que bloqueiam). */
  private readonly pickTargets: THREE.Object3D[] = [];

  private readonly ambient: THREE.AmbientLight;
  private readonly skyLight: THREE.DirectionalLight;
  private readonly ceilingLights: THREE.PointLight[] = [];
  private readonly flashlight: THREE.SpotLight;

  /** Modelos dos objetos do caso, por id, para a animação de exame. */
  private readonly objectGroups = new Map<string, THREE.Group>();
  private readonly inspection: Inspection;
  private readonly heldToolView = new HeldToolView();
  private readonly restPosition = new THREE.Vector3();
  private readonly restQuaternion = new THREE.Quaternion();

  private appliedTimeOfDay: TimeOfDay | null = null;
  private focused: Interactable | null = null;
  private x: number;
  private z: number;
  private floorY = 0;
  private readonly isTwoStoryPrecinct: boolean;
  private yaw = 0;
  private pitch = 0;
  private bobTime = 0;
  private aiming = false;

  constructor(pixelRenderer: PixelRenderer, data: SceneData) {
    if (!data.location) throw new Error('FpInteriorMode requires a location');
    const location = data.location;

    this.pixelRenderer = pixelRenderer;
    this.obstacles = data.obstacles;
    this.worldBounds = data.worldBounds;
    for (const item of data.interactables) {
      this.interactablesById.set(item.id, item);
    }
    this.x = data.spawnPoint.x;
    this.z = data.spawnPoint.z;
    this.isTwoStoryPrecinct =
      location.id === 'delegacia_2dp' && location.roomSize.width >= 18;

    this.camera = new THREE.PerspectiveCamera(72, pixelRenderer.aspect, 0.05, 60);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);
    this.inspection = new Inspection(this.camera);

    this.ambient = new THREE.AmbientLight('#ffffff', 0.3);
    this.scene.add(this.ambient);

    const room: RoomBounds = {
      halfW: location.roomSize.width / 2,
      halfD: location.roomSize.depth / 2,
    };

    // Luz do céu (lua/sol) entrando pelos fundos, sem sombra para manter o custo baixo
    this.skyLight = new THREE.DirectionalLight('#ffffff', 0.5);
    this.skyLight.position.set(2, 6, -room.halfD - 6);
    this.skyLight.target.position.set(0, 0, -room.halfD + 3);
    this.scene.add(this.skyLight, this.skyLight.target);

    this.flashlight = new THREE.SpotLight('#fff1d6', 0, 16, Math.PI / 7.5, 0.45, 1.3);
    this.flashlight.position.set(0.15, -0.12, 0);
    this.flashlight.castShadow = true;
    this.flashlight.shadow.mapSize.set(512, 512);
    this.flashlight.shadow.camera.near = 0.1;
    this.flashlight.shadow.bias = -0.002;
    const flashTarget = new THREE.Object3D();
    flashTarget.position.set(0, -0.1, -1);
    this.camera.add(this.flashlight, flashTarget);
    this.flashlight.target = flashTarget;

    this.raycaster.far = INTERACT_DISTANCE;

    this.buildRoom(location, room);
    this.updateCamera();
    this.pixelRenderer.compile(this.scene, this.camera);
  }

  /** Posiciona a câmera diretamente (atalho de desenvolvimento; ângulos em graus). */
  public setPose(x: number, z: number, yawDeg: number, pitchDeg: number): void {
    this.x = x;
    this.z = z;
    this.yaw = (yawDeg * Math.PI) / 180;
    this.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, (pitchDeg * Math.PI) / 180));
    this.updateCamera();
  }

  public setCameraAiming(aiming: boolean): void {
    this.aiming = aiming;
  }

  public get isCameraViewfinderReady(): boolean {
    return this.heldToolView.isViewfinderReady;
  }

  public look(movementX: number, movementY: number): void {
    const sens = LOOK_SENSITIVITY * (this.aiming ? 0.55 : 1);
    this.yaw -= movementX * sens;
    this.pitch -= movementY * sens;
    this.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, this.pitch));
  }

  public onResize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  public getFocusedInteractable(): Interactable | null {
    return this.focused;
  }

  public step(frame: ModeFrame): void {
    if (this.inspection.isActive) {
      this.focused = null;
      this.inspection.update(frame.deltaTime, this.restPosition, this.restQuaternion);
    } else if (frame.canAct) {
      this.move(frame.deltaTime, frame.keys);
      this.focused = this.pick();
    } else {
      this.focused = null;
    }

    this.heldToolView.update(
      this.camera,
      this.inspection.isActive ? 'none' : frame.equippedTool,
      this.aiming && !this.inspection.isActive,
      frame.flashlightOn,
      this.bobTime,
      frame.deltaTime
    );

    const targetFov = 72 - (72 - 48) * this.heldToolView.aimBlend;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    if (frame.timeOfDay !== this.appliedTimeOfDay) this.applyTimeOfDay(frame.timeOfDay);
    if (frame.equippedTool === 'flashlight' && frame.flashlightOn) {
      this.flashlight.color.set('#fff1d6');
      this.flashlight.intensity = 28;
      this.flashlight.angle = Math.PI / 7.5;
      this.flashlight.distance = 16;
    } else if (frame.equippedTool === 'blacklight' && frame.flashlightOn) {
      this.flashlight.color.set('#7c3aed');
      this.flashlight.intensity = 30;
      this.flashlight.angle = Math.PI / 6.2;
      this.flashlight.distance = 12;
    } else {
      this.flashlight.intensity = 0;
    }
    this.pixelRenderer.render(
      this.scene,
      this.camera,
      this.inspection.overlay ?? this.heldToolView.overlay
    );
    this.inspection.afterRender();
  }

  /** Anima o exame de um objeto; `onPhoto` recebe a foto quando a animação termina. */
  public beginInspection(obj: CaseObject, onPhoto: (dataUrl: string) => void): InspectionView {
    const group = this.objectGroups.get(obj.id);
    if (!group) return 'focus';
    this.bobTime = 0;
    this.updateCamera();
    this.restPosition.copy(this.camera.position);
    this.restQuaternion.copy(this.camera.quaternion);
    return this.inspection.begin(obj.kind, group, this.restPosition, (centerX) =>
      onPhoto(this.pixelRenderer.capture(centerX))
    );
  }

  public endInspection(): void {
    if (this.inspection.isActive) this.inspection.end();
  }

  public dragInspection(dx: number, dy: number): void {
    if (this.inspection.isActive) this.inspection.drag(dx, dy);
  }

  public zoomInspection(deltaY: number): void {
    if (this.inspection.isActive) this.inspection.zoomBy(deltaY);
  }

  public dispose(): void {
    this.inspection.dispose();
    this.heldToolView.dispose();
    disposeObjectTree(this.scene);
  }

  private move(deltaTime: number, keys: ReadonlySet<string>): void {
    let forward = 0;
    let strafe = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) forward += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) forward -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1;

    if (forward !== 0 || strafe !== 0) {
      const sin = Math.sin(this.yaw);
      const cos = Math.cos(this.yaw);
      let dx = -sin * forward + cos * strafe;
      let dz = -cos * forward - sin * strafe;
      const len = Math.hypot(dx, dz);
      dx /= len;
      dz /= len;

      const running = keys.has('ShiftLeft') || keys.has('ShiftRight');
      const speed = (running ? RUN_SPEED : WALK_SPEED) * (this.aiming ? 0.55 : 1);
      const stepX = dx * speed * deltaTime;
      const stepZ = dz * speed * deltaTime;

      const activeObstacles = this.isTwoStoryPrecinct
        ? this.obstacles.filter(
            (b) =>
              (b.minY === undefined || this.floorY + 1.6 > b.minY) &&
              (b.maxY === undefined || this.floorY + 0.35 < b.maxY)
          )
        : this.obstacles;

      this.x = resolveAxisAABB(this.x + stepX, this.z, stepX, 'x', PLAYER_RADIUS, activeObstacles, this.worldBounds);
      this.z = resolveAxisAABB(this.z + stepZ, this.x, stepZ, 'z', PLAYER_RADIUS, activeObstacles, this.worldBounds);
      if (this.isTwoStoryPrecinct) {
        this.floorY = getPrecinctFloorY(this.x, this.z, this.floorY);
      }
      this.bobTime += deltaTime * (running ? 13 : 9);
    } else {
      this.bobTime = 0;
    }

    this.updateCamera();
  }

  /** Interativo sob a mira (centro da tela), até a distância de alcance. */
  private pick(): Interactable | null {
    this.raycaster.setFromCamera(this.screenCenter, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickTargets, false);
    if (hits.length === 0) return null;
    const id = hits[0].object.userData.interactId as string | undefined;
    return id ? (this.interactablesById.get(id) ?? null) : null;
  }

  private updateCamera(): void {
    const bob = this.bobTime > 0 ? Math.sin(this.bobTime) * 0.025 : 0;
    this.camera.position.set(this.x, this.floorY + EYE_HEIGHT + bob, this.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  private applyTimeOfDay(timeOfDay: TimeOfDay): void {
    const look = TIME_LOOKS[timeOfDay];
    this.appliedTimeOfDay = timeOfDay;
    this.ambient.intensity = look.ambient;
    this.ambient.color.set(look.ambientColor);
    this.skyLight.intensity = look.sky;
    this.skyLight.color.set(look.skyColor);
    for (const light of this.ceilingLights) light.intensity = look.ceiling;
    this.scene.background = new THREE.Color(look.background);
    this.scene.fog = this.isTwoStoryPrecinct
      ? new THREE.Fog(look.background, 14, 34)
      : new THREE.Fog(look.background, 9, 26);
  }

  private addPickTarget(object: THREE.Object3D, interactId?: string): void {
    if (interactId) object.userData.interactId = interactId;
    this.pickTargets.push(object);
  }

  private addWall(material: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number): void {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    wall.position.set(x, y, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    this.scene.add(wall);
    this.addPickTarget(wall);
  }

  private addFloorPatch(material: THREE.Material, w: number, d: number, x: number, z: number, y: number): void {
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(x, y, z);
    patch.receiveShadow = true;
    this.scene.add(patch);
  }

  private buildRoom(loc: CaseLocation, room: RoomBounds): void {
    const { width, depth } = loc.roomSize;
    const { halfW, halfD } = room;
    const isPrecinct = loc.locationKind === 'precinct';
    const wallH = this.isTwoStoryPrecinct ? PRECINCT_WALL_H : WALL_H;

    // Piso: tacos na Casa 14, ladrilho na 2ª DP (≈32 px por metro)
    const floorMat = new THREE.MeshLambertMaterial({
      map: isPrecinct
        ? makePixelTexture('#4b5563', 'tiles', width / 1.5, depth / 1.5, 3)
        : makePixelTexture('#6b4630', 'planks', width / 1.2, depth / 1.2, 11),
    });
    this.addFloorPatch(floorMat, width, depth, 0, 0, 0);

    // Zonas de piso e tapetes (mesmas áreas do interior antigo; depois irão para o JSON)
    if (loc.id === 'casa_14') {
      const tileMat = new THREE.MeshLambertMaterial({ map: makePixelTexture('#5a6573', 'tiles', 4, 9, 5) });
      this.addFloorPatch(tileMat, 4.0, 9.0, -5.5, -2.5, 0.003);
      const bathMat = new THREE.MeshLambertMaterial({ map: makePixelTexture('#8fa4b8', 'tiles', 5, 5, 6) });
      this.addFloorPatch(bathMat, 3.6, 3.6, 5.7, 0.6, 0.003);
      const officeRugMat = new THREE.MeshLambertMaterial({ map: makePixelTexture('#6b2838', 'rug', 2, 1.5, 9) });
      this.addFloorPatch(officeRugMat, 4.2, 3.8, -0.7, -3.5, 0.005);
      const livingRugMat = new THREE.MeshLambertMaterial({ map: makePixelTexture('#3b4b59', 'rug', 2, 1.5, 14) });
      this.addFloorPatch(livingRugMat, 3.6, 2.8, -5.2, 4.6, 0.005);
      const bedroomRugMat = new THREE.MeshLambertMaterial({ map: makePixelTexture('#5c4338', 'rug', 2, 1.5, 19) });
      this.addFloorPatch(bedroomRugMat, 2.6, 2.0, 4.9, -4.4, 0.005);
    } else if (loc.id === 'casa_18') {
      const kitchenTileMat = new THREE.MeshLambertMaterial({ map: makePixelTexture('#cad5e0', 'tiles', 6, 5, 21) });
      this.addFloorPatch(kitchenTileMat, 5.8, 4.8, 5.1, -4.6, 0.003);
      const bathTileMat = new THREE.MeshLambertMaterial({ map: makePixelTexture('#a3b8cc', 'tiles', 4, 4, 24) });
      this.addFloorPatch(bathTileMat, 3.8, 3.7, -6.1, -0.35, 0.003);
      const livingRugMat = new THREE.MeshLambertMaterial({ map: makePixelTexture('#692331', 'rug', 2, 1.5, 29) });
      this.addFloorPatch(livingRugMat, 4.2, 3.2, -4.8, 4.6, 0.005);
      const diningRugMat = new THREE.MeshLambertMaterial({ map: makePixelTexture('#5a4332', 'rug', 2, 1.5, 31) });
      this.addFloorPatch(diningRugMat, 3.8, 3.0, 4.6, 4.4, 0.005);
      const officeRugMat = new THREE.MeshLambertMaterial({ map: makePixelTexture('#2e4736', 'rug', 2, 1.5, 33) });
      this.addFloorPatch(officeRugMat, 3.4, 3.0, -0.3, -4.6, 0.005);
      const nairRugMat = new THREE.MeshLambertMaterial({ map: makePixelTexture('#4e5d6c', 'rug', 2, 1.5, 35) });
      this.addFloorPatch(nairRugMat, 1.6, 1.2, -5.6, -5.2, 0.005);
    } else if (isPrecinct && !this.isTwoStoryPrecinct) {
      const rugMat = new THREE.MeshLambertMaterial({ map: makePixelTexture('#1e3a5f', 'rug', 2, 1.5, 4) });
      this.addFloorPatch(rugMat, 6.4, 4.4, 0, -2.5, 0.005);
    }

    // Teto
    const ceilingMat = new THREE.MeshLambertMaterial({
      map: makePixelTexture('#8b867a', 'plaster', width / 2, depth / 2, 2),
    });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = wallH;
    this.scene.add(ceiling);

    // Paredes externas
    const wallMat = new THREE.MeshLambertMaterial({
      map: makePixelTexture(isPrecinct ? '#7d8796' : '#a39a88', 'plaster', 6, 2, 13),
    });
    this.addWall(wallMat, WALL_T, wallH, depth + WALL_T * 2, -halfW - WALL_T / 2, wallH / 2, 0);
    this.addWall(wallMat, WALL_T, wallH, depth + WALL_T * 2, halfW + WALL_T / 2, wallH / 2, 0);
    this.addWall(wallMat, width + WALL_T * 2, wallH, WALL_T, 0, wallH / 2, halfD + WALL_T / 2);

    // Parede norte, com abertura se houver janela nos fundos
    const windowObj = loc.objects.find((o) => o.kind === 'window' && o.position.z < -halfD + 1.5);
    const northZ = -halfD - WALL_T / 2;
    if (windowObj) {
      const gapMin = windowObj.position.x - windowObj.size.width / 2;
      const gapMax = windowObj.position.x + windowObj.size.width / 2;
      const left = gapMin - (-halfW - WALL_T);
      const right = halfW + WALL_T - gapMax;
      this.addWall(wallMat, left, wallH, WALL_T, -halfW - WALL_T + left / 2, wallH / 2, northZ);
      this.addWall(wallMat, right, wallH, WALL_T, gapMax + right / 2, wallH / 2, northZ);
      this.addWall(wallMat, gapMax - gapMin, 0.8, WALL_T, (gapMin + gapMax) / 2, 0.4, northZ);
      this.addWall(wallMat, gapMax - gapMin, wallH - 2.3, WALL_T, (gapMin + gapMax) / 2, (wallH + 2.3) / 2, northZ);
      this.buildBackyard(width, halfD);
    } else {
      this.addWall(wallMat, width + WALL_T * 2, wallH, WALL_T, 0, wallH / 2, northZ);
    }

    // Divisórias internas do JSON
    for (const wall of loc.interiorWalls ?? []) {
      const h = wall.height ?? wallH;
      this.addWall(wallMat, wall.width, h, wall.depth, wall.x, h / 2, wall.z);
    }

    if (loc.id === 'casa_14') {
      this.scene.add(buildCasa14Decor());
    } else if (loc.id === 'casa_18') {
      this.scene.add(buildCasa18Decor());
    } else if (this.isTwoStoryPrecinct) {
      this.scene.add(buildPrecinctDecor());
    }

    // Porta de saída (interativa)
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.1, 0.08), new THREE.MeshLambertMaterial({ color: '#5a3a22' }));
    door.position.set(loc.exitDoor.x, 1.05, halfD - 0.04);
    door.receiveShadow = true;
    this.scene.add(door);
    const knob = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), new THREE.MeshLambertMaterial({ color: '#c9a227' }));
    knob.position.set(loc.exitDoor.x + 0.38, 1.0, halfD - 0.1);
    this.scene.add(knob);
    this.addPickTarget(door, `exit_${loc.id}`);

    // Objetos do caso
    for (const obj of loc.objects) {
      const group = buildCaseObjectMesh(obj, room);
      this.scene.add(group);
      this.objectGroups.set(obj.id, group);

      const interactId = `obj_${obj.id}`;
      if (!this.interactablesById.has(interactId)) continue;

      // Caixa invisível um pouco maior que o objeto: mira mais tolerante em objetos finos
      group.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(group);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      size.x = Math.max(size.x, 0.25) + 0.1;
      size.y = Math.max(size.y, 0.2) + 0.1;
      size.z = Math.max(size.z, 0.25) + 0.1;
      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(size.x, size.y, size.z),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.copy(center);
      this.scene.add(hitbox);
      this.addPickTarget(hitbox, interactId);
    }

    // Luzes de teto com luminária visível
    const fixtureMat = new THREE.MeshBasicMaterial({ color: '#fff3d1' });
    if (this.isTwoStoryPrecinct) {
      const rodMat = new THREE.MeshLambertMaterial({ color: '#1e293b' });
      const precinctLights: {
        x: number;
        y: number;
        z: number;
        color: string;
        dist: number;
        mode: 'slab' | 'pendant' | 'ceiling';
      }[] = [
        // Sob laje do mezanino (y = 2.46, rente à face inferior da laje em y = 2.48)
        { x: -7.1, y: 2.46, z: -5.8, color: '#e0f2fe', dist: 10, mode: 'slab' },
        { x: -7.1, y: 2.46, z: 1.5, color: '#dbeafe', dist: 11, mode: 'slab' },
        { x: 6.8, y: 2.46, z: -4.0, color: '#e0f2fe', dist: 12, mode: 'slab' },
        // Pé-direito duplo: pendentes com haste presa ao teto real (y = 5.4)
        { x: 0, y: 3.6, z: 5.2, color: '#ffe6a8', dist: 14, mode: 'pendant' },
        { x: -1.6, y: 3.6, z: 0.4, color: '#dbeafe', dist: 14, mode: 'pendant' },
        { x: 6.8, y: 3.6, z: 0.4, color: '#e0f2fe', dist: 14, mode: 'pendant' },
        // Andar superior: rente ao teto (y = wallH)
        { x: -7.9, y: wallH - 0.25, z: -3.4, color: '#fde68a', dist: 11, mode: 'ceiling' },
        { x: -7.9, y: wallH - 0.25, z: 1.8, color: '#e2e8f0', dist: 10, mode: 'ceiling' },
        { x: 6.6, y: wallH - 0.25, z: -4.4, color: '#fde68a', dist: 11, mode: 'ceiling' },
        { x: 0, y: wallH - 0.25, z: -1.0, color: '#cfe8ff', dist: 15, mode: 'ceiling' },
      ];
      for (const spec of precinctLights) {
        const light = new THREE.PointLight(spec.color, 0, spec.dist, 1.4);
        light.position.set(spec.x, spec.mode === 'slab' ? spec.y - 0.15 : spec.y - 0.1, spec.z);
        this.scene.add(light);
        this.ceilingLights.push(light);

        const fixtureY = spec.mode === 'ceiling' ? wallH - 0.02 : spec.y;
        const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.6), fixtureMat);
        fixture.position.set(spec.x, fixtureY, spec.z);
        this.scene.add(fixture);

        if (spec.mode === 'pendant') {
          const rodH = wallH - fixtureY;
          const rod = new THREE.Mesh(new THREE.BoxGeometry(0.04, rodH, 0.04), rodMat);
          rod.position.set(spec.x, fixtureY + rodH / 2, spec.z);
          this.scene.add(rod);
        }
      }
    } else {
      for (const spec of getCeilingLightSpecs(loc)) {
        const light = new THREE.PointLight(spec.color, 0, 9, 1.6);
        light.position.set(spec.x, wallH - 0.25, spec.z);
        this.scene.add(light);
        this.ceilingLights.push(light);
        const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.5), fixtureMat);
        fixture.position.set(spec.x, wallH - 0.02, spec.z);
        this.scene.add(fixture);
      }
    }
  }

  /** Quintal dos fundos visível pela janela quebrada (onde caem os cacos). */
  private buildBackyard(width: number, halfD: number): void {
    const yardDepth = 8;
    const grass = new THREE.MeshLambertMaterial({
      map: makePixelTexture('#2c4a2e', 'grass', (width + 8) / 1.5, yardDepth / 1.5, 21),
    });
    this.addFloorPatch(grass, width + 8, yardDepth, 0, -halfD - WALL_T - yardDepth / 2 + 0.2, -0.002);
    const muroMat = new THREE.MeshLambertMaterial({ map: makePixelTexture('#8a8174', 'concrete', 10, 1, 17) });
    const muro = new THREE.Mesh(new THREE.BoxGeometry(width + 8, 2.2, 0.3), muroMat);
    muro.position.set(0, 1.1, -halfD - yardDepth);
    muro.receiveShadow = true;
    this.scene.add(muro);
  }
}
