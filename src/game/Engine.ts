import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import { CaseManager } from './CaseManager';
import type { CaseObject } from './caseTypes';
import { Player } from './Player';
import { SceneLoader, type LoadedScene } from './SceneLoader';
import type { AABB, Interactable } from './types';

const CAMERA_FOLLOW_SPEED = 7;
const FPS_SAMPLE_INTERVAL_MS = 500;
const TRANSITION_FADE_MS = 220;

/** Core Three.js engine managing the 60 FPS loop, scene transitions, flashlight, and interactions. */
export class Engine {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly player: Player;
  private readonly caseManager: CaseManager;
  private readonly unsubscribeStore: () => void;
  private hemiLight!: THREE.HemisphereLight;
  private dirLight!: THREE.DirectionalLight;

  private currentLevelGroup: THREE.Group | null = null;
  private obstacles: AABB[] = [];
  private worldBounds: AABB = { minX: -36, maxX: 36, minZ: -16, maxZ: 16 };
  private interactables: Interactable[] = [];
  private occluders: THREE.Mesh[] = [];
  private activeInteractable: Interactable | null = null;
  private lastPrompt: string | null = null;
  private savedStreetPosition: THREE.Vector3 | null = null;
  private currentCameraOffset = new THREE.Vector3(0, 26, 18);

  private readonly raycaster = new THREE.Raycaster();
  private readonly rayTarget = new THREE.Vector3();
  private readonly rayDir = new THREE.Vector3();

  private animationFrameId: number | null = null;
  private transitionTimeoutId: number | null = null;
  private lastTimeMs = 0;
  private fpsAccumulatedTimeMs = 0;
  private fpsFrameCount = 0;
  private disposed = false;

  constructor(container: HTMLElement) {
    this.container = container;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1b2230);
    this.scene.fog = new THREE.Fog(0x1b2230, 50, 100);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 150);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.setupLighting();

    this.caseManager = new CaseManager();
    this.player = new Player();
    this.player.setFlashlightEnabled(useGameStore.getState().isFlashlightOn);
    this.scene.add(this.player.mesh);

    this.unsubscribeStore = useGameStore.subscribe((state, prevState) => {
      if (state.isFlashlightOn !== prevState.isFlashlightOn) {
        this.player.setFlashlightEnabled(state.isFlashlightOn);
      }
      if (
        (state.activeModal !== null && prevState.activeModal === null) ||
        (state.isNotebookOpen && !prevState.isNotebookOpen) ||
        (state.isBoardOpen && !prevState.isBoardOpen)
      ) {
        this.player.clearInput();
      }
    });

    const initialScene = this.createStreetScene();
    this.mountScene(initialScene);

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);

    this.lastTimeMs = performance.now();
    this.animationFrameId = requestAnimationFrame(this.loop);
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.9);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
    this.dirLight.position.set(16, 28, 18);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(2048, 2048);
    this.dirLight.shadow.camera.near = 5;
    this.dirLight.shadow.camera.far = 85;
    this.dirLight.shadow.camera.left = -42;
    this.dirLight.shadow.camera.right = 42;
    this.dirLight.shadow.camera.top = 24;
    this.dirLight.shadow.camera.bottom = -24;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);
  }

  private createStreetScene(spawnOverride?: THREE.Vector3): LoadedScene {
    return SceneLoader.buildStreetScene(
      this.caseManager,
      (locationId, returnPosition) => this.enterLocation(locationId, returnPosition),
      spawnOverride
    );
  }

  private enterLocation(locationId: string, returnPosition: THREE.Vector3): void {
    const location = this.caseManager.getLocationById(locationId);
    if (!location) return;

    this.savedStreetPosition = returnPosition.clone();

    this.transitionTo(() =>
      SceneLoader.buildInteriorScene(
        location,
        this.caseManager,
        () => this.exitToStreet(),
        {
          onInspectObject: (obj, locName) => this.handleInspectObject(obj, locName),
          onOpenAlarm: (obj, locName) => this.handleOpenAlarm(obj, locName),
          onOpenPc: (obj, locName) => this.handleOpenPc(obj, locName),
          onOpenWarrant: (obj) => {
            useGameStore.getState().openModal({
              type: 'warrant',
              title: obj.label,
            });
          },
        }
      )
    );
  }

  private handleInspectObject(obj: CaseObject, locationName: string): void {
    const store = useGameStore.getState();
    const clue = CaseManager.buildClue(obj, locationName);
    const timelineEvents = CaseManager.getTimelineEvents(obj);

    if (clue) store.collectClue(clue);
    if (timelineEvents.length > 0) store.addTimelineEvents(timelineEvents);

    store.openModal({
      type: 'inspect',
      objectKind: obj.kind,
      title: clue?.title ?? obj.label,
      description: clue?.description ?? '',
      category: clue?.category,
      locationName,
      isClueSaved: Boolean(clue),
    });
  }

  private handleOpenAlarm(obj: CaseObject, locationName: string): void {
    const store = useGameStore.getState();
    const clue = CaseManager.buildClue(obj, locationName);
    const timelineEvents = CaseManager.getTimelineEvents(obj);
    if (clue) store.collectClue(clue);
    if (timelineEvents.length > 0) store.addTimelineEvents(timelineEvents);

    store.openModal({
      type: 'alarm',
      title: obj.label,
      logs: obj.alarmLogs ?? [],
    });
  }

  private handleOpenPc(obj: CaseObject, locationName: string): void {
    const store = useGameStore.getState();
    const clue = CaseManager.buildClue(obj, locationName);
    const timelineEvents = CaseManager.getTimelineEvents(obj);

    store.openModal({
      type: 'pc',
      title: obj.label,
      hint: obj.pcConfig?.hint ?? '',
      password: obj.pcConfig?.password ?? '',
      emails: obj.pcConfig?.emails ?? [],
      clue,
      timelineEvents,
    });
  }

  private exitToStreet(): void {
    const returnPos = this.savedStreetPosition ?? undefined;
    this.transitionTo(() => this.createStreetScene(returnPos));
  }

  private transitionTo(buildSceneFn: () => LoadedScene): void {
    if (this.transitionTimeoutId !== null || this.disposed) return;

    const store = useGameStore.getState();
    store.setTransitioning(true);
    store.closeModal();
    this.setPromptIfChanged(null);
    this.activeInteractable = null;

    this.transitionTimeoutId = window.setTimeout(() => {
      this.transitionTimeoutId = null;
      if (this.disposed) return;

      if (this.currentLevelGroup) {
        this.scene.remove(this.currentLevelGroup);
        SceneLoader.disposeLevelGroup(this.currentLevelGroup);
        this.currentLevelGroup = null;
      }

      const nextScene = buildSceneFn();
      this.mountScene(nextScene);

      useGameStore.getState().setTransitioning(false);
    }, TRANSITION_FADE_MS);
  }

  private mountScene(loaded: LoadedScene): void {
    this.currentLevelGroup = loaded.group;
    this.scene.add(loaded.group);

    this.obstacles = loaded.obstacles;
    this.worldBounds = loaded.worldBounds;
    this.interactables = loaded.interactables;
    this.occluders = loaded.occluders;
    this.currentCameraOffset.copy(loaded.cameraOffset);

    this.hemiLight.intensity = loaded.isInterior ? 0.32 : 0.9;
    this.dirLight.intensity = loaded.isInterior ? 0.22 : 1.35;

    this.player.mesh.position.copy(loaded.spawnPoint);
    this.player.setFlashlightEnabled(useGameStore.getState().isFlashlightOn);
    this.camera.position.copy(loaded.spawnPoint).add(this.currentCameraOffset);
    this.camera.lookAt(loaded.spawnPoint.x, 0.8, loaded.spawnPoint.z);

    useGameStore.getState().setSceneName(loaded.sceneName);
  }

  private setPromptIfChanged(prompt: string | null): void {
    if (prompt !== this.lastPrompt) {
      this.lastPrompt = prompt;
      useGameStore.getState().setInteractionPrompt(prompt);
    }
  }

  private updateNearestInteractable(): void {
    const px = this.player.mesh.position.x;
    const pz = this.player.mesh.position.z;

    let closest: Interactable | null = null;
    let closestDist = Infinity;

    for (const item of this.interactables) {
      const dist = Math.hypot(px - item.x, pz - item.z);
      if (dist <= item.radius && dist < closestDist) {
        closest = item;
        closestDist = dist;
      }
    }

    this.activeInteractable = closest;
    this.setPromptIfChanged(closest ? closest.prompt : null);
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (event.repeat) return;

    const state = useGameStore.getState();

    if (state.activeModal !== null) {
      if (event.code === 'Escape') {
        state.closeModal();
      }
      return;
    }

    if (state.isNotebookOpen) {
      const activeTag = document.activeElement?.tagName;
      const isTypingInInput = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

      if (event.code === 'Escape') {
        state.setNotebookOpen(false);
        return;
      }
      if (!isTypingInInput && (event.code === 'KeyN' || event.code === 'Tab')) {
        if (event.code === 'Tab') event.preventDefault();
        state.setNotebookOpen(false);
      }
      return;
    }

    if (state.isBoardOpen) {
      const activeTag = document.activeElement?.tagName;
      const isTypingInInput = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

      if (event.code === 'Escape') {
        if (state.isNotebookOpen) {
          state.setNotebookOpen(false);
        } else {
          state.setBoardOpen(false);
        }
        return;
      }
      if (!isTypingInInput && event.code === 'KeyN') {
        state.toggleNotebook();
        return;
      }
      if (!isTypingInInput && event.code === 'KeyQ') {
        state.setBoardOpen(false);
      }
      return;
    }

    if (state.isTransitioning) return;

    if (event.code === 'Tab' || event.code === 'KeyN') {
      if (event.code === 'Tab') event.preventDefault();
      state.toggleNotebook();
      return;
    }

    if (event.code === 'KeyQ') {
      state.toggleBoard();
      return;
    }

    if (event.code === 'KeyF') {
      state.toggleFlashlight();
      return;
    }

    if (event.code === 'KeyE' && this.activeInteractable) {
      this.activeInteractable.onInteract();
    }
  };

  private loop = (nowMs: number): void => {
    if (this.disposed) return;

    const rawDeltaMs = nowMs - this.lastTimeMs;
    this.lastTimeMs = nowMs;
    const deltaTime = Math.min(rawDeltaMs / 1000, 0.05);

    const { isTransitioning, isNotebookOpen, isBoardOpen, activeModal } =
      useGameStore.getState();

    if (isTransitioning || isNotebookOpen || isBoardOpen || activeModal !== null) {
      this.activeInteractable = null;
      this.setPromptIfChanged(null);
    } else {
      this.player.update(deltaTime, this.obstacles, this.worldBounds);
      this.updateNearestInteractable();
    }

    const desiredCameraPos = new THREE.Vector3(
      this.player.mesh.position.x + this.currentCameraOffset.x,
      this.currentCameraOffset.y,
      this.player.mesh.position.z + this.currentCameraOffset.z
    );
    this.camera.position.lerp(
      desiredCameraPos,
      Math.min(1, CAMERA_FOLLOW_SPEED * deltaTime)
    );
    this.camera.lookAt(
      this.player.mesh.position.x,
      0.8,
      this.player.mesh.position.z
    );

    this.updateBuildingOcclusion(deltaTime);

    this.renderer.render(this.scene, this.camera);

    this.fpsAccumulatedTimeMs += rawDeltaMs;
    this.fpsFrameCount += 1;
    if (this.fpsAccumulatedTimeMs >= FPS_SAMPLE_INTERVAL_MS) {
      const fps = Math.round((this.fpsFrameCount * 1000) / this.fpsAccumulatedTimeMs);
      useGameStore.getState().setFps(fps);
      this.fpsAccumulatedTimeMs = 0;
      this.fpsFrameCount = 0;
    }

    this.animationFrameId = requestAnimationFrame(this.loop);
  };

  private updateBuildingOcclusion(deltaTime: number): void {
    if (this.occluders.length === 0) return;

    this.rayTarget.set(
      this.player.mesh.position.x,
      1.0,
      this.player.mesh.position.z
    );
    this.rayDir.subVectors(this.rayTarget, this.camera.position);
    const distance = this.rayDir.length();
    if (distance <= 0.001) return;

    this.rayDir.divideScalar(distance);
    this.raycaster.set(this.camera.position, this.rayDir);
    this.raycaster.near = 0;
    this.raycaster.far = distance;

    const hits = this.raycaster.intersectObjects(this.occluders, false);
    const hitMeshes = new Set<THREE.Object3D>(hits.map((h) => h.object));
    const fadeStep = Math.min(1, 10 * deltaTime);

    for (const mesh of this.occluders) {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const targetOpacity = hitMeshes.has(mesh) ? 0.25 : 1.0;
      mat.opacity += (targetOpacity - mat.opacity) * fadeStep;
      if (Math.abs(mat.opacity - targetOpacity) < 0.01) {
        mat.opacity = targetOpacity;
      }
      const isFaded = mat.opacity < 0.99;
      if (mat.transparent !== isFaded) {
        mat.transparent = isFaded;
        mat.depthWrite = !isFaded;
        mat.needsUpdate = true;
      }
    }
  }

  private handleResize = (): void => {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public dispose(): void {
    this.disposed = true;
    this.unsubscribeStore();
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    if (this.transitionTimeoutId !== null) {
      clearTimeout(this.transitionTimeoutId);
      this.transitionTimeoutId = null;
    }
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    if (this.currentLevelGroup) {
      this.scene.remove(this.currentLevelGroup);
      SceneLoader.disposeLevelGroup(this.currentLevelGroup);
      this.currentLevelGroup = null;
    }
    this.player.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
