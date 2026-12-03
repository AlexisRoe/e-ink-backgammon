import {
  DOUBLES_DICE_COUNT,
  INITIAL_CUBE_VALUE,
  MAX_CUBE,
  NO_PLAYER,
  RESULT_DROPPED,
  RESULT_SINGLE,
} from "./backgammon.constants";
import type { Move, Player, ResultLevel } from "./backgammon.types";
import type { Cube, Game, TargetOption, Targets } from "./game.types";
import { sameMove } from "./moves.utils";
import { opponent } from "./position.utils";

/** Sequences that start with the moves already played this turn. */
export function matchingSequences(sequences: readonly Move[][], played: readonly Move[]): Move[][] {
  return sequences.filter((sequence) =>
    played.every((playedMove, j) => {
      const candidate = sequence[j];

      return candidate !== undefined && sameMove(candidate, playedMove);
    }),
  );
}

/** Locations the next checker can be moved from. */
export function movableSources(sequences: readonly Move[][], played: readonly Move[]): Set<string> {
  const sourceKeys = new Set<string>();

  for (const sequence of matchingSequences(sequences, played)) {
    const nextMove = sequence[played.length];

    if (nextMove) sourceKeys.add(String(nextMove.from));
  }

  return sourceKeys;
}

/**
 * Adds every stop the checker on `src` reaches in `sequence` from move
 * `firstIndex` on, as long as the same checker keeps moving.
 */
function addRouteStops(
  targets: Targets,
  sequence: readonly Move[],
  firstIndex: number,
  src: number | "bar",
): void {
  let location: number | "bar" | "off" = src;
  const path: Move[] = [];

  for (let j = firstIndex; j < sequence.length; j++) {
    const move = sequence[j] as Move;

    if (move.from !== location) return;

    path.push(move);
    location = move.to;
    const key = String(location);
    const signature = path.map((step) => `${step.to}:${step.die}`).join("|");
    const options = targets[key] ?? [];
    targets[key] = options;

    if (!options.some((option) => option.signature === signature)) {
      options.push({ signature, moves: path.slice() });
    }

    if (location === "off") return;
  }
}

/**
 * Every location the checker on `src` can reach this turn: single steps and
 * every combined stop when the same checker keeps moving.
 */
export function targetsFor(
  sequences: readonly Move[][],
  played: readonly Move[],
  src: number | "bar",
): Targets {
  const targets: Targets = {};

  for (const sequence of matchingSequences(sequences, played)) {
    if (sequence[played.length]?.from === src) {
      addRouteStops(targets, sequence, played.length, src);
    }
  }

  return targets;
}

/** One way to reach a target, identified by the points where it hits. */
export interface RouteGroup {
  /** Points where the route hits an opposing blot. */
  hits: number[];
  /** Moves of the route. */
  moves: Move[];
}

/**
 * Groups the ways to reach one target by the points where they hit. Returns
 * one representative route per distinct set of hits.
 */
export function routeGroups(options: readonly TargetOption[]): RouteGroup[] {
  const groups = new Map<string, RouteGroup>();

  for (const option of options) {
    const hits = option.moves.filter((move) => move.hit).map((move) => move.to as number);
    const hitsKey = hits.join(",");

    if (!groups.has(hitsKey)) groups.set(hitsKey, { hits, moves: option.moves });
  }

  return [...groups.values()];
}

/** True when all playable dice of the turn are used. */
export function isComplete(game: Pick<Game, "phase" | "played">, maxLen: number): boolean {
  return game.phase === "moving" && game.played.length >= maxLen;
}

/** Player who has to act: the opponent answers a double offer, otherwise the player on turn. */
export function actor(game: Pick<Game, "phase" | "turn">): Player {
  return game.phase === "offer" ? opponent(game.turn) : game.turn;
}

/** True while nothing has been played: the opening is running or the starter has not rolled yet. */
export function isUntouched(game: Pick<Game, "phase" | "turns">): boolean {
  return game.turns === 0 && (game.phase === "opening" || game.phase === "preroll");
}

/** True when `player` may offer a double now (never before the first turn is played). */
export function canDouble(
  game: Pick<Game, "phase" | "turn" | "cube" | "turns">,
  player: Player,
  cubeEnabled: boolean,
): boolean {
  return (
    cubeEnabled &&
    game.turns > 0 &&
    game.phase === "preroll" &&
    game.turn === player &&
    game.cube.value < MAX_CUBE &&
    (game.cube.owner === NO_PLAYER || game.cube.owner === player)
  );
}

/**
 * Points won and the level that counts. A dropped double (level 0) scores the
 * cube value. With the Jacoby rule, gammons and backgammons count as a single
 * game while the cube was never turned.
 */
export function scoreResult(
  level: ResultLevel,
  cube: Cube,
  jacoby: boolean,
): { level: ResultLevel; points: number } {
  if (level === RESULT_DROPPED) return { level, points: cube.value };

  const neverDoubled = cube.owner === NO_PLAYER && cube.value === INITIAL_CUBE_VALUE;

  if (level > RESULT_SINGLE && jacoby && neverDoubled) {
    return { level: RESULT_SINGLE, points: RESULT_SINGLE * INITIAL_CUBE_VALUE };
  }

  return { level, points: level * cube.value };
}

/** Text of the current roll, e.g. "6-4" or "3-3". */
export function rollText(dice: readonly number[]): string {
  return dice.length === DOUBLES_DICE_COUNT ? `${dice[0]}-${dice[0]}` : dice.join("-");
}

/** Dice of a regular roll: doubles count four times, otherwise higher die first. */
export function diceFromRoll(firstDie: number, secondDie: number): number[] {
  if (firstDie === secondDie) return new Array<number>(DOUBLES_DICE_COUNT).fill(firstDie);

  return [Math.max(firstDie, secondDie), Math.min(firstDie, secondDie)];
}
