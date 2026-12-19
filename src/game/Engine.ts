import { selectGameClock, useGameStore } from '../store/useGameStore';
import { MusicPlayer } from './audio/MusicPlayer';
import { StreetAudio } from './audio/StreetAudio';
import { CaseManager } from './CaseManager';
import type { CaseObject } from './caseTypes';
import type { InspectionView } from './interior/Inspection';
import { FpInteriorMode } from './modes/FpInteriorMode';
import type { GameMode } from './modes/GameMode';
import { StreetMode } from './modes/StreetMode';
import { PixelRenderer } from './render/PixelRenderer';
import {
  STREET_BUILDINGS,
  buildInteriorSceneData,
  buildStreetSceneData,
  type SceneData,
} from './scenes/sceneData';
import type { PlayerCarPose } from './street/streetBuilder';
import type { Interactable } from './types';

const FPS_SAMPLE_INTERVAL_MS = 500;
const TRANSITION_FADE_MS = 220;

/**
 * Orquestrador do jogo: loop, input, transições e ponte com a store.
 * Cada cena roda num modo: a rua vista de cima (StreetMode) ou o interior
 * em primeira pessoa (FpInteriorMode). Os dois usam o mesmo PixelRenderer.
 */
export class Engine {
  private readonly container: HTMLElement;
  private readonly pixelRenderer: PixelRenderer;
  private readonly caseManager: CaseManager;
  private readonly musicPlayer = new MusicPlayer();
  private readonly streetAudio = new StreetAudio();
  private readonly unsubscribeStore: () => void;
  private readonly resizeObserver: ResizeObserver | null = null;

  private mode: GameMode | null = null;
  private savedStreetPosition: { x: number; z: number } | null = null;
  private savedCarPose: PlayerCarPose | null = null;
  private activeInteractable: Interactable | null = null;
  private lastPrompt: string | null = null;
  private isPointerLocked = false;
  /** Botão pressionado durante um exame: o mouse gira o objeto. */
  private isDraggingInspection = false;
  /** Solicita captura da câmera do investigador após o próximo render(). */
  private pendingPhotoCapture = false;
  /** Debounce da roda do mouse ao trocar de item na barra. */
  private lastToolWheelMs = 0;

  private readonly pressedKeys = new Set<string>();
  private animationFrameId: number | null = null;
  private transitionTimeoutId: number | null = null;
  private lastTimeMs = 0;
  private elapsedSec = 0;
  private fpsAccumulatedTimeMs = 0;
  private fpsFrameCount = 0;
  private disposed = false;

  constructor(container: HTMLElement) {
    this.container = container;
    this.pixelRenderer = new PixelRenderer(container);
    this.handleResize();

    const initialCaseId = import.meta.env.DEV
      ? new URLSearchParams(window.location.search).get('caso') ?? 'case_prologo'
      : 'case_prologo';
    this.caseManager = new CaseManager(initialCaseId);
    const initialStore = useGameStore.getState();
    this.pixelRenderer.setBrightness(initialStore.brightness);
    this.musicPlayer.setMuted(initialStore.isMusicMuted);
    this.musicPlayer.setVolume(initialStore.masterVolume * initialStore.musicVolume);
    this.streetAudio.setVolume(initialStore.masterVolume * initialStore.sfxVolume);

    this.unsubscribeStore = useGameStore.subscribe((state, prevState) => {
      if (state.brightness !== prevState.brightness) {
        this.pixelRenderer.setBrightness(state.brightness);
      }
      if (state.isMusicMuted !== prevState.isMusicMuted) {
        this.musicPlayer.setMuted(state.isMusicMuted);
      }
      if (state.masterVolume !== prevState.masterVolume || state.musicVolume !== prevState.musicVolume) {
        this.musicPlayer.setVolume(state.masterVolume * state.musicVolume);
      }
      if (state.masterVolume !== prevState.masterVolume || state.sfxVolume !== prevState.sfxVolume) {
        this.streetAudio.setVolume(state.masterVolume * state.sfxVolume);
      }
      if (state.requestedCaseId && state.requestedCaseId !== prevState.requestedCaseId) {
        const nextCaseId = state.requestedCaseId;
        this.pressedKeys.clear();
        this.stopCameraAiming();
        if (this.isPointerLocked) document.exitPointerLock();
        state.clearRequestedCase();
        this.caseManager.loadCase(nextCaseId);
        this.savedStreetPosition = null;
        this.savedCarPose = null;
        this.transitionTo(() => this.createInitialCaseScene());
        return;
      }
      if (
        (state.activeModal !== null && prevState.activeModal === null) ||
        (state.isMainMenuOpen && !prevState.isMainMenuOpen) ||
        (state.isNotebookOpen && !prevState.isNotebookOpen) ||
        (state.isBoardOpen && !prevState.isBoardOpen) ||
        (state.isMapOpen && !prevState.isMapOpen)
      ) {
        this.pressedKeys.clear();
        this.stopCameraAiming();
        // Telefone, quadro e exames precisam do cursor: solta o mouse
        if (this.isPointerLocked) document.exitPointerLock();
      }
      if (prevState.activeModal !== null && state.activeModal === null) {
        this.isDraggingInspection = false;
        if (this.mode instanceof FpInteriorMode) this.mode.endInspection();
        if (!this.isOverlayBlocking()) this.requestLock();
      }
      if (prevState.isMainMenuOpen && !state.isMainMenuOpen) {
        if (!this.isOverlayBlocking()) this.requestLock();
      }
    });

    // Atalho de desenvolvimento: ?local=casa_14 abre direto dentro do local
    const debugLocationId = import.meta.env.DEV
      ? new URLSearchParams(window.location.search).get('local')
      : null;
    const debugLocation = debugLocationId ? this.caseManager.getLocationById(debugLocationId) : undefined;
    if (debugLocation) {
      this.savedStreetPosition = { x: 0, z: 2.5 };
      this.mountScene(this.createInteriorScene(debugLocation.id));
    } else {
      this.mountScene(this.createInitialCaseScene());
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.pixelRenderer.domElement.addEventListener('wheel', this.handleWheel, { passive: false });
    this.container.addEventListener('mousedown', this.handleMouseDown);
    this.container.addEventListener('contextmenu', this.handleContextMenu);
    document.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('mouseup', this.handleMouseUp);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }

    this.lastTimeMs = performance.now();
    this.animationFrameId = requestAnimationFrame(this.loop);
  }

  // ---------------------------------------------------------------------------
  // Cenas e transições
  // ---------------------------------------------------------------------------

  private createInitialCaseScene(): SceneData {
    const startId = this.caseManager.getCaseData().startLocationId;
    const startLocation = startId ? this.caseManager.getLocationById(startId) : undefined;
    if (startLocation) {
      const b = STREET_BUILDINGS[startLocation.streetBuildingIndex];
      if (b) {
        const z = b.doorSide === 'south' ? b.z + b.depth / 2 + 1.55 : b.z - b.depth / 2 - 1.55;
        this.savedStreetPosition = { x: b.x, z };
      }
      return this.createInteriorScene(startLocation.id);
    }
    return this.createStreetScene();
  }

  private createStreetScene(spawnOverride?: { x: number; z: number }): SceneData {
    return buildStreetSceneData(
      this.caseManager,
      (locationId, returnPos) => this.enterLocation(locationId, returnPos),
      spawnOverride
    );
  }

  private createInteriorScene(locationId: string): SceneData {
    const location = this.caseManager.getLocationById(locationId);
    if (!location) throw new Error(`Unknown location: ${locationId}`);
    return buildInteriorSceneData(location, this.caseManager, () => this.exitToStreet(), {
      onInspectObject: (obj, locName) => this.handleInspectObject(obj, locName),
      onOpenAlarm: (obj, locName) => this.handleOpenAlarm(obj, locName),
      onOpenPc: (obj, locName) => this.handleOpenPc(obj, locName),
      onOpenCctv: (obj, locName) => this.handleOpenCctv(obj, locName),
      onOpenWarrant: (obj) => {
        this.beginInspection(obj);
        useGameStore.getState().openModal({ type: 'warrant', title: obj.label });
      },
    });
  }

  private enterLocation(locationId: string, returnPosition: { x: number; z: number }): void {
    if (!this.caseManager.getLocationById(locationId)) return;
    if (this.mode instanceof StreetMode) {
      this.savedCarPose = this.mode.getCarPose();
    }
    this.savedStreetPosition = { ...returnPosition };
    this.transitionTo(() => this.createInteriorScene(locationId));
  }

  private exitToStreet(): void {
    const returnPos = this.savedStreetPosition ?? undefined;
    this.transitionTo(() => this.createStreetScene(returnPos));
  }

  private transitionTo(buildSceneFn: () => SceneData): void {
    if (this.transitionTimeoutId !== null || this.disposed) return;

    const store = useGameStore.getState();
    store.setTransitioning(true);
    store.closeModal();
    this.setPromptIfChanged(null);
    this.activeInteractable = null;
    if (this.isPointerLocked) document.exitPointerLock();

    // A tela fica preta durante o fade: a nova cena é montada e compilada aqui
    this.transitionTimeoutId = window.setTimeout(() => {
      this.transitionTimeoutId = null;
      if (this.disposed) return;
      this.mountScene(buildSceneFn());
      useGameStore.getState().setTransitioning(false);
    }, TRANSITION_FADE_MS);
  }

  private mountScene(scene: SceneData): void {
    this.mode?.dispose();
    this.mode = null;
    this.pressedKeys.clear();
    this.stopCameraAiming();
    useGameStore.getState().setDriving(false);

    const mode = scene.isInterior
      ? new FpInteriorMode(this.pixelRenderer, scene)
      : new StreetMode(this.pixelRenderer, scene, this.savedCarPose ?? undefined);
    mode.onResize(this.pixelRenderer.aspect);
    this.mode = mode;

    if (import.meta.env.DEV) this.applyDebugUrlParams(mode);

    const store = useGameStore.getState();
    store.setSceneName(scene.sceneName);
    store.setViewMode(scene.isInterior ? 'fp' : 'street');
    store.setRenderLabel(this.pixelRenderer.label);

    if (scene.isInterior && scene.location) {
      this.musicPlayer.playForLocation(scene.location);
    } else {
      this.musicPlayer.stop();
    }
  }

  /**
   * Atalhos de desenvolvimento na URL: &pos=x,z &olhar=yaw,pitch (graus)
   * &tempo=day|dusk|night &lanterna=1 &camera=graus (giro da câmera na rua). Valem para a rua e para os interiores.
   */
  private applyDebugUrlParams(mode: GameMode): void {
    const params = new URLSearchParams(window.location.search);
    const pos = params.get('pos')?.split(',').map(Number);
    const look = params.get('olhar')?.split(',').map(Number) ?? [0, 0];
    const wantsInterior = params.has('local');
    if (pos && pos.length === 2 && pos.every(Number.isFinite)) {
      if (mode instanceof FpInteriorMode && wantsInterior) {
        mode.setPose(pos[0], pos[1], look[0] ?? 0, look[1] ?? 0);
      } else if (mode instanceof StreetMode && !wantsInterior) {
        mode.setPose(pos[0], pos[1], look[0] ?? 180);
      }
    }
    const cameraYaw = Number(params.get('camera'));
    if (mode instanceof StreetMode && params.has('camera') && Number.isFinite(cameraYaw)) {
      mode.setCameraYaw(cameraYaw);
    }
    const tempo = params.get('tempo');
    if (tempo === 'day' || tempo === 'dusk' || tempo === 'night') {
      useGameStore.setState({ timeOfDay: tempo });
    }
    if (params.get('lanterna') === '1') useGameStore.getState().setFlashlight(true);
  }

  // ---------------------------------------------------------------------------
  // Interações com objetos do caso
  // ---------------------------------------------------------------------------

  /** Começa a animação do exame e guarda a foto da pista para o quadro. */
  private beginInspection(obj: CaseObject): InspectionView {
    if (!(this.mode instanceof FpInteriorMode)) return 'focus';
    const clueId = obj.clue?.id;
    return this.mode.beginInspection(obj, (photo) => {
      if (clueId) useGameStore.getState().saveCluePhoto(clueId, photo);
    });
  }

  private handleInspectObject(obj: CaseObject, locationName: string): void {
    const store = useGameStore.getState();
    const clue = CaseManager.buildClue(obj, locationName);
    const timelineEvents = CaseManager.getTimelineEvents(obj);

    if (clue) store.collectClue(clue);
    if (timelineEvents.length > 0) store.addTimelineEvents(timelineEvents);

    store.openModal({
      type: 'inspect',
      view: this.beginInspection(obj),
      title: clue?.title ?? obj.label,
      description: clue?.description ?? '',
      category: clue?.category,
      document: clue?.document,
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

    this.beginInspection(obj);
    store.openModal({
      type: 'alarm',
      title: obj.label,
      logs: obj.alarmLogs ?? [],
      sensors: obj.alarmSensors ?? [],
      clockOffsetMin: obj.alarmClockOffsetMin ?? 0,
    });
  }

  private handleOpenPc(obj: CaseObject, locationName: string): void {
    if (!obj.pcConfig) return;
    const store = useGameStore.getState();
    const clue = CaseManager.buildClue(obj, locationName);
    const timelineEvents = CaseManager.getTimelineEvents(obj);

    this.beginInspection(obj);
    store.openModal({
      type: 'pc',
      title: obj.label,
      config: obj.pcConfig,
      clue,
      timelineEvents,
    });
  }

  private handleOpenCctv(obj: CaseObject, locationName: string): void {
    if (!obj.cctvConfig) return;
    const store = useGameStore.getState();
    const clue = CaseManager.buildClue(obj, locationName);
    if (clue) store.collectClue(clue);

    this.beginInspection(obj);
    store.openModal({
      type: 'cctv',
      title: obj.label,
      config: obj.cctvConfig,
    });
  }

  private setPromptIfChanged(prompt: string | null): void {
    if (prompt !== this.lastPrompt) {
      this.lastPrompt = prompt;
      useGameStore.getState().setInteractionPrompt(prompt);
    }
  }

  // ---------------------------------------------------------------------------
  // Input
  // ---------------------------------------------------------------------------

  private isOverlayBlocking(): boolean {
    const s = useGameStore.getState();
    return (
      s.isMainMenuOpen ||
      s.isOptionsOpen ||
      s.isTransitioning ||
      s.isNotebookOpen ||
      s.isBoardOpen ||
      s.isMapOpen ||
      s.activeModal !== null
    );
  }

  private stopCameraAiming(): void {
    if (useGameStore.getState().isCameraAiming) {
      useGameStore.getState().setCameraAiming(false);
    }
    if (this.mode instanceof FpInteriorMode) {
      this.mode.setCameraAiming(false);
    }
  }

  private handleContextMenu = (event: MouseEvent): void => {
    if (!this.isOverlayBlocking()) event.preventDefault();
  };

  /** Clique na cena em primeira pessoa captura o mouse (exige gesto do usuário). */
  private handleMouseDown = (event: MouseEvent): void => {
    this.musicPlayer.unlock();
    this.streetAudio.unlock();
    const state = useGameStore.getState();
    if (!state.isBoardOpen && !state.isNotebookOpen && state.activeModal !== null) {
      // Só a cena inicia o giro; a interface por cima tem os próprios cliques
      this.isDraggingInspection = event.button === 0 && event.target === this.pixelRenderer.domElement;
      return;
    }
    if (this.isOverlayBlocking()) return;
    if (this.mode?.usesPointerLock && !this.isPointerLocked) {
      if (event.button === 0) this.requestLock();
      return;
    }
    if (event.button === 2) {
      event.preventDefault();
      if (this.mode instanceof FpInteriorMode) {
        if (state.equippedTool !== 'camera') return;
        state.setCameraAiming(true);
        this.mode.setCameraAiming(true);
      } else {
        state.setCameraAiming(true);
        state.setCameraViewfinderReady(true);
      }
      return;
    }
    if (
      event.button === 0 &&
      state.isCameraAiming &&
      (state.isCameraViewfinderReady || !(this.mode instanceof FpInteriorMode))
    ) {
      this.pendingPhotoCapture = true;
      this.streetAudio.playShutter();
      return;
    }
    if (
      event.button === 0 &&
      this.mode instanceof FpInteriorMode &&
      (state.equippedTool === 'flashlight' || state.equippedTool === 'blacklight')
    ) {
      state.toggleToolLight();
      return;
    }
  };

  private handleMouseUp = (event: MouseEvent): void => {
    this.isDraggingInspection = false;
    if (event.button === 2 && useGameStore.getState().isCameraAiming) {
      this.stopCameraAiming();
    }
  };

  private requestLock(): void {
    if (!this.mode?.usesPointerLock || this.isPointerLocked) return;
    try {
      // O Chrome recusa um novo lock logo após o Esc; basta clicar de novo.
      void Promise.resolve(this.pixelRenderer.domElement.requestPointerLock()).catch(() => {});
    } catch {
      // Navegador sem suporte ou bloqueado: segue sem lock
    }
  }

  private handlePointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.pixelRenderer.domElement;
    this.isPointerLocked = locked;
    if (!locked) {
      this.pressedKeys.clear();
      this.stopCameraAiming();
    }
    useGameStore.getState().setPointerLocked(locked);
  };

  private handleMouseMove = (event: MouseEvent): void => {
    if (this.isDraggingInspection && this.mode instanceof FpInteriorMode) {
      this.mode.dragInspection(event.movementX, event.movementY);
      return;
    }
    if (!this.isPointerLocked) return;
    this.mode?.look?.(event.movementX, event.movementY);
  };

  private handleWheel = (event: WheelEvent): void => {
    const state = useGameStore.getState();
    if (
      !state.isBoardOpen &&
      !state.isNotebookOpen &&
      state.activeModal !== null &&
      this.mode instanceof FpInteriorMode
    ) {
      event.preventDefault();
      this.mode.zoomInspection(event.deltaY);
      return;
    }
    if (this.isOverlayBlocking()) return;
    if (this.mode instanceof FpInteriorMode) {
      event.preventDefault();
      if (!state.isCameraAiming) {
        const now = performance.now();
        if (now - this.lastToolWheelMs > 110) {
          this.lastToolWheelMs = now;
          state.cycleEquippedTool(event.deltaY > 0 ? 1 : -1);
        }
      }
      return;
    }
    if (!this.mode?.onWheel) return;
    event.preventDefault();
    this.mode.onWheel(event.deltaY);
  };

  private handleKeyUp = (event: KeyboardEvent): void => {
    this.pressedKeys.delete(event.code);
  };

  private handleBlur = (): void => {
    this.pressedKeys.clear();
    this.stopCameraAiming();
  };

  private handleKeyDown = (event: KeyboardEvent): void => {
    this.musicPlayer.unlock();
    this.streetAudio.unlock();
    this.pressedKeys.add(event.code);
    if (event.repeat) return;

    const state = useGameStore.getState();

    if (state.isMainMenuOpen) {
      if (event.code === 'Escape') {
        if (state.isOptionsOpen) {
          state.setOptionsOpen(false);
        } else if (state.hasStartedGame) {
          state.closeMainMenu();
        }
      }
      return;
    }

    const activeTag = document.activeElement?.tagName;
    const isTypingInInput = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

    if (state.isNotebookOpen) {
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
      if (event.code === 'Escape') {
        state.setBoardOpen(false);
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

    if (state.activeModal !== null) {
      if (state.activeModal.type === 'inspect' && event.code === 'KeyQ') {
        state.setBoardOpen(true);
        return;
      }
      const closesWithE =
        state.activeModal.type === 'inspect' ||
        state.activeModal.type === 'alarm' ||
        state.activeModal.type === 'cctv';
      if (event.code === 'Escape' || (closesWithE && event.code === 'KeyE')) state.closeModal();
      return;
    }

    if (state.isMapOpen) {
      if (event.code === 'Escape' || (!isTypingInInput && event.code === 'KeyM')) {
        state.setMapOpen(false);
      }
      return;
    }

    if (state.isTransitioning) return;

    switch (event.code) {
      case 'Escape':
        if (state.viewMode === 'street' && state.hasStartedGame) state.openMainMenu();
        return;
      case 'KeyM':
        if (state.viewMode === 'street') state.toggleMap();
        return;
      case 'Tab':
      case 'KeyN':
        if (event.code === 'Tab') event.preventDefault();
        state.toggleNotebook();
        return;
      case 'KeyQ':
        state.toggleBoard();
        return;
      case 'Digit1':
        if (state.viewMode === 'fp') {
          this.stopCameraAiming();
          state.setEquippedTool('none');
        }
        return;
      case 'Digit2':
        if (state.viewMode === 'fp') {
          this.stopCameraAiming();
          state.setEquippedTool('flashlight');
        }
        return;
      case 'Digit3':
        if (state.viewMode === 'fp') {
          state.setEquippedTool('camera');
        }
        return;
      case 'Digit4':
        if (state.viewMode === 'fp') {
          this.stopCameraAiming();
          state.setEquippedTool('blacklight');
        }
        return;
      case 'KeyT':
        state.cycleTimeOfDay();
        return;
      // Teste de arte: V alterna a resolução interna, B liga/desliga o dither
      case 'KeyV':
        this.pixelRenderer.cycleResolution();
        this.mode?.onResize(this.pixelRenderer.aspect);
        state.setRenderLabel(this.pixelRenderer.label);
        return;
      case 'KeyB':
        this.pixelRenderer.toggleDither();
        state.setRenderLabel(this.pixelRenderer.label);
        return;
      case 'KeyE':
        this.activeInteractable?.onInteract();
        return;
    }
  };

  // ---------------------------------------------------------------------------
  // Loop
  // ---------------------------------------------------------------------------

  private loop = (nowMs: number): void => {
    if (this.disposed) return;

    const rawDeltaMs = nowMs - this.lastTimeMs;
    this.lastTimeMs = nowMs;
    const deltaTime = Math.min(rawDeltaMs / 1000, 0.05);
    this.elapsedSec += deltaTime;

    const { isFlashlightOn, equippedTool, isCameraViewfinderReady, timeOfDay } =
      useGameStore.getState();
    const mode = this.mode;

    if (mode) {
      const lockOk = !mode.usesPointerLock || this.isPointerLocked;
      mode.step({
        deltaTime,
        elapsedSec: this.elapsedSec,
        keys: this.pressedKeys,
        canAct: !this.isOverlayBlocking() && lockOk,
        flashlightOn: isFlashlightOn,
        equippedTool,
        timeOfDay,
      });
      if (mode instanceof FpInteriorMode && mode.isCameraViewfinderReady !== isCameraViewfinderReady) {
        useGameStore.getState().setCameraViewfinderReady(mode.isCameraViewfinderReady);
      }
      if (this.pendingPhotoCapture) {
        this.pendingPhotoCapture = false;
        const dataUrl = this.pixelRenderer.capture(0.5);
        const st = useGameStore.getState();
        st.addCameraPhoto({
          dataUrl,
          locationName: st.sceneName,
          takenAt: selectGameClock(st),
        });
      }
      this.activeInteractable = mode.getFocusedInteractable();
      this.setPromptIfChanged(this.activeInteractable?.prompt ?? null);

      this.streetAudio.update({
        isInterior: mode instanceof FpInteriorMode,
        timeOfDay,
        isPaused: this.isOverlayBlocking(),
        car:
          mode instanceof StreetMode
            ? mode.getCarAudioState()
            : {
                isDriving: false,
                speed: 0,
                maxSpeed: 14,
                isAccelerating: false,
                isBraking: false,
                isHandbraking: false,
                isReversing: false,
              },
      });
    }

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
    this.pixelRenderer.resize(width, height);
    this.mode?.onResize(this.pixelRenderer.aspect);
    useGameStore.getState().setRenderLabel(this.pixelRenderer.label);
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
    this.pixelRenderer.domElement.removeEventListener('wheel', this.handleWheel);
    this.container.removeEventListener('mousedown', this.handleMouseDown);
    this.container.removeEventListener('contextmenu', this.handleContextMenu);
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('mouseup', this.handleMouseUp);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    this.resizeObserver?.disconnect();
    if (this.isPointerLocked) document.exitPointerLock();
    this.mode?.dispose();
    this.mode = null;
    this.musicPlayer.dispose();
    this.streetAudio.dispose();
    this.pixelRenderer.dispose();
  }
}
