import type { Move, Position } from "@/engine/backgammon.types";
import type { Game, GameResult } from "@/engine/game.types";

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
export function isStr(value: unknown, max = 200): value is string {
  return typeof value === "string" && value.length <= max;
}

/** True for a tuple of two values that pass `isItem`. */
export function isPair<T>(value: unknown, isItem: (item: unknown) => item is T): value is [T, T] {
  return Array.isArray(value) && value.length === 2 && isItem(value[0]) && isItem(value[1]);
}

/** True for 0 (White) or 1 (Black). */
const isPlayer = (value: unknown): value is 0 | 1 => value === 0 || value === 1;
/** True for a die value 1–6. */
const isDie = (value: unknown): value is number => isInt(value, 1, 6);
/** True for a checker count 0–15. */
const isCount = (value: unknown): value is number => isInt(value, 0, 15);

/** True for a structurally valid position with 15 checkers per side. */
export function isPosition(value: unknown): value is Position {
  if (!isObject(value)) return false;

  const { pts, bar, off } = value;

  if (!Array.isArray(pts) || pts.length !== 26 || !pts.every((count) => isInt(count, -15, 15))) {
    return false;
  }

  if (!isPair(bar, isCount) || !isPair(off, isCount)) return false;

  let whiteCheckers = bar[0] + off[0];
  let blackCheckers = bar[1] + off[1];

  for (const signedCount of pts as number[]) {
    if (signedCount > 0) whiteCheckers += signedCount;
    else blackCheckers -= signedCount;
  }

  return whiteCheckers === 15 && blackCheckers === 15 && pts[0] === 0 && pts[25] === 0;
}

/** True for a valid single move. */
export function isMove(value: unknown): value is Move {
  if (!isObject(value)) return false;

  const fromOk = value.from === "bar" || isInt(value.from, 1, 24);
  const toOk = value.to === "off" || isInt(value.to, 1, 24);
  const hitOk = value.hit === undefined || typeof value.hit === "boolean";

  return fromOk && toOk && isDie(value.die) && hitOk;
}

/** True for a valid final result. */
function isResult(value: unknown): value is GameResult {
  return (
    isObject(value) &&
    isInt(value.level, 0, 3) &&
    (value.how === "borne off" || value.how === "resigned" || value.how === "double declined") &&
    isInt(value.points, 1, 192)
  );
}

/** Valid game phases. */
const PHASES = new Set(["opening", "preroll", "offer", "moving", "over"]);

/** True for a list of at most four valid moves. */
const isMoveList = (value: unknown): boolean =>
  Array.isArray(value) && value.length <= 4 && value.every(isMove);

/** True for a structurally valid persisted game. */
export function isGame(value: unknown): value is Game {
  if (!isObject(value)) return false;

  const stored = value;
  const cube = stored.cube;

  return (
    isNum(stored.id) &&
    isNum(stored.started) &&
    isPair(stored.names, (name): name is string => isStr(name, 50)) &&
    isPosition(stored.pos) &&
    typeof stored.phase === "string" &&
    PHASES.has(stored.phase) &&
    isPlayer(stored.turn) &&
    Array.isArray(stored.dice) &&
    stored.dice.length <= 4 &&
    stored.dice.every(isDie) &&
    isPair(stored.openDice, (die): die is number => isInt(die, 0, 6)) &&
    isMoveList(stored.played) &&
    (stored.turnStart === null || isPosition(stored.turnStart)) &&
    isInt(stored.turns, 0, 100000) &&
    isObject(cube) &&
    isInt(cube.value, 1, 64) &&
    (cube.owner === -1 || isPlayer(cube.owner)) &&
    (stored.winner === -1 || isPlayer(stored.winner)) &&
    (stored.result === null || isResult(stored.result)) &&
    typeof stored.recorded === "boolean" &&
    isMoveList(stored.last) &&
    isPair(stored.notes, (note): note is string => isStr(note)) &&
    (stored.exactBearOff === undefined || typeof stored.exactBearOff === "boolean") &&
    (stored.phase !== "moving" || (stored.turnStart !== null && stored.dice.length > 0)) &&
    (stored.phase !== "over" || (stored.winner !== -1 && stored.result !== null))
  );
}
