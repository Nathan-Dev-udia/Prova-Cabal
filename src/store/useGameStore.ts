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
} from '../game/caseTypes';

export type PostItColor = 'yellow' | 'blue' | 'orange' | 'pink' | 'cream';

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
  totalClues: number;
}

interface GameState {
  fps: number;
  sceneName: string;
  interactionPrompt: string | null;
  isTransitioning: boolean;
  isNotebookOpen: boolean;
  isBoardOpen: boolean;
  isFlashlightOn: boolean;
  activeModal: ActiveModal | null;
  pcUnlocked: boolean;
  caseTitle: string;
  caseSummary: string;
  policeReport: string;
  statements: CaseStatement[];
  collectedClues: CaseClue[];
  timeline: TimelineEvent[];
  infopolRecords: InfopolRecord[];
  infopolClue: CaseClue | null;
  infopolTimelineEvent: TimelineEvent | null;
  infopolQueries: string[];
  boardCards: BoardCard[];
  boardLinks: BoardLink[];
  notepadText: string;
  totalClues: number;
  setFps: (fps: number) => void;
  setSceneName: (sceneName: string) => void;
  setInteractionPrompt: (prompt: string | null) => void;
  setTransitioning: (isTransitioning: boolean) => void;
  toggleNotebook: () => void;
  setNotebookOpen: (isOpen: boolean) => void;
  toggleBoard: () => void;
  setBoardOpen: (isOpen: boolean) => void;
  toggleFlashlight: () => void;
  setFlashlight: (on: boolean) => void;
  openModal: (modal: ActiveModal) => void;
  closeModal: () => void;
  initCase: (data: CaseInitPayload) => void;
  collectClue: (clue: CaseClue) => void;
  addTimelineEvents: (events: TimelineEvent[]) => void;
  unlockPc: (clue?: CaseClue, timelineEvents?: TimelineEvent[]) => void;
  recordInfopolMatch: (plate: string) => void;
  addBoardCard: (card: BoardCard) => void;
  updateBoardCard: (id: string, patch: Partial<BoardCard>) => void;
  removeBoardCard: (id: string) => void;
  addBoardLink: (fromId: string, toId: string, label?: string) => void;
  updateBoardLink: (id: string, label: string) => void;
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

export const useGameStore = create<GameState>((set) => ({
  fps: 0,
  sceneName: 'Rua Principal',
  interactionPrompt: null,
  isTransitioning: false,
  isNotebookOpen: false,
  isBoardOpen: false,
  isFlashlightOn: false,
  activeModal: null,
  pcUnlocked: false,
  caseTitle: '',
  caseSummary: '',
  policeReport: '',
  statements: [],
  collectedClues: [],
  timeline: [],
  infopolRecords: [],
  infopolClue: null,
  infopolTimelineEvent: null,
  infopolQueries: [],
  boardCards: [],
  boardLinks: [],
  notepadText: '',
  totalClues: 0,

  setFps: (fps) => set({ fps }),
  setSceneName: (sceneName) => set({ sceneName }),
  setInteractionPrompt: (interactionPrompt) => set({ interactionPrompt }),
  setTransitioning: (isTransitioning) => set({ isTransitioning }),

  toggleNotebook: () =>
    set((state) => {
      const next = !state.isNotebookOpen;
      return {
        isNotebookOpen: next,
        isBoardOpen: next ? false : state.isBoardOpen,
        activeModal: next ? null : state.activeModal,
      };
    }),

  setNotebookOpen: (isNotebookOpen) =>
    set((state) => ({
      isNotebookOpen,
      isBoardOpen: isNotebookOpen ? false : state.isBoardOpen,
      activeModal: isNotebookOpen ? null : state.activeModal,
    })),

  toggleBoard: () =>
    set((state) => {
      const next = !state.isBoardOpen;
      return {
        isBoardOpen: next,
        isNotebookOpen: next ? false : state.isNotebookOpen,
        activeModal: next ? null : state.activeModal,
      };
    }),

  setBoardOpen: (isBoardOpen) =>
    set((state) => ({
      isBoardOpen,
      isNotebookOpen: isBoardOpen ? false : state.isNotebookOpen,
      activeModal: isBoardOpen ? null : state.activeModal,
    })),

  toggleFlashlight: () => set((state) => ({ isFlashlightOn: !state.isFlashlightOn })),
  setFlashlight: (isFlashlightOn) => set({ isFlashlightOn }),

  openModal: (activeModal) =>
    set({ activeModal, isNotebookOpen: false, isBoardOpen: false }),

  closeModal: () => set({ activeModal: null }),

  initCase: (data) =>
    set({
      caseTitle: data.title,
      caseSummary: data.summary,
      policeReport: data.policeReport,
      statements: data.statements,
      timeline: data.initialTimeline,
      infopolRecords: data.infopolRecords,
      infopolClue: data.infopolClue,
      infopolTimelineEvent: data.infopolTimelineEvent,
      infopolQueries: [],
      boardCards: [],
      boardLinks: [],
      notepadText: '',
      isBoardOpen: false,
      totalClues: data.totalClues,
      collectedClues: [],
      activeModal: null,
      pcUnlocked: false,
    }),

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

  recordInfopolMatch: (plate) =>
    set((state) => {
      const normalized = plate.trim().toUpperCase();
      const nextQueries = state.infopolQueries.includes(normalized)
        ? state.infopolQueries
        : [...state.infopolQueries, normalized];
      const nextClues =
        state.infopolClue &&
        !state.collectedClues.some((c) => c.id === state.infopolClue?.id)
          ? [...state.collectedClues, state.infopolClue]
          : state.collectedClues;
      const nextTimeline = state.infopolTimelineEvent
        ? mergeTimeline(state.timeline, [state.infopolTimelineEvent])
        : state.timeline;
      return {
        infopolQueries: nextQueries,
        collectedClues: nextClues,
        timeline: nextTimeline,
      };
    }),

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

  addBoardLink: (fromId, toId, label = '') =>
    set((state) => {
      if (fromId === toId) return state;
      const newLink: BoardLink = {
        id: `link_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        fromId,
        toId,
        label: label.trim(),
      };
      return { boardLinks: [...state.boardLinks, newLink] };
    }),

  updateBoardLink: (id, label) =>
    set((state) => ({
      boardLinks: state.boardLinks.map((l) =>
        l.id === id ? { ...l, label: label.trim() } : l
      ),
    })),

  removeBoardLink: (id) =>
    set((state) => ({
      boardLinks: state.boardLinks.filter((l) => l.id !== id),
    })),

  setNotepadText: (notepadText) => set({ notepadText }),
}));
