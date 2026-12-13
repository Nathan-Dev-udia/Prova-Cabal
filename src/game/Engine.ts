import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import { CaseManager } from './CaseManager';
import { Player } from './Player';
import { SceneLoader, type LoadedScene } from './SceneLoader';
import type { AABB, Interactable } from './types';

const CAMERA_FOLLOW_SPEED = 7;
const FPS_SAMPLE_INTERVAL_MS = 500;
const TRANSITION_FADE_MS = 220;

/** Core Three.js engine managing the 60 FPS loop, scene transitions, interactions, and FPS telemetry. */
export class Engine {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly player: Player;
  private readonly caseManager: CaseManager;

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
    this.scene.add(this.player.mesh);

    const initialScene = this.createStreetScene();
    this.mountScene(initialScene);

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);

    this.lastTimeMs = performance.now();
    this.animationFrameId = requestAnimationFrame(this.loop);
  }

  private setupLighting(): void {
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.9);
    this.scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
    dirLight.position.set(16, 28, 18);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 85;
    dirLight.shadow.camera.left = -42;
    dirLight.shadow.camera.right = 42;
    dirLight.shadow.camera.top = 24;
    dirLight.shadow.camera.bottom = -24;
    dirLight.shadow.bias = -0.0005;
    dirLight.shadow.normalBias = 0.02;
    this.scene.add(dirLight);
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
        (clue) => {
          useGameStore.getState().collectClue(clue);
          this.refreshActivePrompt();
        },
        (label) => {
          useGameStore
            .getState()
            .setInspectionNotice(`Nada de relevante encontrado em "${label}".`);
        }
      )
    );
  }

  private exitToStreet(): void {
    const returnPos = this.savedStreetPosition ?? undefined;
    this.transitionTo(() => this.createStreetScene(returnPos));
  }

  private transitionTo(buildSceneFn: () => LoadedScene): void {
    if (this.transitionTimeoutId !== null || this.disposed) return;

    const store = useGameStore.getState();
    store.setTransitioning(true);
    store.clearRecentClue();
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

    this.player.mesh.position.copy(loaded.spawnPoint);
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

  private refreshActivePrompt(): void {
    this.setPromptIfChanged(this.activeInteractable?.prompt ?? null);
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

    if (event.code === 'Tab' || event.code === 'KeyN') {
      if (event.code === 'Tab') event.preventDefault();
      if (!state.isTransitioning) {
        state.toggleNotebook();
      }
      return;
    }

    if (event.code === 'Escape') {
      if (state.isNotebookOpen) {
        state.setNotebookOpen(false);
      } else if (state.recentClue || state.inspectionNotice) {
        state.clearRecentClue();
      }
      return;
    }

    if (event.code === 'KeyE') {
      if (!state.isTransitioning && !state.isNotebookOpen && this.activeInteractable) {
        this.activeInteractable.onInteract();
      }
    }
  };

  private loop = (nowMs: number): void => {
    if (this.disposed) return;

    const rawDeltaMs = nowMs - this.lastTimeMs;
    this.lastTimeMs = nowMs;
    const deltaTime = Math.min(rawDeltaMs / 1000, 0.05);

    const { isTransitioning, isNotebookOpen } = useGameStore.getState();

    if (isTransitioning || isNotebookOpen) {
      this.activeInteractable = null;
      this.setPromptIfChanged(null);
    } else {
      this.player.update(deltaTime, this.obstacles, this.worldBounds);
      this.updateNearestInteractable();
    }

    // Smooth top-down camera follow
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

    // Update FPS in Zustand only every 500ms to avoid 60 FPS React re-renders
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
