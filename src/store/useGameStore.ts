import { create } from 'zustand';
import type {
  AlarmLogEntry,
  CaseClue,
  CaseObjectKind,
  CaseStatement,
  ClueCategory,
  InfopolRecord,
  PcEmail,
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

export interface BoardCard {
  id: string;
  sourceId?: string;
  kind: 'clue' | 'suspect' | 'postit' | 'unknown' | 'image' | 'frame';
  title: string;
  body: string;
  color: PostItColor;
  x: number;
  y: number;
  objectKind?: CaseObjectKind;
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

export interface PhoneEmailAttachment {
  id: string;
  filename: string;
  title: string;
  sections: {
    heading: string;
    subheading?: string;
    body: string;
  }[];
}

export interface PhoneEmail {
  id: string;
  sender: string;
  subject: string;
  subtitle: string;
  time: string;
  body: string;
  isRead: boolean;
  attachments?: PhoneEmailAttachment[];
}

export interface WarrantSubmission {
  suspectId: string;
  crimeNatureId: string;
  alibiProofId: string;
  weaponId: string;
  motiveId: string;
  stagingProofId: string;
}

export interface WarrantEvaluation {
  approved: boolean;
  score: number;
  maxScore: number;
  mandatoryPassed: boolean;
  bonusPoints: number;
  correctCount: number;
  wrongCount: number;
  totalFields: number;
}

export type ActiveModal =
  | {
      type: 'inspect';
      objectKind: CaseObjectKind;
      title: string;
      description: string;
      category?: ClueCategory;
      locationName?: string;
      isClueSaved: boolean;
    }
  | {
      type: 'alarm';
      title: string;
      logs: AlarmLogEntry[];
    }
  | {
      type: 'pc';
      title: string;
      hint: string;
      password: string;
      emails: PcEmail[];
      clue?: CaseClue;
      timelineEvents?: TimelineEvent[];
    }
  | {
      type: 'warrant';
      title: string;
    };

interface CaseInitPayload {
  title: string;
  summary: string;
  policeReport: string;
  statements: CaseStatement[];
  initialTimeline: TimelineEvent[];
  infopolRecords: InfopolRecord[];
  infopolClue: CaseClue | null;
  infopolTimelineEvent: TimelineEvent | null;
  warrantConfig: WarrantConfig | null;
  totalClues: number;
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
  isFlashlightOn: boolean;
  isDriving: boolean;
  timeOfDay: TimeOfDay;
  viewMode: ViewMode;
  isPointerLocked: boolean;
  renderLabel: string;
  activeModal: ActiveModal | null;
  pcUnlocked: boolean;
  caseTitle: string;
  caseSummary: string;
  policeReport: string;
  statements: CaseStatement[];
  phoneEmails: PhoneEmail[];
  collectedClues: CaseClue[];
  timeline: TimelineEvent[];
  infopolRecords: InfopolRecord[];
  infopolClue: CaseClue | null;
  infopolTimelineEvent: TimelineEvent | null;
  infopolQueries: string[];
  warrantConfig: WarrantConfig | null;
  warrantResult: WarrantEvaluation | null;
  boardCards: BoardCard[];
  boardLinks: BoardLink[];
  notepadText: string;
  totalClues: number;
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
  toggleFlashlight: () => void;
  setFlashlight: (on: boolean) => void;
  setDriving: (isDriving: boolean) => void;
  cycleTimeOfDay: () => void;
  openModal: (modal: ActiveModal) => void;
  closeModal: () => void;
  initCase: (data: CaseInitPayload) => void;
  collectClue: (clue: CaseClue) => void;
  addTimelineEvents: (events: TimelineEvent[]) => void;
  unlockPc: (clue?: CaseClue, timelineEvents?: TimelineEvent[]) => void;
  markPhoneEmailRead: (id: string) => void;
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

function normalizePlate(value: string): string {
  return value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export const useGameStore = create<GameState>((set, get) => ({
  fps: 0,
  sceneName: 'Rua das Acácias',
  interactionPrompt: null,
  isTransitioning: false,
  isNotebookOpen: false,
  isBoardOpen: false,
  isMapOpen: false,
  mapWaypoint: null,
  isFlashlightOn: false,
  isDriving: false,
  timeOfDay: 'dusk',
  activeModal: null,
  pcUnlocked: false,
  caseTitle: '',
  caseSummary: '',
  policeReport: '',
  statements: [],
  phoneEmails: [],
  collectedClues: [],
  timeline: [],
  infopolRecords: [],
  infopolClue: null,
  infopolTimelineEvent: null,
  infopolQueries: [],
  warrantConfig: null,
  warrantResult: null,
  boardCards: [],
  boardLinks: [],
  notepadText: '',
  totalClues: 0,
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
        activeModal: next ? null : state.activeModal,
      };
    }),

  setNotebookOpen: (isNotebookOpen) =>
    set((state) => ({
      isNotebookOpen,
      isMapOpen: isNotebookOpen ? false : state.isMapOpen,
      activeModal: isNotebookOpen ? null : state.activeModal,
    })),

  toggleBoard: () =>
    set((state) => {
      const next = !state.isBoardOpen;
      return {
        isBoardOpen: next,
        isMapOpen: next ? false : state.isMapOpen,
        activeModal: next ? null : state.activeModal,
      };
    }),

  setBoardOpen: (isBoardOpen) =>
    set((state) => ({
      isBoardOpen,
      isMapOpen: isBoardOpen ? false : state.isMapOpen,
      activeModal: isBoardOpen ? null : state.activeModal,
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

  toggleFlashlight: () => set((state) => ({ isFlashlightOn: !state.isFlashlightOn })),
  setFlashlight: (isFlashlightOn) => set({ isFlashlightOn }),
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

  initCase: (data) => {
    const initialEmails: PhoneEmail[] = [
      {
        id: 'case_dossier_email',
        sender: 'plantao@2dp.pol.gov',
        subject: 'Caso #01 — Casa 14 (B.O. e Depoimentos)',
        subtitle: '2ª DP • Plantão Policial',
        time: '08:09',
        body: 'Seguem em anexo o Boletim de Ocorrência inicial e os depoimentos colhidos pela equipe.',
        isRead: false,
        attachments: [
          {
            id: 'doc_bo',
            filename: 'BO_2010-0842.doc',
            title: 'Boletim de Ocorrência Nº 2010-0842',
            sections: [
              {
                heading: 'Registro Preliminar',
                subheading: 'Terça-feira • 07h30 • Rua das Acácias, Casa 14',
                body: data.policeReport,
              },
            ],
          },
          {
            id: 'doc_statements',
            filename: 'Depoimentos_Caso01.doc',
            title: 'Depoimentos Colhidos — Caso #01',
            sections: data.statements.map((stmt) => ({
              heading: stmt.author,
              subheading: `${stmt.role} • ${stmt.receivedAt}`,
              body: `“${stmt.text}”`,
            })),
          },
        ],
      },
    ];

    set({
      caseTitle: data.title,
      caseSummary: data.summary,
      policeReport: data.policeReport,
      statements: data.statements,
      phoneEmails: initialEmails,
      timeline: data.initialTimeline,
      infopolRecords: data.infopolRecords,
      infopolClue: data.infopolClue,
      infopolTimelineEvent: data.infopolTimelineEvent,
      infopolQueries: [],
      warrantConfig: data.warrantConfig,
      warrantResult: null,
      boardCards: [],
      boardLinks: [],
      notepadText: '',
      isBoardOpen: false,
      isMapOpen: false,
      mapWaypoint: null,
      totalClues: data.totalClues,
      collectedClues: [],
      activeModal: null,
      pcUnlocked: false,
    });
  },

  collectClue: (clue) =>
    set((state) => {
      const alreadyCollected = state.collectedClues.some((c) => c.id === clue.id);
      return {
        collectedClues: alreadyCollected
          ? state.collectedClues
          : [...state.collectedClues, clue],
      };
    }),

  addTimelineEvents: (events) =>
    set((state) => ({
      timeline: mergeTimeline(state.timeline, events),
    })),

  unlockPc: (clue, timelineEvents) =>
    set((state) => {
      const nextClues =
        clue && !state.collectedClues.some((c) => c.id === clue.id)
          ? [...state.collectedClues, clue]
          : state.collectedClues;
      const nextTimeline = timelineEvents
        ? mergeTimeline(state.timeline, timelineEvents)
        : state.timeline;
      return {
        pcUnlocked: true,
        collectedClues: nextClues,
        timeline: nextTimeline,
      };
    }),

  markPhoneEmailRead: (id) =>
    set((state) => ({
      phoneEmails: state.phoneEmails.map((m) =>
        m.id === id ? { ...m, isRead: true } : m
      ),
    })),

  lookupInfopolPlate: (plate) => {
    const normalized = normalizePlate(plate);
    if (!normalized) return null;

    const state = get();
    const matched = state.infopolRecords.find(
      (rec) => normalizePlate(rec.plate) === normalized
    );
    if (!matched) return null;

    set((prev) => ({
      infopolQueries: prev.infopolQueries.includes(matched.plate)
        ? prev.infopolQueries
        : [...prev.infopolQueries, matched.plate],
      collectedClues:
        prev.infopolClue &&
        !prev.collectedClues.some((c) => c.id === prev.infopolClue?.id)
          ? [...prev.collectedClues, prev.infopolClue]
          : prev.collectedClues,
      timeline: prev.infopolTimelineEvent
        ? mergeTimeline(prev.timeline, [prev.infopolTimelineEvent])
        : prev.timeline,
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
