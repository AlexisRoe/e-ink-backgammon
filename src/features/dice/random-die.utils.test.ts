import { afterEach, describe, expect, it, vi } from "vitest";
import { rollDie } from "./random-die.utils";

/** Makes `getRandomValues` return the given bytes, one per call. */
function mockBytes(...bytes: number[]) {
  const spy = vi.spyOn(crypto, "getRandomValues");
  for (const b of bytes) {
    spy.mockImplementationOnce(<T extends ArrayBufferView | null>(arr: T): T => {
      if (arr instanceof Uint8Array) arr[0] = b;
      return arr;
    });
  }
}

describe("rollDie", () => {
  afterEach(() => vi.restoreAllMocks());

  it("maps bytes to faces 1–6", () => {
    mockBytes(0, 5, 6, 251);
    expect([rollDie(), rollDie(), rollDie(), rollDie()]).toEqual([1, 6, 1, 6]);
  });

  it("rejects bytes that would bias the result", () => {
    mockBytes(252, 255, 3);
    expect(rollDie()).toBe(4);
  });

  it("produces every face about equally often", () => {
    const n = 60000;
    const counts = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < n; i++) {
      const v = rollDie();
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(6);
      counts[v - 1] = (counts[v - 1] ?? 0) + 1;
    }
    for (const c of counts) expect(Math.abs(c - n / 6)).toBeLessThan(600);
  });
});
