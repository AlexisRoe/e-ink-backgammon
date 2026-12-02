import type { Move, Player, Position, ResultLevel } from "./backgammon.types";
import { allHome, clonePos, opponent, own, pipOf, ptFromPip, SIGN } from "./position.utils";

/**
 * All single moves player `p` can make with die `d`. Checkers on the bar must
 * enter first. With `exactBearOff` a checker bears off only with the exact number.
 */
export function singleMoves(s: Position, p: Player, d: number, exactBearOff = false): Move[] {
  const res: Move[] = [];
  const o = opponent(p);
  if (s.bar[p] > 0) {
    const t = ptFromPip(p, 25 - d);
    if (own(s, o, t) <= 1) res.push({ from: "bar", to: t, die: d });
    return res;
  }
  const home = allHome(s, p);
  for (let i = 1; i <= 24; i++) {
    if (!own(s, p, i)) continue;
    const pp = pipOf(p, i);
    const tp = pp - d;
    if (tp >= 1) {
      const t = ptFromPip(p, tp);
      if (own(s, o, t) <= 1) res.push({ from: i, to: t, die: d });
    } else if (home) {
      if (tp === 0) res.push({ from: i, to: "off", die: d });
      else if (!exactBearOff) {
        // A higher die bears off only from the highest occupied point.
        let higher = false;
        for (let q = pp + 1; q <= 6; q++) {
          if (own(s, p, ptFromPip(p, q))) {
            higher = true;
            break;
          }
        }
        if (!higher) res.push({ from: i, to: "off", die: d });
      }
    }
  }
  return res;
}

/** Applies a move for player `p`; returns the new position and whether a blot was hit. */
export function applyMove(s: Position, p: Player, m: Move): { s: Position; hit: boolean } {
  const n = clonePos(s);
  const sg = SIGN[p];
  const o = opponent(p);
  let hit = false;
  if (m.from === "bar") n.bar[p]--;
  else n.pts[m.from] = (n.pts[m.from] ?? 0) - sg;
  if (m.to === "off") n.off[p]++;
  else {
    if (own(n, o, m.to) === 1) {
      n.pts[m.to] = 0;
      n.bar[o]++;
      hit = true;
    }
    n.pts[m.to] = (n.pts[m.to] ?? 0) + sg;
  }
  return { s: n, hit };
}

/** All maximal legal move sequences for a roll and their length. */
export interface SequenceSet {
  seqs: Move[][];
  maxLen: number;
}

/**
 * Every maximal legal sequence for this roll. Enforces "use as many dice as
 * possible" and "if only one die can be used, use the higher one".
 * `exactBearOff` restricts bearing off to the exact number.
 */
export function allSequences(
  s: Position,
  p: Player,
  dice: readonly number[],
  exactBearOff = false,
): SequenceSet {
  let out: Move[][] = [];
  let maxLen = 0;
  function rec(st: Position, rem: readonly number[], seq: Move[]): void {
    let any = false;
    const tried = new Set<number>();
    for (let k = 0; k < rem.length; k++) {
      const d = rem[k] as number;
      if (tried.has(d)) continue;
      tried.add(d);
      const ms = singleMoves(st, p, d, exactBearOff);
      if (!ms.length) continue;
      const r2 = rem.slice();
      r2.splice(k, 1);
      for (const m of ms) {
        any = true;
        const a = applyMove(st, p, m);
        rec(a.s, r2, seq.concat([{ ...m, hit: a.hit }]));
      }
    }
    if (!any && seq.length >= maxLen) {
      if (seq.length > maxLen) {
        maxLen = seq.length;
        out = [];
      }
      out.push(seq);
    }
  }
  rec(s, dice, []);
  const [d0, d1] = dice;
  if (maxLen === 1 && dice.length === 2 && d0 !== d1) {
    const hi = Math.max(d0 as number, d1 as number);
    if (out.some((q) => q[0]?.die === hi)) out = out.filter((q) => q[0]?.die === hi);
  }
  return { seqs: out, maxLen };
}

/** True when both moves have the same origin, destination and die. */
export function sameMove(a: Move, b: Move): boolean {
  return a.from === b.from && a.to === b.to && a.die === b.die;
}

/** Result level when `winner` has won in position `s`: 1 single, 2 gammon, 3 backgammon. */
export function resultLevel(s: Position, winner: Player): Exclude<ResultLevel, 0> {
  const l = opponent(winner);
  if (s.off[l] > 0) return 1;
  if (s.bar[l] > 0) return 3;
  for (let i = 1; i <= 24; i++) if (own(s, l, i) && pipOf(winner, i) <= 6) return 3;
  return 2;
}
