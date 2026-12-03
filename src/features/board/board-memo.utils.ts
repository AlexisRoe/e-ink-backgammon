import type { Move, Position } from "@/engine/backgammon.types";

/** True when both positions hold the same checkers (the store clones the game on every action). */
export function samePosition(a: Position, b: Position): boolean {
  if (a === b) return true;
  if (a.bar[0] !== b.bar[0] || a.bar[1] !== b.bar[1]) return false;
  if (a.off[0] !== b.off[0] || a.off[1] !== b.off[1]) return false;
  if (a.pts.length !== b.pts.length) return false;
  return a.pts.every((v, i) => v === b.pts[i]);
}

/** True when both sets contain the same keys. */
export function sameKeys(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  if (a === b) return true;
  if (a.size !== b.size) return false;
  for (const k of a) if (!b.has(k)) return false;
  return true;
}

/** True when both move lists hold the same moves in the same order. */
export function sameMoves(a: readonly Move[], b: readonly Move[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  return a.every((m, i) => {
    const o = b[i];
    return o !== undefined && m.from === o.from && m.to === o.to && m.die === o.die;
  });
}
