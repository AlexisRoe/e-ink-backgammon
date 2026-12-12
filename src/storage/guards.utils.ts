import {
  CHECKERS_PER_PLAYER,
  DIE_FACES,
  DOUBLES_DICE_COUNT,
  INITIAL_CUBE_VALUE,
  MAX_CUBE,
  MAX_GAME_POINTS,
  NO_PLAYER,
  NOT_ROLLED,
  POINT_COUNT,
  POSITION_SLOTS,
  RESULT_BACKGAMMON,
  RESULT_DROPPED,
} from "@/engine/backgammon.constants";
import type { Move, Player, Position } from "@/engine/backgammon.types";
import type { Game, GameResult } from "@/engine/game.types";
import { BLACK, WHITE } from "@/engine/position.utils";
import {
  STORED_NAME_MAX_LENGTH,
  STORED_TEXT_MAX_LENGTH,
  STORED_TURNS_MAX,
} from "./storage.constants";

/** A parsed JSON object whose fields are not checked yet. */
type JsonObject = Record<string, unknown>;

/** True for a plain object. */
export function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** True for an integer in [min, max]. */
export function isInt(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

/** True for a finite number. */
export function isNum(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** True for a string of at most `max` characters. */
export function isStr(value: unknown, max = STORED_TEXT_MAX_LENGTH): value is string {
  return typeof value === "string" && value.length <= max;
}

/** True for a tuple of two values that pass `isItem`. */
export function isPair<T>(value: unknown, isItem: (item: unknown) => item is T): value is [T, T] {
  return Array.isArray(value) && value.length === 2 && isItem(value[0]) && isItem(value[1]);
}

/** True for White or Black. */
export const isPlayer = (value: unknown): value is Player => value === WHITE || value === BLACK;

/** True for White, Black or {@link NO_PLAYER}. */
export const isPlayerOrNone = (value: unknown): value is Player | typeof NO_PLAYER =>
  value === NO_PLAYER || isPlayer(value);

/** True for a die value 1–6. */
const isDie = (value: unknown): value is number => isInt(value, 1, DIE_FACES);

/** True for a checker count 0–15. */
const isCount = (value: unknown): value is number => isInt(value, 0, CHECKERS_PER_PLAYER);

/** True for a player name of a sane length. */
export const isName = (name: unknown): name is string => isStr(name, STORED_NAME_MAX_LENGTH);

/** True for a result level from dropped double to backgammon. */
export const isLevel = (value: unknown): boolean => isInt(value, RESULT_DROPPED, RESULT_BACKGAMMON);

/** True for a cube value from undoubled to the maximum. */
export const isCubeValue = (value: unknown): boolean => isInt(value, INITIAL_CUBE_VALUE, MAX_CUBE);

/** True for a turn or round count. */
export const isTurnCount = (value: unknown): boolean => isInt(value, 0, STORED_TURNS_MAX);

/** True for a structurally valid position with 15 checkers per side. */
export function isPosition(value: unknown): value is Position {
  if (!isObject(value)) return false;

  const { pts, bar, off } = value;

  const isSignedCount = (count: unknown) => isInt(count, -CHECKERS_PER_PLAYER, CHECKERS_PER_PLAYER);

  if (!Array.isArray(pts) || pts.length !== POSITION_SLOTS || !pts.every(isSignedCount)) {
    return false;
  }

  if (!isPair(bar, isCount) || !isPair(off, isCount)) return false;

  let whiteCheckers = bar[WHITE] + off[WHITE];
  let blackCheckers = bar[BLACK] + off[BLACK];

  for (const signedCount of pts as number[]) {
    if (signedCount > 0) whiteCheckers += signedCount;
    else blackCheckers -= signedCount;
  }

  const fullSet = whiteCheckers === CHECKERS_PER_PLAYER && blackCheckers === CHECKERS_PER_PLAYER;

  return fullSet && pts[0] === 0 && pts[POSITION_SLOTS - 1] === 0;
}

/** True for a valid single move. */
export function isMove(value: unknown): value is Move {
  if (!isObject(value)) return false;

  const fromOk = value.from === "bar" || isInt(value.from, 1, POINT_COUNT);
  const toOk = value.to === "off" || isInt(value.to, 1, POINT_COUNT);
  const hitOk = value.hit === undefined || typeof value.hit === "boolean";

  return fromOk && toOk && isDie(value.die) && hitOk;
}

/** True for a valid final result. */
function isResult(value: unknown): value is GameResult {
  return (
    isObject(value) &&
    isLevel(value.level) &&
    (value.how === "borne off" || value.how === "resigned" || value.how === "double declined") &&
    isInt(value.points, 1, MAX_GAME_POINTS)
  );
}

/** Valid game phases. */
const PHASES = new Set(["opening", "preroll", "offer", "moving", "nomove", "over"]);

/** True for a list of at most four valid moves (one turn of doubles). */
const isMoveList = (value: unknown): boolean =>
  Array.isArray(value) && value.length <= DOUBLES_DICE_COUNT && value.every(isMove);

/** True for a structurally valid persisted game. */
export function isGame(value: unknown): value is Game {
  if (!isObject(value)) return false;

  const stored = value;
  const cube = stored.cube;

  return (
    isNum(stored.id) &&
    isNum(stored.started) &&
    isPair(stored.names, isName) &&
    isPosition(stored.pos) &&
    typeof stored.phase === "string" &&
    PHASES.has(stored.phase) &&
    isPlayer(stored.turn) &&
    Array.isArray(stored.dice) &&
    stored.dice.length <= DOUBLES_DICE_COUNT &&
    stored.dice.every(isDie) &&
    isPair(stored.openDice, (die): die is number => isInt(die, NOT_ROLLED, DIE_FACES)) &&
    isMoveList(stored.played) &&
    (stored.turnStart === null || isPosition(stored.turnStart)) &&
    isTurnCount(stored.turns) &&
    isObject(cube) &&
    isCubeValue(cube.value) &&
    isPlayerOrNone(cube.owner) &&
    isPlayerOrNone(stored.winner) &&
    (stored.result === null || isResult(stored.result)) &&
    typeof stored.recorded === "boolean" &&
    isMoveList(stored.last) &&
    isPair(stored.notes, (note): note is string => isStr(note)) &&
    (stored.exactBearOff === undefined || typeof stored.exactBearOff === "boolean") &&
    (stored.phase !== "moving" || (stored.turnStart !== null && stored.dice.length > 0)) &&
    (stored.phase !== "nomove" || stored.dice.length > 0) &&
    (stored.phase !== "over" || (stored.winner !== NO_PLAYER && stored.result !== null))
  );
}
