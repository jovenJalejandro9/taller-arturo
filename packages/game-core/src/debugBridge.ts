export type GameSceneState = 'BOOT' | 'MENU' | 'PLAYING' | 'PAUSED' | 'LEVEL_CLEAR' | 'GAME_OVER' | string;

export interface GameDebugState {
  game: string;
  scene: GameSceneState;
  score?: number;
  level?: number | string;
  elapsedSeconds?: number;
  player?: Record<string, unknown>;
  extra?: Record<string, unknown>;
}

export interface GameDebugBridge {
  getState: () => GameDebugState;
  advanceTime: (ms: number) => void;
  triggerAction?: (action: string, payload?: unknown) => void;
  loadLevel?: (levelId: string | number) => void;
  teleport?: (x: number, y: number, z?: number) => void;
}

declare global {
  interface Window {
    __GAME_DEBUG__?: GameDebugBridge;
  }
}

export function registerGameDebug(bridge: GameDebugBridge): void {
  window.__GAME_DEBUG__ = bridge;
}
