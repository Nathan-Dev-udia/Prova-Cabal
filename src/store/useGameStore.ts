import { create } from 'zustand';
import type {
  AlarmLogEntry,
  AlarmSensor,
  CaseClue,
  CaseDay,
  CaseEmail,
  CaseEmailAttachment,
  CaseStatement,
  CctvConfig,
  ClueCategory,
  ClueDocument,
  DispatchSms,
  InfopolRecord,
  PcConfig,
  SmsKind,
  TimelineEvent,
  WarrantConfig,
} from '../game/caseTypes';

export interface MapWaypoint {
  x: number;
  z: number;
  label?: string;
}

export type PostItColor = 'yellow' | 'blue' | 'orange' | 'pink' | 'cream';
export type TimeOfDay = 'dusk' | 'day' | 'night';
/** 'street': rua vista de cima. 'fp': interior em primeira pessoa. */
export type ViewMode = 'street' | 'fp';
export type EquippedTool = 'none' | 'flashlight' | 'camera' | 'blacklight';
export const EQUIPPED_TOOL_ORDER: readonly EquippedTool[] = [
  'none',
  'flashlight',
  'camera',
  'blacklight',
];

export interface BoardCard {
  id: string;
  sourceId?: string;
  kind: 'clue' | 'suspect' | 'postit' | 'unknown' | 'image' | 'frame';
  title: string;
  body: string;
  color: PostItColor;
  x: number;
  y: number;
  imageUrl?: string;
  width?: number;
  height?: number;
}

export interface BoardLink {
  id: string;
  fromId: string;
  toId: string;
  label: string;
  color: string;
}

/** Linha escrita pelo jogador na Linha do Tempo do quadro. */
export interface TimelineNote {
  id: string;
  /** Registro de origem, quando veio de uma prova. */
  sourceId?: string;
  day: CaseDay;
  time: string;
  text: string;
  source: string;
}

export interface PhoneEmail {
  id: string;
  sender: string;
  subject: string;
  subtitle: string;
  time: string;
  body: string;
  isRead: boolean;
  attachments?: CaseEmailAttachment[];
}

export interface PhoneSms {
  id: string;
  sender: string;
  time: string;
  address: string;
  body: string;
  kind: SmsKind;
  waypoint?: MapWaypoint;
  isRead: boolean;
}

export interface CameraPhoto {
  id: string;
  dataUrl: string;
  locationName: string;
  takenAt: string;
}

/** Opção escolhida em cada campo do pedido (id do campo -> id da opção). */
export type WarrantSubmission = Record<string, string>;

export interface WarrantEvaluation {
  approved: boolean;
  score: number;
  maxScore: number;
  bonusPoints: number;
  maxBonusPoints: number;
  correctCount: number;
  wrongCount: number;
  totalFields: number;
}

export type ActiveModal =
  | {
      type: 'inspect';
      /** 'hold': objeto na mão, gira. 'focus': a câmera foi até o objeto. */
      view: 'hold' | 'focus';
      title: string;
      description: string;
      category?: ClueCategory;
      document?: ClueDocument;
      locationName?: string;
      isClueSaved: boolean;
    }
  | {
      type: 'alarm';
      title: string;
      logs: AlarmLogEntry[];
      sensors: AlarmSensor[];
      clockOffsetMin: number;
    }
  | {
      type: 'pc';
      title: string;
      config: PcConfig;
      clue?: CaseClue;
      timelineEvents?: TimelineEvent[];
    }
  | {
      type: 'cctv';
      title: string;
      config: CctvConfig;
    }
  | {
      type: 'warrant';
      title: string;
    };

interface CaseInitPayload {
  id: string;
  title: string;
  summary: string;
  dossierSubject?: string;
  dossierBody?: string;
  boSubheading?: string;
  policeReport: string;
  statements: CaseStatement[];
  initialTimeline: TimelineEvent[];
  infopolRecords: InfopolRecord[];
  dossierAttachments: CaseEmailAttachment[];
  emails: CaseEmail[];
  dispatchSms?: DispatchSms;
  warrantConfig: WarrantConfig | null;
}

interface GameState {
  fps: number;
  sceneName: string;
  interactionPrompt: string | null;
  isTransitioning: boolean;
  isNotebookOpen: boolean;
  isBoardOpen: boolean;
  isMapOpen: boolean;
  mapWaypoint: MapWaypoint | null;
  isMainMenuOpen: boolean;
  hasStartedGame: boolean;
  isOptionsOpen: boolean;
  brightness: number;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  isFlashlightOn: boolean;
  equippedTool: EquippedTool;
  isCameraAiming: boolean;
  isCameraViewfinderReady: boolean;
  cameraFlashSeq: number;
  cameraPhotos: CameraPhoto[];
  isMusicMuted: boolean;
  isDriving: boolean;
  timeOfDay: TimeOfDay;
  viewMode: ViewMode;
  isPointerLocked: boolean;
  renderLabel: string;
  activeModal: ActiveModal | null;
  pcUnlocked: boolean;
  activeCaseId: string;
  requestedCaseId: string | null;
  caseTitle: string;
  caseSummary: string;
  policeReport: string;
  statements: CaseStatement[];
  phoneEmails: PhoneEmail[];
  phoneSms: PhoneSms[];
  collectedClues: CaseClue[];
  /** Fotos tiradas durante o exame, por id da pista. */
  cluePhotos: Record<string, string>;
  /** Registros com horário achados nas provas, como aparecem na fonte. */
  timeline: TimelineEvent[];
  /** Linha do tempo montada pelo jogador. */
  timelineNotes: TimelineNote[];
  infopolRecords: InfopolRecord[];
  /** E-mails do caso que ainda não chegaram. */
  pendingEmails: CaseEmail[];
  /** Último e-mail recebido, para o aviso no HUD. */
  emailNotice: { id: string; sender: string; subject: string } | null;
  /** Último SMS recebido, para o aviso no HUD. */
  smsNotice: { id: string; sender: string; address: string; preview: string; kind: SmsKind } | null;
  warrantConfig: WarrantConfig | null;
  warrantResult: WarrantEvaluation | null;
  boardCards: BoardCard[];
  boardLinks: BoardLink[];
  notepadText: string;
  setFps: (fps: number) => void;
  setViewMode: (viewMode: ViewMode) => void;
  setPointerLocked: (isPointerLocked: boolean) => void;
  setRenderLabel: (label: string) => void;
  setSceneName: (sceneName: string) => void;
  setInteractionPrompt: (prompt: string | null) => void;
  setTransitioning: (isTransitioning: boolean) => void;
  toggleNotebook: () => void;
  setNotebookOpen: (isOpen: boolean) => void;
  toggleBoard: () => void;
  setBoardOpen: (isOpen: boolean) => void;
  toggleMap: () => void;
  setMapOpen: (isOpen: boolean) => void;
  setMapWaypoint: (waypoint: MapWaypoint | null) => void;
  startGame: () => void;
  openMainMenu: () => void;
  closeMainMenu: () => void;
  setOptionsOpen: (isOpen: boolean) => void;
  setBrightness: (brightness: number) => void;
  setMasterVolume: (volume: number) => void;
  setMusicVolume: (volume: number) => void;
  setSfxVolume: (volume: number) => void;
  resetOptions: () => void;
  toggleFlashlight: () => void;
  toggleToolLight: () => void;
  setFlashlight: (on: boolean) => void;
  setEquippedTool: (tool: EquippedTool) => void;
  cycleEquippedTool: (dir: 1 | -1) => void;
  setCameraAiming: (isCameraAiming: boolean) => void;
  setCameraViewfinderReady: (ready: boolean) => void;
  addCameraPhoto: (photo: Omit<CameraPhoto, 'id'>) => void;
  removeCameraPhoto: (id: string) => void;
  toggleMusicMuted: () => void;
  setDriving: (isDriving: boolean) => void;
  cycleTimeOfDay: () => void;
  openModal: (modal: ActiveModal) => void;
  closeModal: () => void;
  requestSwitchCase: (caseId: string) => void;
  clearRequestedCase: () => void;
  initCase: (data: CaseInitPayload) => void;
  collectClue: (clue: CaseClue) => void;
  saveCluePhoto: (clueId: string, dataUrl: string) => void;
  addTimelineEvents: (events: TimelineEvent[]) => void;
  unlockPc: (clue?: CaseClue, timelineEvents?: TimelineEvent[]) => void;
  markPhoneEmailRead: (id: string) => void;
  markSmsRead: (id: string) => void;
  openEmailAttachment: (attachment: CaseEmailAttachment) => void;
  dismissEmailNotice: () => void;
  dismissSmsNotice: () => void;
  addTimelineNote: (note: Omit<TimelineNote, 'id'>) => void;
  updateTimelineNote: (id: string, patch: Partial<TimelineNote>) => void;
  removeTimelineNote: (id: string) => void;
  lookupInfopolPlate: (plate: string) => InfopolRecord | null;
  setWarrantResult: (result: WarrantEvaluation | null) => void;
  addBoardCard: (card: BoardCard) => void;
  updateBoardCard: (id: string, patch: Partial<BoardCard>) => void;
  removeBoardCard: (id: string) => void;
  addBoardLink: (fromId: string, toId: string, label?: string, color?: string) => void;
  updateBoardLink: (id: string, patch: { label?: string; color?: string }) => void;
  removeBoardLink: (id: string) => void;
  setNotepadText: (text: string) => void;
}

function mergeTimeline(
  existing: TimelineEvent[],
  incoming: TimelineEvent[]
): TimelineEvent[] {
  const seen = new Set(existing.map((e) => e.id));
  const merged = [...existing];
  for (const item of incoming) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}

/** Registra pistas e entrega os e-mails que dependiam delas. */
function registerClues(state: GameState, clues: CaseClue[]): Partial<GameState> {
  const known = new Set(state.collectedClues.map((c) => c.id));
  const fresh = clues.filter((c) => !known.has(c.id));
  if (fresh.length === 0) return {};

  const collectedClues = [...state.collectedClues, ...fresh];
  for (const clue of fresh) known.add(clue.id);
  const arrived = state.pendingEmails.filter((m) => m.requiresClueIds.every((id) => known.has(id)));
  if (arrived.length === 0) return { collectedClues };

  const last = arrived[arrived.length - 1];
  return {
    collectedClues,
    pendingEmails: state.pendingEmails.filter((m) => !arrived.includes(m)),
    phoneEmails: [...arrived.map((m) => ({ ...m, isRead: false })).reverse(), ...state.phoneEmails],
    emailNotice: { id: last.id, sender: last.sender, subject: last.subject },
  };
}

const CASE_START_CLOCK = '08:14';

/** Hora oficial no jogo: avança conforme os e-mails chegam. */
export function selectGameClock(state: { phoneEmails: PhoneEmail[] }): string {
  return state.phoneEmails.reduce((max, m) => (m.time > max ? m.time : max), CASE_START_CLOCK);
}

const MUSIC_MUTED_KEY = 'prova_cabal_music_muted';
const SETTINGS_STORAGE_KEY = 'prova_cabal_settings_v1';

interface PersistedSettings {
  brightness: number;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
}

const DEFAULT_SETTINGS: PersistedSettings = {
  brightness: 1.0,
  masterVolume: 0.85,
  musicVolume: 0.75,
  sfxVolume: 0.85,
};

function clampRange(v: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
}

function readInitialSettings(): PersistedSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PersistedSettings>;
    return {
      brightness: clampRange(Number(parsed.brightness), 0.6, 1.5, DEFAULT_SETTINGS.brightness),
      masterVolume: clampRange(Number(parsed.masterVolume), 0, 1, DEFAULT_SETTINGS.masterVolume),
      musicVolume: clampRange(Number(parsed.musicVolume), 0, 1, DEFAULT_SETTINGS.musicVolume),
      sfxVolume: clampRange(Number(parsed.sfxVolume), 0, 1, DEFAULT_SETTINGS.sfxVolume),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(settings: PersistedSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Sem acesso ao localStorage
  }
}

function startsDirectlyInDev(): boolean {
  try {
    return Boolean(import.meta.env.DEV && new URLSearchParams(window.location.search).has('local'));
  } catch {
    return false;
  }
}

function readInitialMusicMuted(): boolean {
  try {
    return window.localStorage.getItem(MUSIC_MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

function normalizePlate(value: string): string {
  return value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

const initialSettings = readInitialSettings();
const directStart = startsDirectlyInDev();

export const useGameStore = create<GameState>((set, get) => ({
  fps: 0,
  sceneName: 'Rua das Acácias',
  interactionPrompt: null,
  isTransitioning: false,
  isNotebookOpen: false,
  isBoardOpen: false,
  isMapOpen: false,
  mapWaypoint: null,
  isMainMenuOpen: !directStart,
  hasStartedGame: directStart,
  isOptionsOpen: false,
  brightness: initialSettings.brightness,
  masterVolume: initialSettings.masterVolume,
  musicVolume: initialSettings.musicVolume,
  sfxVolume: initialSettings.sfxVolume,
  isFlashlightOn: false,
  equippedTool: 'none',
  isCameraAiming: false,
  isCameraViewfinderReady: false,
  cameraFlashSeq: 0,
  cameraPhotos: [],
  isMusicMuted: readInitialMusicMuted(),
  isDriving: false,
  timeOfDay: 'dusk',
  activeModal: null,
  pcUnlocked: false,
  activeCaseId: 'case_prologo',
  requestedCaseId: null,
  caseTitle: '',
  caseSummary: '',
  policeReport: '',
  statements: [],
  phoneEmails: [],
  phoneSms: [],
  collectedClues: [],
  cluePhotos: {},
  timeline: [],
  timelineNotes: [],
  infopolRecords: [],
  pendingEmails: [],
  emailNotice: null,
  smsNotice: null,
  warrantConfig: null,
  warrantResult: null,
  boardCards: [],
  boardLinks: [],
  notepadText: '',
  viewMode: 'street',
  isPointerLocked: false,
  renderLabel: '',

  setFps: (fps) => set({ fps }),
  setViewMode: (viewMode) => set({ viewMode }),
  setPointerLocked: (isPointerLocked) => set({ isPointerLocked }),
  setRenderLabel: (renderLabel) => set({ renderLabel }),
  setSceneName: (sceneName) => set({ sceneName }),
  setInteractionPrompt: (interactionPrompt) => set({ interactionPrompt }),
  setTransitioning: (isTransitioning) => set({ isTransitioning }),

  toggleNotebook: () =>
    set((state) => {
      const next = !state.isNotebookOpen;
      return {
        isNotebookOpen: next,
        isMapOpen: next ? false : state.isMapOpen,
        smsNotice: next ? null : state.smsNotice,
        activeModal: next
          ? state.isBoardOpen && state.activeModal?.type === 'inspect'
            ? state.activeModal
            : null
          : state.activeModal,
      };
    }),

  setNotebookOpen: (isNotebookOpen) =>
    set((state) => ({
      isNotebookOpen,
      isMapOpen: isNotebookOpen ? false : state.isMapOpen,
      smsNotice: isNotebookOpen ? null : state.smsNotice,
      activeModal: isNotebookOpen
        ? state.isBoardOpen && state.activeModal?.type === 'inspect'
          ? state.activeModal
          : null
        : state.activeModal,
    })),

  toggleBoard: () =>
    set((state) => {
      const next = !state.isBoardOpen;
      return {
        isBoardOpen: next,
        isMapOpen: next ? false : state.isMapOpen,
        activeModal: next
          ? state.activeModal?.type === 'inspect'
            ? state.activeModal
            : null
          : state.activeModal,
      };
    }),

  setBoardOpen: (isBoardOpen) =>
    set((state) => ({
      isBoardOpen,
      isMapOpen: isBoardOpen ? false : state.isMapOpen,
      activeModal: isBoardOpen
        ? state.activeModal?.type === 'inspect'
          ? state.activeModal
          : null
        : state.activeModal,
    })),

  toggleMap: () =>
    set((state) => {
      const next = !state.isMapOpen;
      return {
        isMapOpen: next,
        isNotebookOpen: next ? false : state.isNotebookOpen,
        isBoardOpen: next ? false : state.isBoardOpen,
        activeModal: next ? null : state.activeModal,
      };
    }),

  setMapOpen: (isMapOpen) =>
    set((state) => ({
      isMapOpen,
      isNotebookOpen: isMapOpen ? false : state.isNotebookOpen,
      isBoardOpen: isMapOpen ? false : state.isBoardOpen,
      activeModal: isMapOpen ? null : state.activeModal,
    })),

  setMapWaypoint: (mapWaypoint) => set({ mapWaypoint }),

  startGame: () =>
    set({
      isMainMenuOpen: false,
      isOptionsOpen: false,
      hasStartedGame: true,
    }),

  openMainMenu: () =>
    set({
      isMainMenuOpen: true,
      isOptionsOpen: false,
      isNotebookOpen: false,
      isBoardOpen: false,
      isMapOpen: false,
    }),

  closeMainMenu: () =>
    set({
      isMainMenuOpen: false,
      isOptionsOpen: false,
    }),

  setOptionsOpen: (isOptionsOpen) => set({ isOptionsOpen }),

  setBrightness: (value) =>
    set((state) => {
      const brightness = clampRange(value, 0.6, 1.5, DEFAULT_SETTINGS.brightness);
      saveSettings({
        brightness,
        masterVolume: state.masterVolume,
        musicVolume: state.musicVolume,
        sfxVolume: state.sfxVolume,
      });
      return { brightness };
    }),

  setMasterVolume: (value) =>
    set((state) => {
      const masterVolume = clampRange(value, 0, 1, DEFAULT_SETTINGS.masterVolume);
      saveSettings({
        brightness: state.brightness,
        masterVolume,
        musicVolume: state.musicVolume,
        sfxVolume: state.sfxVolume,
      });
      return { masterVolume };
    }),

  setMusicVolume: (value) =>
    set((state) => {
      const musicVolume = clampRange(value, 0, 1, DEFAULT_SETTINGS.musicVolume);
      saveSettings({
        brightness: state.brightness,
        masterVolume: state.masterVolume,
        musicVolume,
        sfxVolume: state.sfxVolume,
      });
      return { musicVolume };
    }),

  setSfxVolume: (value) =>
    set((state) => {
      const sfxVolume = clampRange(value, 0, 1, DEFAULT_SETTINGS.sfxVolume);
      saveSettings({
        brightness: state.brightness,
        masterVolume: state.masterVolume,
        musicVolume: state.musicVolume,
        sfxVolume,
      });
      return { sfxVolume };
    }),

  resetOptions: () => {
    saveSettings(DEFAULT_SETTINGS);
    set({ ...DEFAULT_SETTINGS });
  },

  toggleFlashlight: () =>
    set((state) => {
      if (state.viewMode === 'fp') {
        const nextTool: EquippedTool = state.equippedTool === 'flashlight' ? 'none' : 'flashlight';
        return {
          equippedTool: nextTool,
          isFlashlightOn: nextTool === 'flashlight',
          isCameraAiming: false,
          isCameraViewfinderReady: false,
        };
      }
      return { isFlashlightOn: !state.isFlashlightOn };
    }),
  toggleToolLight: () =>
    set((state) =>
      state.equippedTool === 'flashlight' || state.equippedTool === 'blacklight'
        ? { isFlashlightOn: !state.isFlashlightOn }
        : state
    ),
  setFlashlight: (isFlashlightOn) =>
    set((state) => ({
      isFlashlightOn,
      ...(isFlashlightOn && state.equippedTool === 'none'
        ? { equippedTool: 'flashlight' as EquippedTool }
        : {}),
    })),
  setEquippedTool: (tool) =>
    set((state) => ({
      equippedTool: tool,
      isFlashlightOn: tool === 'flashlight' || tool === 'blacklight',
      isCameraAiming: tool === 'camera' ? state.isCameraAiming : false,
      isCameraViewfinderReady: tool === 'camera' ? state.isCameraViewfinderReady : false,
    })),
  cycleEquippedTool: (dir) =>
    set((state) => {
      const idx = EQUIPPED_TOOL_ORDER.indexOf(state.equippedTool);
      const next =
        EQUIPPED_TOOL_ORDER[(idx + dir + EQUIPPED_TOOL_ORDER.length) % EQUIPPED_TOOL_ORDER.length];
      return {
        equippedTool: next,
        isFlashlightOn: next === 'flashlight' || next === 'blacklight',
        isCameraAiming: next === 'camera' ? state.isCameraAiming : false,
        isCameraViewfinderReady: next === 'camera' ? state.isCameraViewfinderReady : false,
      };
    }),
  setCameraAiming: (isCameraAiming) =>
    set((state) => ({
      isCameraAiming,
      isCameraViewfinderReady: isCameraAiming ? state.isCameraViewfinderReady : false,
    })),
  setCameraViewfinderReady: (isCameraViewfinderReady) => set({ isCameraViewfinderReady }),
  addCameraPhoto: (photo) =>
    set((state) => ({
      cameraPhotos: [
        ...state.cameraPhotos,
        {
          ...photo,
          id: `cam_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        },
      ],
      cameraFlashSeq: state.cameraFlashSeq + 1,
    })),
  removeCameraPhoto: (id) =>
    set((state) => ({
      cameraPhotos: state.cameraPhotos.filter((p) => p.id !== id),
    })),
  toggleMusicMuted: () =>
    set((state) => {
      const next = !state.isMusicMuted;
      try {
        window.localStorage.setItem(MUSIC_MUTED_KEY, next ? '1' : '0');
      } catch {
        // Sem acesso ao localStorage
      }
      return { isMusicMuted: next };
    }),
  setDriving: (isDriving) => set({ isDriving }),
  cycleTimeOfDay: () =>
    set((state) => {
      const order: TimeOfDay[] = ['dusk', 'night', 'day'];
      const nextIndex = (order.indexOf(state.timeOfDay) + 1) % order.length;
      return { timeOfDay: order[nextIndex] };
    }),

  openModal: (activeModal) =>
    set({ activeModal, isNotebookOpen: false, isBoardOpen: false, isMapOpen: false }),

  closeModal: () => set({ activeModal: null }),

  requestSwitchCase: (caseId) => set({ requestedCaseId: caseId }),
  clearRequestedCase: () => set({ requestedCaseId: null }),

  initCase: (data) => {
    const initialEmails: PhoneEmail[] = [
      {
        id: 'case_dossier_email',
        sender: 'plantao@2dp.pol.gov',
        subject: data.dossierSubject ?? 'Casa 14 — B.O. e depoimentos',
        subtitle: '2ª DP • Plantão Policial',
        time: '08:09',
        body:
          data.dossierBody ??
          'Seguem o B.O., os depoimentos da manhã e a cópia da medida protetiva entregue pela advogada. O local está preservado e o corpo ainda está lá. Quando tiver uma tese, o relatório conclusivo é na sua mesa, aqui na 2ª DP.',
        isRead: false,
        attachments: [
          {
            id: 'doc_bo',
            filename: `BO_${data.id.toUpperCase()}.doc`,
            title: 'Boletim de Ocorrência',
            sections: [
              {
                heading: 'Registro Preliminar',
                subheading: data.boSubheading ?? 'Terça-feira, 19/10/2010 • Rua das Acácias, Casa 14',
                body: data.policeReport,
              },
            ],
          },
          {
            id: 'doc_statements',
            filename: 'Depoimentos_Caso01.doc',
            title: 'Depoimentos Colhidos',
            sections: data.statements.map((stmt) => ({
              heading: stmt.author,
              subheading: `${stmt.role} • ${stmt.receivedAt}`,
              body: `“${stmt.text}”`,
            })),
          },
          ...data.dossierAttachments,
        ],
      },
    ];

    const initialSms: PhoneSms[] = data.dispatchSms
      ? [
          {
            id: 'sms_dispatch',
            sender: data.dispatchSms.sender,
            time: data.dispatchSms.time,
            address: data.dispatchSms.address,
            body: data.dispatchSms.preview,
            kind: data.dispatchSms.kind ?? 'mission',
            waypoint: data.dispatchSms.waypoint,
            isRead: false,
          },
        ]
      : [];

    set({
      activeCaseId: data.id,
      caseTitle: data.title,
      caseSummary: data.summary,
      policeReport: data.policeReport,
      statements: data.statements,
      phoneEmails: initialEmails,
      phoneSms: initialSms,
      timeline: data.initialTimeline,
      infopolRecords: data.infopolRecords,
      timelineNotes: [],
      pendingEmails: data.emails,
      emailNotice: null,
      smsNotice: data.dispatchSms
        ? {
            id: 'sms_dispatch',
            sender: data.dispatchSms.sender,
            address: data.dispatchSms.address,
            preview: data.dispatchSms.preview,
            kind: data.dispatchSms.kind ?? 'mission',
          }
        : null,
      warrantConfig: data.warrantConfig,
      warrantResult: null,
      boardCards: [],
      boardLinks: [],
      notepadText: '',
      isBoardOpen: false,
      isMapOpen: false,
      mapWaypoint: null,
      collectedClues: [],
      cluePhotos: {},
      equippedTool: 'none',
      isCameraAiming: false,
      isCameraViewfinderReady: false,
      cameraFlashSeq: 0,
      cameraPhotos: [],
      activeModal: null,
      pcUnlocked: false,
    });
  },

  collectClue: (clue) => set((state) => registerClues(state, [clue])),

  saveCluePhoto: (clueId, dataUrl) =>
    set((state) => ({ cluePhotos: { ...state.cluePhotos, [clueId]: dataUrl } })),

  addTimelineEvents: (events) =>
    set((state) => ({
      timeline: mergeTimeline(state.timeline, events),
    })),

  unlockPc: (clue, timelineEvents) =>
    set((state) => ({
      ...registerClues(state, clue ? [clue] : []),
      pcUnlocked: true,
      timeline: mergeTimeline(state.timeline, timelineEvents ?? []),
    })),

  markPhoneEmailRead: (id) =>
    set((state) => ({
      phoneEmails: state.phoneEmails.map((m) =>
        m.id === id ? { ...m, isRead: true } : m
      ),
    })),

  markSmsRead: (id) =>
    set((state) => ({
      phoneSms: state.phoneSms.map((m) =>
        m.id === id ? { ...m, isRead: true } : m
      ),
    })),

  openEmailAttachment: (attachment) =>
    set((state) => ({
      ...registerClues(state, attachment.clue ? [attachment.clue] : []),
      timeline: mergeTimeline(state.timeline, attachment.timelineEvents ?? []),
    })),

  dismissEmailNotice: () => set({ emailNotice: null }),
  dismissSmsNotice: () => set({ smsNotice: null }),

  addTimelineNote: (note) =>
    set((state) => ({
      timelineNotes: [
        ...state.timelineNotes,
        { ...note, id: `tnote_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` },
      ],
    })),

  updateTimelineNote: (id, patch) =>
    set((state) => ({
      timelineNotes: state.timelineNotes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
    })),

  removeTimelineNote: (id) =>
    set((state) => ({ timelineNotes: state.timelineNotes.filter((n) => n.id !== id) })),

  lookupInfopolPlate: (plate) => {
    const normalized = normalizePlate(plate);
    if (!normalized) return null;

    const state = get();
    const matched = state.infopolRecords.find(
      (rec) => normalizePlate(rec.plate) === normalized
    );
    if (!matched) return null;

    set((prev) => ({
      ...registerClues(prev, matched.clue ? [matched.clue] : []),
      timeline: mergeTimeline(prev.timeline, matched.timelineEvents ?? []),
    }));

    return matched;
  },

  addBoardCard: (card) =>
    set((state) => ({
      boardCards: [...state.boardCards, card],
    })),

  updateBoardCard: (id, patch) =>
    set((state) => ({
      boardCards: state.boardCards.map((c) =>
        c.id === id ? { ...c, ...patch } : c
      ),
    })),

  removeBoardCard: (id) =>
    set((state) => ({
      boardCards: state.boardCards.filter((c) => c.id !== id),
      boardLinks: state.boardLinks.filter(
        (link) => link.fromId !== id && link.toId !== id
      ),
    })),

  addBoardLink: (fromId, toId, label = '', color = '#dc2626') =>
    set((state) => {
      if (fromId === toId) return state;
      const newLink: BoardLink = {
        id: `link_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        fromId,
        toId,
        label: label.trim(),
        color,
      };
      return { boardLinks: [...state.boardLinks, newLink] };
    }),

  updateBoardLink: (id, patch) =>
    set((state) => ({
      boardLinks: state.boardLinks.map((l) =>
        l.id === id
          ? {
              ...l,
              ...(patch.label !== undefined ? { label: patch.label.trim() } : {}),
              ...(patch.color !== undefined ? { color: patch.color } : {}),
            }
          : l
      ),
    })),

  removeBoardLink: (id) =>
    set((state) => ({
      boardLinks: state.boardLinks.filter((l) => l.id !== id),
    })),

  setNotepadText: (notepadText) => set({ notepadText }),

  setWarrantResult: (warrantResult) => set({ warrantResult }),
}));
