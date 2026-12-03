import { makePosition } from "@/test/positions.utils";
import { sameKeys, sameMoves, samePosition } from "./board-memo.utils";

describe("board memo utils", () => {
  it("compares positions by content", () => {
    const sample = makePosition({ 6: 5, 19: -5 });
    expect(samePosition(sample, sample)).toBe(true);
    expect(samePosition(sample, structuredClone(sample))).toBe(true);
    expect(samePosition(sample, makePosition({ 6: 4, 19: -5 }))).toBe(false);
    expect(samePosition(sample, { ...sample, bar: [1, 0] })).toBe(false);
    expect(samePosition(sample, { ...sample, off: [0, 10] })).toBe(false);
    expect(samePosition(sample, { ...sample, pts: sample.pts.slice(0, 10) })).toBe(false);
  });

  it("compares key sets", () => {
    const sample = new Set(["1", "bar"]);
    expect(sameKeys(sample, sample)).toBe(true);
    expect(sameKeys(sample, new Set(["bar", "1"]))).toBe(true);
    expect(sameKeys(sample, new Set(["1"]))).toBe(false);
    expect(sameKeys(sample, new Set(["1", "2"]))).toBe(false);
  });

  it("compares move lists", () => {
    const sample = [{ from: 13, to: 7, die: 6 }];
    expect(sameMoves(sample, sample)).toBe(true);
    expect(sameMoves(sample, [{ from: 13, to: 7, die: 6 }])).toBe(true);
    expect(sameMoves(sample, [{ from: 13, to: 8, die: 5 }])).toBe(false);
    expect(sameMoves(sample, [])).toBe(false);
  });
});
