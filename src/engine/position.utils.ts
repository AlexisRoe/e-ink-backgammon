import type { Player, Position } from "./backgammon.types";

/** White. */
export const WHITE: Player = 0;
/** Black. */
export const BLACK: Player = 1;
/** Sign of a player's checkers in `Position.pts`. */
export const SIGN: Readonly<Record<Player, number>> = { 0: 1, 1: -1 };

/** Returns the other player. */
export function opponent(p: Player): Player {
  return p === WHITE ? BLACK : WHITE;
}

/** Standard starting position. */
export function newPosition(): Position {
  const pts = new Array<number>(26).fill(0);
  pts[24] = 2;
  pts[13] = 5;
  pts[8] = 3;
  pts[6] = 5;
  pts[1] = -2;
  pts[12] = -5;
  pts[17] = -3;
  pts[19] = -5;
  return { pts, bar: [0, 0], off: [0, 0] };
}

/** Deep copy of a position. */
export function clonePos(s: Position): Position {
  return { pts: s.pts.slice(), bar: [s.bar[0], s.bar[1]], off: [s.off[0], s.off[1]] };
}

/** Number of checkers player `p` has on point `i`. */
export function own(s: Position, p: Player, i: number): number {
  const v = s.pts[i] ?? 0;
  return p === WHITE ? Math.max(v, 0) : Math.max(-v, 0);
}

/** Distance of point `i` from bearing off, seen from player `p`. */
export function pipOf(p: Player, i: number): number {
  return p === WHITE ? i : 25 - i;
}

/** Point number at distance `d` from bearing off, seen from player `p`. */
export function ptFromPip(p: Player, d: number): number {
  return p === WHITE ? d : 25 - d;
}

/** True when all of `p`'s checkers are in the home board (none on the bar). */
export function allHome(s: Position, p: Player): boolean {
  if (s.bar[p]) return false;
  for (let i = 1; i <= 24; i++) if (own(s, p, i) && pipOf(p, i) > 6) return false;
  return true;
}

/** Pip count of player `p`. */
export function pipCount(s: Position, p: Player): number {
  let t = s.bar[p] * 25;
  for (let i = 1; i <= 24; i++) t += own(s, p, i) * pipOf(p, i);
  return t;
}
