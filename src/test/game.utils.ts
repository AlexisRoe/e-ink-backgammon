import type { Game } from "@/engine/game.types";
import { GAME_STORAGE_KEY } from "@/storage/storage.constants";
import { createGame, useGameStore } from "@/stores/game.store";

/** Stores `patch` on top of a fresh game and loads it like an app start. */
export function loadGame(patch: Partial<Game>): void {
  const stored = { ...createGame(["White", "Black"], 1000), ...patch };
  localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(stored));
  useGameStore.getState().load();
}

/** Current game. */
export function game(): Game {
  return useGameStore.getState().game;
}
