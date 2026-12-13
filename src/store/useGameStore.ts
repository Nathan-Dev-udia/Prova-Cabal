import { create } from 'zustand';

interface GameState {
  fps: number;
  sceneName: string;
  interactionPrompt: string | null;
  setFps: (fps: number) => void;
  setSceneName: (sceneName: string) => void;
  setInteractionPrompt: (prompt: string | null) => void;
}

export const useGameStore = create<GameState>((set) => ({
  fps: 0,
  sceneName: 'Rua Principal',
  interactionPrompt: null,
  setFps: (fps) => set({ fps }),
  setSceneName: (sceneName) => set({ sceneName }),
  setInteractionPrompt: (interactionPrompt) => set({ interactionPrompt }),
}));
