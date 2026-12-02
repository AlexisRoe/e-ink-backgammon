import type { Move, Position } from "@/engine/backgammon.types";
import type { Game, GameResult } from "@/engine/game.types";

type Obj = Record<string, unknown>;

/** True for a plain object. */
export function isObject(v: unknown): v is Obj {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** True for an integer in [min, max]. */
export function isInt(v: unknown, min: number, max: number): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
}

/** True for a finite number. */
export function isNum(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

/** True for a string of at most `max` characters. */
export function isStr(v: unknown, max = 200): v is string {
  return typeof v === "string" && v.length <= max;
}

/** True for a tuple of two values that pass `item`. */
export function isPair<T>(v: unknown, item: (x: unknown) => x is T): v is [T, T] {
  return Array.isArray(v) && v.length === 2 && item(v[0]) && item(v[1]);
}

const isPlayer = (v: unknown): v is 0 | 1 => v === 0 || v === 1;
const isDie = (v: unknown): v is number => isInt(v, 1, 6);
const isCount = (v: unknown): v is number => isInt(v, 0, 15);

/** True for a structurally valid position with 15 checkers per side. */
export function isPosition(v: unknown): v is Position {
  if (!isObject(v)) return false;
  const { pts, bar, off } = v;
  if (!Array.isArray(pts) || pts.length !== 26 || !pts.every((x) => isInt(x, -15, 15))) {
    return false;
  }
  if (!isPair(bar, isCount) || !isPair(off, isCount)) return false;
  let w = bar[0] + off[0];
  let b = bar[1] + off[1];
  for (const x of pts as number[]) {
    if (x > 0) w += x;
    else b -= x;
  }
  return w === 15 && b === 15 && pts[0] === 0 && pts[25] === 0;
}

/** True for a valid single move. */
export function isMove(v: unknown): v is Move {
  if (!isObject(v)) return false;
  const fromOk = v.from === "bar" || isInt(v.from, 1, 24);
  const toOk = v.to === "off" || isInt(v.to, 1, 24);
  return fromOk && toOk && isDie(v.die) && (v.hit === undefined || typeof v.hit === "boolean");
}

function isResult(v: unknown): v is GameResult {
  return (
    isObject(v) &&
    isInt(v.level, 0, 3) &&
    (v.how === "borne off" || v.how === "resigned" || v.how === "double declined") &&
    isInt(v.points, 1, 192)
  );
}

const PHASES = new Set(["opening", "preroll", "offer", "moving", "over"]);

/** True for a structurally valid persisted game. */
export function isGame(v: unknown): v is Game {
  if (!isObject(v)) return false;
  const cube = v.cube;
  return (
    isNum(v.id) &&
    isNum(v.started) &&
    isPair(v.names, (x): x is string => isStr(x, 50)) &&
    isPosition(v.pos) &&
    typeof v.phase === "string" &&
    PHASES.has(v.phase) &&
    isPlayer(v.turn) &&
    Array.isArray(v.dice) &&
    v.dice.length <= 4 &&
    v.dice.every(isDie) &&
    isPair(v.openDice, (x): x is number => isInt(x, 0, 6)) &&
    Array.isArray(v.played) &&
    v.played.length <= 4 &&
    v.played.every(isMove) &&
    (v.turnStart === null || isPosition(v.turnStart)) &&
    isInt(v.turns, 0, 100000) &&
    isObject(cube) &&
    isInt(cube.value, 1, 64) &&
    (cube.owner === -1 || isPlayer(cube.owner)) &&
    (v.winner === -1 || isPlayer(v.winner)) &&
    (v.result === null || isResult(v.result)) &&
    typeof v.recorded === "boolean" &&
    Array.isArray(v.last) &&
    v.last.length <= 4 &&
    v.last.every(isMove) &&
    isPair(v.notes, (x): x is string => isStr(x)) &&
    (v.exactBearOff === undefined || typeof v.exactBearOff === "boolean") &&
    (v.phase !== "moving" || (v.turnStart !== null && v.dice.length > 0)) &&
    (v.phase !== "over" || (v.winner !== -1 && v.result !== null))
  );
}
