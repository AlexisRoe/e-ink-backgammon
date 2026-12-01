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
  let w = bar[0];
  let b = bar[1];
  for (const [k, v] of Object.entries(points)) {
    pts[Number(k)] = v;
    if (v > 0) w += v;
    else b -= v;
  }
  return { pts, bar, off: [15 - w, 15 - b] };
}
