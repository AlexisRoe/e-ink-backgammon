import type { Move, Position } from "@/engine/backgammon.types";
import { sameMove } from "@/engine/moves.utils";

/** True when both positions hold the same checkers (the store clones the game on every action). */
export function samePosition(first: Position, second: Position): boolean {
  if (first === second) return true;

  if (first.bar[0] !== second.bar[0] || first.bar[1] !== second.bar[1]) return false;

  if (first.off[0] !== second.off[0] || first.off[1] !== second.off[1]) return false;

  if (first.pts.length !== second.pts.length) return false;

  return first.pts.every((count, i) => count === second.pts[i]);
}

/** True when both sets contain the same keys. */
export function sameKeys(first: ReadonlySet<string>, second: ReadonlySet<string>): boolean {
  if (first === second) return true;

  if (first.size !== second.size) return false;

  return [...first].every((key) => second.has(key));
}

/** True when both move lists hold the same moves in the same order. */
export function sameMoves(first: readonly Move[], second: readonly Move[]): boolean {
  if (first === second) return true;

  if (first.length !== second.length) return false;

  return first.every((move, i) => {
    const other = second[i];

    return other !== undefined && sameMove(move, other);
  });
}
