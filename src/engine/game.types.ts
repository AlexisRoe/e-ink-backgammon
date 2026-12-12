import type { NO_PLAYER } from "./backgammon.constants";
import type { Move, Player, Position, ResultLevel } from "./backgammon.types";

/** Re-exported so game code needs only this module. */
export type { ResultLevel };

/**
 * Phase of a game. `nomove` keeps a roll without legal moves on screen until
 * the roller hands over (or the countdown runs out).
 */
export type Phase = "opening" | "preroll" | "offer" | "moving" | "nomove" | "over";

/** How a game ended. */
export type FinishHow = "borne off" | "resigned" | "double declined";

/** Doubling cube: value and owner ({@link NO_PLAYER} = centred, nobody owns it). */
export interface Cube {
  /** Current stake multiplier (1–64). */
  value: number;
  /** Player who may redouble, or {@link NO_PLAYER} while centred. */
  owner: Player | typeof NO_PLAYER;
}

/** Final result of a game. */
export interface GameResult {
  /** Level that counted for the score. */
  level: ResultLevel;
  /** How the game ended. */
  how: FinishHow;
  /** Points won by the winner. */
  points: number;
}

/** A game in progress or finished; persisted so it survives reloads. */
export interface Game {
  /** Unique id (the start time in ms). */
  id: number;
  /** Start time in ms since the epoch. */
  started: number;
  /** Player names, White first. */
  names: [string, string];
  /** Current board position. */
  pos: Position;
  /** Current phase. */
  phase: Phase;
  /** Player on turn. */
  turn: Player;
  /** Dice of the current roll; four equal values for doubles. */
  dice: number[];
  /** Opening roll, one die per player (0 = not rolled). */
  openDice: [number, number];
  /** Moves already played this turn. */
  played: Move[];
  /** Position at the start of the current move phase. */
  turnStart: Position | null;
  /** Number of completed turns. */
  turns: number;
  /** Doubling cube. */
  cube: Cube;
  /** Winner once the game is over, otherwise {@link NO_PLAYER}. */
  winner: Player | typeof NO_PLAYER;
  /** Final result once the game is over. */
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
  /** Identifies the route by its stops and dice, e.g. "9:4|3:6". */
  signature: string;
  /** Moves played on the way, in order. */
  moves: Move[];
}

/** Reachable targets of the selected checker, keyed by location. */
export type Targets = Record<LocationKey, TargetOption[]>;
