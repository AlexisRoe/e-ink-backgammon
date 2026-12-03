import { makePosition } from "@/test/positions.utils";
import type { Move } from "./backgammon.types";
import { allSequences, applyMove, resultLevel, sameMove, singleMoves } from "./moves.utils";
import { BLACK, newPosition, WHITE } from "./position.utils";

const key = (m: Move) => `${m.from}>${m.to}`;

describe("singleMoves", () => {
  it("lists all opening moves for a 6 without blocked points", () => {
    const ms = singleMoves(newPosition(), WHITE, 6).map(key);
    // 24→18, 13→7, 8→2; 6→off is impossible (not all home)
    expect(ms).toEqual(["8>2", "13>7", "24>18"]);
  });

  it("does not land on points held by two or more opponents", () => {
    const ms = singleMoves(newPosition(), WHITE, 5).map(key);
    expect(ms).not.toContain("6>1"); // Black holds point 1 with two checkers
    expect(ms).toContain("13>8");
  });

  it("forces bar entry first and blocks closed points", () => {
    const s = makePosition({ 13: 14, 20: -2, 24: -13 }, [1, 0]);
    expect(singleMoves(s, WHITE, 5)).toEqual([]);
    expect(singleMoves(s, WHITE, 3).map(key)).toEqual(["bar>22"]);
  });

  it("enters Black from the bar onto low points", () => {
    const s = makePosition({ 19: -14, 6: 15 }, [0, 1]);
    expect(singleMoves(s, BLACK, 4).map(key)).toEqual(["bar>4"]);
  });

  it("bears off with the exact number", () => {
    const s = makePosition({ 3: 1, 5: 1 });
    expect(singleMoves(s, WHITE, 3).map(key)).toContain("3>off");
  });

  it("bears off with a higher number only from the highest point", () => {
    const s = makePosition({ 3: 1, 5: 1 });
    const ms = singleMoves(s, WHITE, 6).map(key);
    expect(ms).toEqual(["5>off"]);
  });

  it("does not bear off while a checker is outside the home board", () => {
    const s = makePosition({ 3: 1, 8: 1 });
    expect(singleMoves(s, WHITE, 3).map(key)).not.toContain("3>off");
  });

  it("bears off only with the exact number in exact mode", () => {
    const s = makePosition({ 2: 1, 5: 1 });
    expect(singleMoves(s, WHITE, 6, true)).toEqual([]);
    expect(singleMoves(s, WHITE, 5, true).map(key)).toContain("5>off");
    expect(singleMoves(s, WHITE, 4, true).map(key)).toEqual(["5>1"]);
    expect(singleMoves(makePosition({ 3: 1 }), WHITE, 6, true)).toEqual([]);
  });

  it("bears off Black from the mirrored home board", () => {
    const s = makePosition({ 22: -1, 20: -1 });
    expect(singleMoves(s, BLACK, 6).map(key)).toEqual(["20>off"]);
  });
});

describe("allSequences with exact bear-off", () => {
  it("finds no move when only a higher die could bear off", () => {
    const s = makePosition({ 3: 1 });
    expect(allSequences(s, WHITE, [6, 5]).maxLen).toBe(1);
    expect(allSequences(s, WHITE, [6, 5], true).maxLen).toBe(0);
  });

  it("still combines a move and an exact bear-off", () => {
    const r = allSequences(makePosition({ 6: 1 }), WHITE, [6, 5], true);
    expect(r.maxLen).toBe(1);
    expect(r.sequences.map((q) => q.map(key).join(","))).toEqual(["6>off"]);
  });
});

describe("applyMove", () => {
  it("hits a blot and sends it to the bar", () => {
    const s = makePosition({ 10: 1, 7: -1, 24: -14 });
    const r = applyMove(s, WHITE, { from: 10, to: 7, die: 3 });
    expect(r.hit).toBe(true);
    expect(r.position.pts[7]).toBe(1);
    expect(r.position.bar[BLACK]).toBe(1);
    expect(s.pts[7]).toBe(-1);
  });

  it("enters from the bar and bears off", () => {
    const s = makePosition({ 1: 1 }, [1, 0]);
    const a = applyMove(s, WHITE, { from: "bar", to: 22, die: 3 }).position;
    expect(a.bar[WHITE]).toBe(0);
    expect(a.pts[22]).toBe(1);
    const b = applyMove(a, WHITE, { from: 1, to: "off", die: 1 }).position;
    expect(b.off[WHITE]).toBe(14);
  });
});

describe("allSequences", () => {
  it("plays both dice when possible", () => {
    const r = allSequences(newPosition(), WHITE, [6, 1]);
    expect(r.maxLen).toBe(2);
    expect(r.sequences.length).toBeGreaterThan(5);
  });

  it("plays doubles four times", () => {
    expect(allSequences(newPosition(), WHITE, [3, 3, 3, 3]).maxLen).toBe(4);
  });

  it("returns no sequence when no die can be played", () => {
    // 8→2 (6) and 8→4 (4) are both blocked.
    const s = makePosition({ 8: 1, 1: 14, 4: -2, 2: -2, 24: -11 });
    expect(allSequences(s, WHITE, [6, 4])).toEqual({ sequences: [[]], maxLen: 0 });
  });

  it("plays the only playable die", () => {
    // 12→6 (6) blocked, 12→8 (4) open, then 8→2 (6) blocked: only the 4 can be played.
    const s = makePosition({ 12: 1, 1: 14, 2: -2, 6: -2, 24: -11 });
    const r = allSequences(s, WHITE, [6, 4]);
    expect(r.maxLen).toBe(1);
    expect(r.sequences.every((q) => q[0]?.die === 4)).toBe(true);
  });

  it("keeps the higher die when both singles are possible but not together", () => {
    // 10: dice 5 and 3: 10→5 open, 10→7 open; afterwards 5→2 blocked (3), 7→2 blocked (5).
    const s = makePosition({ 10: 1, 1: 14, 2: -2, 18: -13 });
    const r = allSequences(s, WHITE, [5, 3]);
    expect(r.maxLen).toBe(1);
    expect(r.sequences.every((q) => q[0]?.die === 5)).toBe(true);
  });

  it("marks hits on the moves of a sequence", () => {
    const s = makePosition({ 10: 1, 1: 14, 7: -1, 24: -14 });
    const r = allSequences(s, WHITE, [3, 3, 3, 3]);
    expect(r.sequences.some((q) => q[0]?.hit === true)).toBe(true);
  });

  it("returns no moves when everything is blocked", () => {
    const s = makePosition({ 13: 15, 19: -2, 20: -2, 21: -2, 22: -2, 23: -2, 24: -5 }, [0, 0]);
    const t = { ...s, pts: s.pts.slice(), bar: [1, 0] as [number, number] };
    t.pts[13] = 14;
    expect(allSequences(t, WHITE, [6, 5]).maxLen).toBe(0);
  });
});

describe("sameMove and resultLevel", () => {
  it("compares moves without the hit flag", () => {
    expect(sameMove({ from: 1, to: 2, die: 1 }, { from: 1, to: 2, die: 1, hit: true })).toBe(true);
    expect(sameMove({ from: 1, to: 2, die: 1 }, { from: 1, to: 3, die: 2 })).toBe(false);
  });

  it("scores single, gammon and backgammon", () => {
    expect(resultLevel(makePosition({ 20: -3 }), WHITE)).toBe(1);
    expect(resultLevel(makePosition({ 20: -15 }), WHITE)).toBe(2);
    expect(resultLevel(makePosition({ 20: -14 }, [0, 1]), WHITE)).toBe(3);
    expect(resultLevel(makePosition({ 20: -14, 5: -1 }), WHITE)).toBe(3);
    expect(resultLevel(makePosition({ 5: 15 }), BLACK)).toBe(2);
  });
});
