import { create } from 'zustand';
import type { CaseClue, CaseStatement } from '../game/caseTypes';

interface CaseInitPayload {
  title: string;
  summary: string;
  statements: CaseStatement[];
  totalClues: number;
}

interface GameState {
  fps: number;
  sceneName: string;
  interactionPrompt: string | null;
  isTransitioning: boolean;
  isNotebookOpen: boolean;
  caseTitle: string;
  caseSummary: string;
  statements: CaseStatement[];
  collectedClues: CaseClue[];
  totalClues: number;
  recentClue: CaseClue | null;
  inspectionNotice: string | null;
  setFps: (fps: number) => void;
  setSceneName: (sceneName: string) => void;
  setInteractionPrompt: (prompt: string | null) => void;
  setTransitioning: (isTransitioning: boolean) => void;
  toggleNotebook: () => void;
  setNotebookOpen: (isOpen: boolean) => void;
  initCase: (data: CaseInitPayload) => void;
  collectClue: (clue: CaseClue) => void;
  setInspectionNotice: (notice: string | null) => void;
  clearRecentClue: () => void;
}

export const useGameStore = create<GameState>((set) => ({
  fps: 0,
  sceneName: 'Rua Principal',
  interactionPrompt: null,
  isTransitioning: false,
  isNotebookOpen: false,
  caseTitle: '',
  caseSummary: '',
  statements: [],
  collectedClues: [],
  totalClues: 0,
  recentClue: null,
  inspectionNotice: null,

  setFps: (fps) => set({ fps }),
  setSceneName: (sceneName) => set({ sceneName }),
  setInteractionPrompt: (interactionPrompt) => set({ interactionPrompt }),
  setTransitioning: (isTransitioning) => set({ isTransitioning }),

  toggleNotebook: () =>
    set((state) => ({
      isNotebookOpen: !state.isNotebookOpen,
      recentClue: !state.isNotebookOpen ? null : state.recentClue,
      inspectionNotice: !state.isNotebookOpen ? null : state.inspectionNotice,
    })),

  setNotebookOpen: (isNotebookOpen) =>
    set((state) => ({
      isNotebookOpen,
      recentClue: isNotebookOpen ? null : state.recentClue,
      inspectionNotice: isNotebookOpen ? null : state.inspectionNotice,
    })),

  initCase: (data) =>
    set({
      caseTitle: data.title,
      caseSummary: data.summary,
      statements: data.statements,
      totalClues: data.totalClues,
      collectedClues: [],
      recentClue: null,
      inspectionNotice: null,
    }),

  collectClue: (clue) =>
    set((state) => {
      const alreadyCollected = state.collectedClues.some((c) => c.id === clue.id);
      return {
        collectedClues: alreadyCollected
          ? state.collectedClues
          : [...state.collectedClues, clue],
        recentClue: clue,
        inspectionNotice: null,
      };
    }),

  setInspectionNotice: (inspectionNotice) =>
    set({ inspectionNotice, recentClue: null }),

  clearRecentClue: () => set({ recentClue: null, inspectionNotice: null }),
}));
