import { makePosition } from "@/test/positions.utils";
import { sameKeys, sameMoves, samePosition } from "./board-memo.utils";

describe("board memo utils", () => {
  it("compares positions by content", () => {
    const a = makePosition({ 6: 5, 19: -5 });
    expect(samePosition(a, a)).toBe(true);
    expect(samePosition(a, structuredClone(a))).toBe(true);
    expect(samePosition(a, makePosition({ 6: 4, 19: -5 }))).toBe(false);
    expect(samePosition(a, { ...a, bar: [1, 0] })).toBe(false);
    expect(samePosition(a, { ...a, off: [0, 10] })).toBe(false);
    expect(samePosition(a, { ...a, pts: a.pts.slice(0, 10) })).toBe(false);
  });

  it("compares key sets", () => {
    const a = new Set(["1", "bar"]);
    expect(sameKeys(a, a)).toBe(true);
    expect(sameKeys(a, new Set(["bar", "1"]))).toBe(true);
    expect(sameKeys(a, new Set(["1"]))).toBe(false);
    expect(sameKeys(a, new Set(["1", "2"]))).toBe(false);
  });

  it("compares move lists", () => {
    const a = [{ from: 13, to: 7, die: 6 }];
    expect(sameMoves(a, a)).toBe(true);
    expect(sameMoves(a, [{ from: 13, to: 7, die: 6 }])).toBe(true);
    expect(sameMoves(a, [{ from: 13, to: 8, die: 5 }])).toBe(false);
    expect(sameMoves(a, [])).toBe(false);
  });
});
