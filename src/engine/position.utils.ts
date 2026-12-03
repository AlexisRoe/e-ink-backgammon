import {
  BAR_PIP,
  HOME_BOARD_POINTS,
  POINT_COUNT,
  POSITION_SLOTS,
  STARTING_POINTS,
} from "./backgammon.constants";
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
  const pts = new Array<number>(POSITION_SLOTS).fill(0);

  for (const [point, signedCount] of Object.entries(STARTING_POINTS)) {
    pts[Number(point)] = signedCount;
  }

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
  return player === WHITE ? point : BAR_PIP - point;
}

/** Point number at distance `pip` from bearing off, seen from `player`. */
export function pointAtPip(player: Player, pip: number): number {
  return player === WHITE ? pip : BAR_PIP - pip;
}

/** True when all of `player`'s checkers are in the home board (none on the bar). */
export function allHome(position: Position, player: Player): boolean {
  if (position.bar[player]) return false;

  for (let i = 1; i <= POINT_COUNT; i++) {
    if (checkersOf(position, player, i) && pipDistance(player, i) > HOME_BOARD_POINTS) return false;
  }

  return true;
}

/** Pip count of `player`. */
export function pipCount(position: Position, player: Player): number {
  let total = position.bar[player] * BAR_PIP;

  for (let i = 1; i <= POINT_COUNT; i++)
    total += checkersOf(position, player, i) * pipDistance(player, i);

  return total;
}
