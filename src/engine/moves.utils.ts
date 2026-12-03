import {
  BAR_PIP,
  HOME_BOARD_POINTS,
  POINT_COUNT,
  RESULT_BACKGAMMON,
  RESULT_GAMMON,
  RESULT_SINGLE,
  ROLL_DICE_COUNT,
} from "./backgammon.constants";
import type { Move, Player, Position, ResultLevel } from "./backgammon.types";
import {
  allHome,
  checkersOf,
  clonePosition,
  opponent,
  pipDistance,
  pointAtPip,
  SIGN,
} from "./position.utils";

/** True when `player` has a checker in the home board farther away than `pip`. */
function hasCheckerAbove(position: Position, player: Player, pip: number): boolean {
  for (let higherPip = pip + 1; higherPip <= HOME_BOARD_POINTS; higherPip++) {
    if (checkersOf(position, player, pointAtPip(player, higherPip))) return true;
  }

  return false;
}

/** The bar entry `player` can make with `die`, if the entry point is open. */
function barEntryMoves(position: Position, player: Player, die: number): Move[] {
  const entryPoint = pointAtPip(player, BAR_PIP - die);

  if (checkersOf(position, opponent(player), entryPoint) > 1) return [];

  return [{ from: "bar", to: entryPoint, die }];
}

/**
 * All single moves `player` can make with `die`. Checkers on the bar must
 * enter first. With `exactBearOff` a checker bears off only with the exact number.
 */
export function singleMoves(
  position: Position,
  player: Player,
  die: number,
  exactBearOff = false,
): Move[] {
  if (position.bar[player] > 0) return barEntryMoves(position, player, die);

  const moves: Move[] = [];
  const opponentPlayer = opponent(player);
  const home = allHome(position, player);

  for (let i = 1; i <= POINT_COUNT; i++) {
    if (!checkersOf(position, player, i)) continue;

    const sourcePip = pipDistance(player, i);
    const targetPip = sourcePip - die;

    if (targetPip >= 1) {
      const targetPoint = pointAtPip(player, targetPip);

      if (checkersOf(position, opponentPlayer, targetPoint) <= 1) {
        moves.push({ from: i, to: targetPoint, die });
      }

      continue;
    }

    if (!home) continue;

    // A higher die bears off only from the highest occupied point.
    const canBearOff =
      targetPip === 0 || (!exactBearOff && !hasCheckerAbove(position, player, sourcePip));

    if (canBearOff) moves.push({ from: i, to: "off", die });
  }

  return moves;
}

/** Applies `move` for `player`; returns the new position and whether a blot was hit. */
export function applyMove(
  position: Position,
  player: Player,
  move: Move,
): { position: Position; hit: boolean } {
  const next = clonePosition(position);
  const sign = SIGN[player];
  const opponentPlayer = opponent(player);
  let hit = false;

  if (move.from === "bar") next.bar[player]--;
  else next.pts[move.from] = (next.pts[move.from] ?? 0) - sign;

  if (move.to === "off") {
    next.off[player]++;

    return { position: next, hit };
  }

  if (checkersOf(next, opponentPlayer, move.to) === 1) {
    next.pts[move.to] = 0;
    next.bar[opponentPlayer]++;
    hit = true;
  }

  next.pts[move.to] = (next.pts[move.to] ?? 0) + sign;

  return { position: next, hit };
}

/** All maximal legal move sequences for a roll and their length. */
export interface SequenceSet {
  /** Every maximal legal sequence of moves. */
  sequences: Move[][];
  /** Number of moves in each sequence. */
  maxLen: number;
}

/**
 * Every maximal legal sequence for this roll. Enforces "use as many dice as
 * possible" and "if only one die can be used, use the higher one".
 * `exactBearOff` restricts bearing off to the exact number.
 */
export function allSequences(
  position: Position,
  player: Player,
  dice: readonly number[],
  exactBearOff = false,
): SequenceSet {
  let sequences: Move[][] = [];
  let maxLen = 0;

  /** Keeps `sequence` if it is at least as long as the longest found so far. */
  function keepIfLongest(sequence: Move[]): void {
    if (sequence.length < maxLen) return;

    if (sequence.length > maxLen) {
      maxLen = sequence.length;
      sequences = [];
    }

    sequences.push(sequence);
  }

  /** Extends `sequence` by every legal move with each remaining die, depth first. */
  function collectSequences(current: Position, remainingDice: readonly number[], sequence: Move[]) {
    let extended = false;
    const triedDice = new Set<number>();

    for (let k = 0; k < remainingDice.length; k++) {
      const die = remainingDice[k] as number;

      if (triedDice.has(die)) continue;

      triedDice.add(die);
      const moves = singleMoves(current, player, die, exactBearOff);

      if (!moves.length) continue;

      const diceLeft = remainingDice.slice();
      diceLeft.splice(k, 1);

      for (const move of moves) {
        extended = true;
        const applied = applyMove(current, player, move);
        collectSequences(
          applied.position,
          diceLeft,
          sequence.concat([{ ...move, hit: applied.hit }]),
        );
      }
    }

    if (!extended) keepIfLongest(sequence);
  }

  collectSequences(position, dice, []);
  const [firstDie, secondDie] = dice;

  if (maxLen === 1 && dice.length === ROLL_DICE_COUNT && firstDie !== secondDie) {
    const higherDie = Math.max(firstDie as number, secondDie as number);
    /** True when the sequence plays the higher die. */
    const usesHigher = (sequence: Move[]) => sequence[0]?.die === higherDie;

    if (sequences.some(usesHigher)) sequences = sequences.filter(usesHigher);
  }

  return { sequences, maxLen };
}

/** True when both moves have the same origin, destination and die. */
export function sameMove(first: Move, second: Move): boolean {
  return first.from === second.from && first.to === second.to && first.die === second.die;
}

/** Result level when `winner` has won in `position`: 1 single, 2 gammon, 3 backgammon. */
export function resultLevel(position: Position, winner: Player): Exclude<ResultLevel, 0> {
  const loser = opponent(winner);

  if (position.off[loser] > 0) return RESULT_SINGLE;

  if (position.bar[loser] > 0) return RESULT_BACKGAMMON;

  for (let i = 1; i <= POINT_COUNT; i++) {
    if (checkersOf(position, loser, i) && pipDistance(winner, i) <= HOME_BOARD_POINTS) {
      return RESULT_BACKGAMMON;
    }
  }

  return RESULT_GAMMON;
}
