import { makePosition } from "@/test/positions.utils";
import type { Move } from "./backgammon.types";
import type { TargetOption } from "./game.types";
import { allSequences } from "./moves.utils";
import { BLACK, newPosition, WHITE } from "./position.utils";
import {
  actor,
  canDouble,
  diceFromRoll,
  isComplete,
  isUntouched,
  matchingSequences,
  movableSources,
  rollText,
  routeGroups,
  scoreResult,
  targetsFor,
} from "./turn.utils";

describe("sources and targets", () => {
  const { sequences } = allSequences(newPosition(), WHITE, [6, 4]);

  it("lists the points that can move", () => {
    expect([...movableSources(sequences, [])].sort()).toEqual(["13", "24", "6", "8"]);
  });

  it("offers single steps and the combined stop", () => {
    const targets = targetsFor(sequences, [], 13);
    expect(Object.keys(targets).sort()).toEqual(["3", "7", "9"]);
    expect(targets["3"]?.[0]?.moves.map((matching) => matching.die).sort()).toEqual([4, 6]);
  });

  it("narrows sequences to those matching the moves played", () => {
    const played: Move[] = [{ from: 13, to: 7, die: 6 }];
    const matching = matchingSequences(sequences, played);
    expect(matching.length).toBeGreaterThan(0);
    expect(matching.every((sequence) => sequence[1]?.die === 4)).toBe(true);
    expect(movableSources(sequences, played).has("13")).toBe(true);
  });

  it("stops a combined path at bear-off", () => {
    const position = makePosition({ 2: 1, 1: 14, 20: -15 });
    const result = allSequences(position, WHITE, [1, 1, 1, 1]);
    const targets = targetsFor(result.sequences, [], 2);
    expect(Object.keys(targets).sort()).toEqual(["1", "off"]);
  });
});

describe("routeGroups", () => {
  it("separates routes by the points they hit", () => {
    const opts: TargetOption[] = [
      {
        signature: "a",
        moves: [
          { from: 13, to: 9, die: 4, hit: true },
          { from: 9, to: 3, die: 6, hit: false },
        ],
      },
      {
        signature: "b",
        moves: [
          { from: 13, to: 7, die: 6, hit: false },
          { from: 7, to: 3, die: 4, hit: false },
        ],
      },
    ];
    const groups = routeGroups(opts);
    expect(groups.map((group) => group.hits)).toEqual([[9], []]);
  });
});

describe("turn helpers", () => {
  it("knows when the turn is complete", () => {
    expect(isComplete({ phase: "moving", played: [] }, 0)).toBe(true);
    expect(isComplete({ phase: "moving", played: [] }, 2)).toBe(false);
    expect(isComplete({ phase: "preroll", played: [] }, 0)).toBe(false);
  });

  it("lets the opponent answer a double", () => {
    expect(actor({ phase: "offer", turn: WHITE })).toBe(BLACK);
    expect(actor({ phase: "moving", turn: WHITE })).toBe(WHITE);
  });

  it("allows doubling before the roll with a centred or own cube", () => {
    const game = {
      phase: "preroll" as const,
      turn: WHITE,
      turns: 1,
      cube: { value: 1, owner: -1 as const },
    };
    expect(canDouble(game, WHITE, true)).toBe(true);
    expect(canDouble(game, WHITE, false)).toBe(false);
    expect(canDouble(game, BLACK, true)).toBe(false);
    expect(canDouble({ ...game, cube: { value: 2, owner: BLACK } }, WHITE, true)).toBe(false);
    expect(canDouble({ ...game, cube: { value: 64, owner: WHITE } }, WHITE, true)).toBe(false);
    expect(canDouble({ ...game, turns: 0 }, WHITE, true)).toBe(false);
  });

  it("treats a game as untouched until the starter has rolled", () => {
    expect(isUntouched({ phase: "opening", turns: 0 })).toBe(true);
    expect(isUntouched({ phase: "preroll", turns: 0 })).toBe(true);
    expect(isUntouched({ phase: "moving", turns: 0 })).toBe(false);
    expect(isUntouched({ phase: "preroll", turns: 1 })).toBe(false);
  });

  it("scores results with cube and Jacoby", () => {
    const centred = { value: 1, owner: -1 as const };
    expect(scoreResult(0, { value: 4, owner: WHITE }, false)).toEqual({ level: 0, points: 4 });
    expect(scoreResult(2, centred, false)).toEqual({ level: 2, points: 2 });
    expect(scoreResult(3, centred, true)).toEqual({ level: 1, points: 1 });
    expect(scoreResult(2, { value: 2, owner: BLACK }, true)).toEqual({ level: 2, points: 4 });
  });

  it("formats rolls", () => {
    expect(diceFromRoll(2, 5)).toEqual([5, 2]);
    expect(diceFromRoll(3, 3)).toEqual([3, 3, 3, 3]);
    expect(rollText([5, 2])).toBe("5-2");
    expect(rollText([3, 3, 3, 3])).toBe("3-3");
  });
});
