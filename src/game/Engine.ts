import { useGameStore } from '../store/useGameStore';
import { CaseManager } from './CaseManager';
import type { CaseObject } from './caseTypes';
import type { IsoFacingDir, WalkFrame } from './iso/isoCharacters';
import { IsoLightingLayer } from './iso/isoLighting';
import {
  resolveAxisAABB,
  screenInputToWorldDir,
  worldToIso,
} from './iso/isoMath';
import {
  buildIsoInteriorScene,
  buildIsoStreetScene,
  renderIsoScene,
  type IsoSceneData,
} from './iso/isoScenes';
import type { Interactable } from './types';

const CAMERA_FOLLOW_SPEED = 7;
const FPS_SAMPLE_INTERVAL_MS = 500;
const TRANSITION_FADE_MS = 220;
const PLAYER_HALF_EXTENT = 0.42;
const MOVE_SPEED = 7.5;

/** Motor 2D Isométrico em Canvas HTML5 para o loop principal, iluminação, chuva e interações. */
export class Engine {
  private readonly container: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly lightingLayer: IsoLightingLayer;
  private readonly caseManager: CaseManager;
  private readonly unsubscribeStore: () => void;
  private readonly resizeObserver: ResizeObserver | null = null;

  private viewportWidth = 1280;
  private viewportHeight = 720;
  private dpr = 1;

  private currentScene!: IsoSceneData;
  private savedStreetPosition: { x: number; z: number } | null = null;
  private activeInteractable: Interactable | null = null;
  private lastPrompt: string | null = null;

  private readonly pressedKeys = new Set<string>();
  private playerX = 0;
  private playerZ = 2.5;
  private playerDir: IsoFacingDir = 'dr';
  private walkTimer = 0;
  private flashlightAngleScreen = Math.PI * 0.25;

  private camX = 0;
  private camY = 0;
  private zoom = 1.05;

  private animationFrameId: number | null = null;
  private transitionTimeoutId: number | null = null;
  private lastTimeMs = 0;
  private elapsedSec = 0;
  private fpsAccumulatedTimeMs = 0;
  private fpsFrameCount = 0;
  private disposed = false;

  constructor(container: HTMLElement) {
    this.container = container;

    this.canvas = document.createElement('canvas');
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.container.appendChild(this.canvas);

    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;
    this.lightingLayer = new IsoLightingLayer();

    this.handleResize();

    this.caseManager = new CaseManager();

    this.unsubscribeStore = useGameStore.subscribe((state, prevState) => {
      if (
        (state.activeModal !== null && prevState.activeModal === null) ||
        (state.isNotebookOpen && !prevState.isNotebookOpen) ||
        (state.isBoardOpen && !prevState.isBoardOpen)
      ) {
        this.pressedKeys.clear();
      }
    });

    const initialScene = this.createStreetScene();
    this.mountScene(initialScene);

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: false });

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }

    this.lastTimeMs = performance.now();
    this.animationFrameId = requestAnimationFrame(this.loop);
  }

  private createStreetScene(spawnOverride?: { x: number; z: number }): IsoSceneData {
    return buildIsoStreetScene(
      this.caseManager,
      (locationId, returnPos) => this.enterLocation(locationId, returnPos),
      spawnOverride
    );
  }

  private enterLocation(
    locationId: string,
    returnPosition: { x: number; z: number }
  ): void {
    const location = this.caseManager.getLocationById(locationId);
    if (!location) return;

    this.savedStreetPosition = { ...returnPosition };

    this.transitionTo(() =>
      buildIsoInteriorScene(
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

  private transitionTo(buildSceneFn: () => IsoSceneData): void {
    if (this.transitionTimeoutId !== null || this.disposed) return;

    const store = useGameStore.getState();
    store.setTransitioning(true);
    store.closeModal();
    this.setPromptIfChanged(null);
    this.activeInteractable = null;

    this.transitionTimeoutId = window.setTimeout(() => {
      this.transitionTimeoutId = null;
      if (this.disposed) return;

      const nextScene = buildSceneFn();
      this.mountScene(nextScene);
      useGameStore.getState().setTransitioning(false);
    }, TRANSITION_FADE_MS);
  }

  private mountScene(scene: IsoSceneData): void {
    this.currentScene = scene;
    this.playerX = scene.spawnPoint.x;
    this.playerZ = scene.spawnPoint.z;
    this.walkTimer = 0;
    this.zoom = scene.defaultZoom;

    const isoStart = worldToIso(this.playerX, this.playerZ, 0);
    this.camX = isoStart.x;
    this.camY = isoStart.y;

    useGameStore.getState().setSceneName(scene.sceneName);
  }

  private setPromptIfChanged(prompt: string | null): void {
    if (prompt !== this.lastPrompt) {
      this.lastPrompt = prompt;
      useGameStore.getState().setInteractionPrompt(prompt);
    }
  }

  private updatePlayer(deltaTime: number): void {
    let inputX = 0;
    let inputY = 0;

    if (this.pressedKeys.has('KeyA') || this.pressedKeys.has('ArrowLeft')) inputX -= 1;
    if (this.pressedKeys.has('KeyD') || this.pressedKeys.has('ArrowRight')) inputX += 1;
    if (this.pressedKeys.has('KeyW') || this.pressedKeys.has('ArrowUp')) inputY -= 1;
    if (this.pressedKeys.has('KeyS') || this.pressedKeys.has('ArrowDown')) inputY += 1;

    if (inputX === 0 && inputY === 0) {
      this.walkTimer = 0;
      return;
    }

    const { dx, dz } = screenInputToWorldDir(inputX, inputY);
    const stepX = dx * MOVE_SPEED * deltaTime;
    const stepZ = dz * MOVE_SPEED * deltaTime;

    this.playerX = resolveAxisAABB(
      this.playerX + stepX,
      this.playerZ,
      stepX,
      'x',
      PLAYER_HALF_EXTENT,
      this.currentScene.obstacles,
      this.currentScene.worldBounds
    );
    this.playerZ = resolveAxisAABB(
      this.playerZ + stepZ,
      this.playerX,
      stepZ,
      'z',
      PLAYER_HALF_EXTENT,
      this.currentScene.obstacles,
      this.currentScene.worldBounds
    );

    const keepsLeft = this.playerDir === 'dl' || this.playerDir === 'ul';
    if (inputX !== 0) {
      if (inputY < 0) {
        this.playerDir = inputX < 0 ? 'ul' : 'ur';
      } else {
        this.playerDir = inputX < 0 ? 'dl' : 'dr';
      }
    } else if (inputY < 0) {
      this.playerDir = keepsLeft ? 'ul' : 'ur';
    } else if (inputY > 0) {
      this.playerDir = keepsLeft ? 'dl' : 'dr';
    }

    const isoForward = worldToIso(dx, dz, 0);
    this.flashlightAngleScreen = Math.atan2(isoForward.y, isoForward.x);
    this.walkTimer += deltaTime;
  }

  private updateNearestInteractable(): void {
    let closest: Interactable | null = null;
    let closestDist = Infinity;

    for (const item of this.currentScene.interactables) {
      const dist = Math.hypot(this.playerX - item.x, this.playerZ - item.z);
      if (dist <= item.radius && dist < closestDist) {
        closest = item;
        closestDist = dist;
      }
    }

    this.activeInteractable = closest;
    this.setPromptIfChanged(closest ? closest.prompt : null);
  }

  private handleKeyUp = (event: KeyboardEvent): void => {
    this.pressedKeys.delete(event.code);
  };

  private handleBlur = (): void => {
    this.pressedKeys.clear();
  };

  private handleWheel = (event: WheelEvent): void => {
    const state = useGameStore.getState();
    if (state.isNotebookOpen || state.isBoardOpen || state.activeModal !== null) {
      return;
    }
    event.preventDefault();
    const factor = event.deltaY < 0 ? 1.08 : 0.92;
    this.zoom = Math.max(0.75, Math.min(1.8, this.zoom * factor));
  };

  private handleKeyDown = (event: KeyboardEvent): void => {
    this.pressedKeys.add(event.code);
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

    if (event.code === 'KeyT') {
      state.cycleTimeOfDay();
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
    this.elapsedSec += deltaTime;

    const {
      isTransitioning,
      isNotebookOpen,
      isBoardOpen,
      activeModal,
      isFlashlightOn,
      timeOfDay,
    } = useGameStore.getState();

    if (isTransitioning || isNotebookOpen || isBoardOpen || activeModal !== null) {
      this.activeInteractable = null;
      this.setPromptIfChanged(null);
      this.walkTimer = 0;
    } else {
      this.updatePlayer(deltaTime);
      this.updateNearestInteractable();
    }

    const desiredIso = worldToIso(this.playerX, this.playerZ, 0);
    const lerpFactor = Math.min(1, CAMERA_FOLLOW_SPEED * deltaTime);
    this.camX += (desiredIso.x - this.camX) * lerpFactor;
    this.camY += (desiredIso.y - this.camY) * lerpFactor;

    const frame: WalkFrame =
      this.walkTimer > 0 ? ((Math.floor(this.walkTimer * 8) % 4) as WalkFrame) : 0;

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;

    renderIsoScene(
      this.ctx,
      this.viewportWidth,
      this.viewportHeight,
      this.currentScene,
      {
        x: this.playerX,
        z: this.playerZ,
        dir: this.playerDir,
        frame,
        flashlightOn: isFlashlightOn,
        flashlightAngleScreen: this.flashlightAngleScreen,
      },
      this.activeInteractable?.id ?? null,
      this.camX,
      this.camY,
      this.zoom,
      this.elapsedSec,
      timeOfDay,
      this.lightingLayer
    );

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

  private handleResize = (): void => {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.viewportWidth = width;
    this.viewportHeight = height;
    this.dpr = dpr;

    this.canvas.width = Math.max(1, Math.floor(width * dpr));
    this.canvas.height = Math.max(1, Math.floor(height * dpr));
    this.ctx.imageSmoothingEnabled = false;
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
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('wheel', this.handleWheel);
    this.resizeObserver?.disconnect();
    if (this.canvas.parentElement === this.container) {
      this.container.removeChild(this.canvas);
    }
  }
}
