import { afterEach, describe, expect, it, vi } from "vitest";
import { rollDie } from "./random-die.utils";

/** Makes `getRandomValues` return the given bytes, one per call. */
function mockBytes(...bytes: number[]) {
  const spy = vi.spyOn(crypto, "getRandomValues");
  for (const byte of bytes) {
    spy.mockImplementationOnce(<T extends ArrayBufferView | null>(arr: T): T => {
      if (arr instanceof Uint8Array) arr[0] = byte;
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
    const rolls = 60000;
    const counts = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < rolls; i++) {
      const face = rollDie();
      expect(face).toBeGreaterThanOrEqual(1);
      expect(face).toBeLessThanOrEqual(6);
      counts[face - 1] = (counts[face - 1] ?? 0) + 1;
    }
    for (const count of counts) expect(Math.abs(count - rolls / 6)).toBeLessThan(600);
  });
});
