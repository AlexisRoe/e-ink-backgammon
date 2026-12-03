import type { Position } from "@/engine/backgammon.types";

/**
 * Builds a position from point counts (positive White, negative Black). Checkers
 * not placed are counted as borne off unless `bar` holds them.
 */
export function makePosition(
  points: Record<number, number>,
  bar: [number, number] = [0, 0],
): Position {
  const pts = new Array<number>(26).fill(0);
  let whiteCheckers = bar[0];
  let blackCheckers = bar[1];
  for (const [point, count] of Object.entries(points)) {
    pts[Number(point)] = count;
    if (count > 0) whiteCheckers += count;
    else blackCheckers -= count;
  }
  return { pts, bar, off: [15 - whiteCheckers, 15 - blackCheckers] };
}
