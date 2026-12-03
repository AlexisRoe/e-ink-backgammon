import type { Move, Player, ResultLevel } from "./backgammon.types";
import type { Cube, Game, TargetOption, Targets } from "./game.types";
import { sameMove } from "./moves.utils";
import { opponent } from "./position.utils";

/** Highest value the doubling cube can reach. */
export const MAX_CUBE = 64;

/** Sequences that start with the moves already played this turn. */
export function matching(seqs: readonly Move[][], played: readonly Move[]): Move[][] {
  return seqs.filter((q) => {
    for (let j = 0; j < played.length; j++) {
      const a = q[j];
      const b = played[j] as Move;
      if (!a || !sameMove(a, b)) return false;
    }
    return true;
  });
}

/** Locations the next checker can be moved from. */
export function sources(seqs: readonly Move[][], played: readonly Move[]): Set<string> {
  const k = played.length;
  const set = new Set<string>();
  for (const q of matching(seqs, played)) {
    const m = q[k];
    if (m) set.add(String(m.from));
  }
  return set;
}

/**
 * Every location the checker on `src` can reach this turn: single steps and
 * every combined stop when the same checker keeps moving.
 */
export function targetsFor(
  seqs: readonly Move[][],
  played: readonly Move[],
  src: number | "bar",
): Targets {
  const k0 = played.length;
  const map: Targets = {};
  for (const q of matching(seqs, played)) {
    if (q.length <= k0 || q[k0]?.from !== src) continue;
    let pos: number | "bar" | "off" = src;
    const path: Move[] = [];
    for (let j = k0; j < q.length; j++) {
      const m = q[j] as Move;
      if (m.from !== pos) break;
      path.push(m);
      pos = m.to;
      const key = String(pos);
      const sig = path.map((x) => `${x.to}:${x.die}`).join("|");
      const list = map[key] ?? [];
      map[key] = list;
      if (!list.some((e) => e.sig === sig)) list.push({ sig, moves: path.slice() });
      if (pos === "off") break;
    }
  }
  return map;
}

/**
 * Groups the ways to reach one target by the points where they hit. Returns
 * one representative route per distinct set of hits.
 */
export function routeGroups(opts: readonly TargetOption[]): { hits: number[]; moves: Move[] }[] {
  const groups = new Map<string, { hits: number[]; moves: Move[] }>();
  for (const o of opts) {
    const hits = o.moves.filter((m) => m.hit).map((m) => m.to as number);
    const k = hits.join(",");
    if (!groups.has(k)) groups.set(k, { hits, moves: o.moves });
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

/** True when player `p` may offer a double now (never before the first turn is played). */
export function canDouble(
  game: Pick<Game, "phase" | "turn" | "cube" | "turns">,
  p: Player,
  cubeEnabled: boolean,
): boolean {
  return (
    cubeEnabled &&
    game.turns > 0 &&
    game.phase === "preroll" &&
    game.turn === p &&
    game.cube.value < MAX_CUBE &&
    (game.cube.owner === -1 || game.cube.owner === p)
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
  if (level === 0) return { level, points: cube.value };
  if (level > 1 && jacoby && cube.owner === -1 && cube.value === 1) return { level: 1, points: 1 };
  return { level, points: level * cube.value };
}

/** Text of the current roll, e.g. "6-4" or "3-3". */
export function rollText(dice: readonly number[]): string {
  return dice.length === 4 ? `${dice[0]}-${dice[0]}` : dice.join("-");
}

/** Dice of a regular roll: doubles count four times, otherwise higher die first. */
export function diceFromRoll(a: number, b: number): number[] {
  return a === b ? [a, a, a, a] : [Math.max(a, b), Math.min(a, b)];
}
