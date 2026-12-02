import type { Move, Player, Position, ResultLevel } from "./backgammon.types";

export type { ResultLevel };

/** Phase of a game. */
export type Phase = "opening" | "preroll" | "offer" | "moving" | "over";

/** How a game ended. */
export type FinishHow = "borne off" | "resigned" | "double declined";

/** Doubling cube: value and owner (-1 = centred, nobody owns it). */
export interface Cube {
  value: number;
  owner: Player | -1;
}

/** Final result of a game. */
export interface GameResult {
  level: ResultLevel;
  how: FinishHow;
  points: number;
}

/** A game in progress or finished; persisted so it survives reloads. */
export interface Game {
  id: number;
  started: number;
  names: [string, string];
  pos: Position;
  phase: Phase;
  turn: Player;
  /** Dice of the current roll; four equal values for doubles. */
  dice: number[];
  /** Opening roll, one die per player (0 = not rolled). */
  openDice: [number, number];
  /** Moves already played this turn. */
  played: Move[];
  /** Position at the start of the current move phase. */
  turnStart: Position | null;
  turns: number;
  cube: Cube;
  winner: Player | -1;
  result: GameResult | null;
  /** True once the game has been written to the history. */
  recorded: boolean;
  /** Moves of the previous turn, shown as hints to the next player. */
  last: Move[];
  /** Message per player panel. */
  notes: [string, string];
  /** Bear off only with the exact number; fixed when the game starts (missing = false). */
  exactBearOff?: boolean;
}

/** Key for a board location: point number as string, "bar" or "off". */
export type LocationKey = string;

/** One way to reach a target: the moves played on the way. */
export interface TargetOption {
  sig: string;
  moves: Move[];
}

/** Reachable targets of the selected checker, keyed by location. */
export type Targets = Record<LocationKey, TargetOption[]>;
