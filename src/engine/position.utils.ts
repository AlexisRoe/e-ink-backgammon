import type { Player, Position } from "./backgammon.types";

/** White. */
export const WHITE: Player = 0;
/** Black. */
export const BLACK: Player = 1;
/** Sign of a player's checkers in `Position.pts`. */
export const SIGN: Readonly<Record<Player, number>> = { 0: 1, 1: -1 };

/** Returns the other player. */
export function opponent(player: Player): Player {
  return player === WHITE ? BLACK : WHITE;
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
export function clonePosition(position: Position): Position {
  return {
    pts: position.pts.slice(),
    bar: [position.bar[0], position.bar[1]],
    off: [position.off[0], position.off[1]],
  };
}

/** Number of checkers `player` has on `point`. */
export function checkersOf(position: Position, player: Player, point: number): number {
  const signedCount = position.pts[point] ?? 0;

  return player === WHITE ? Math.max(signedCount, 0) : Math.max(-signedCount, 0);
}

/** Distance of `point` from bearing off, seen from `player`. */
export function pipDistance(player: Player, point: number): number {
  return player === WHITE ? point : 25 - point;
}

/** Point number at distance `pip` from bearing off, seen from `player`. */
export function pointAtPip(player: Player, pip: number): number {
  return player === WHITE ? pip : 25 - pip;
}

/** True when all of `player`'s checkers are in the home board (none on the bar). */
export function allHome(position: Position, player: Player): boolean {
  if (position.bar[player]) return false;

  for (let i = 1; i <= 24; i++) {
    if (checkersOf(position, player, i) && pipDistance(player, i) > 6) return false;
  }

  return true;
}

/** Pip count of `player`. */
export function pipCount(position: Position, player: Player): number {
  let total = position.bar[player] * 25;

  for (let i = 1; i <= 24; i++) total += checkersOf(position, player, i) * pipDistance(player, i);

  return total;
}
