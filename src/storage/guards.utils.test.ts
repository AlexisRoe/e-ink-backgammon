import { newPosition } from "@/engine/position.utils";
import { createGame } from "@/stores/game.store";
import { isGame, isMove, isPosition } from "./guards.utils";
import { readJson, writeJson } from "./local-storage.utils";

describe("guards", () => {
  it("accepts a fresh game and rejects broken ones", () => {
    const game = createGame(["A", "B"], 1);
    expect(isGame(game)).toBe(true);
    expect(isGame({ ...game, phase: "dancing" })).toBe(false);
    expect(isGame({ ...game, dice: [7] })).toBe(false);
    expect(isGame({ ...game, phase: "moving" })).toBe(false);
    expect(isGame({ ...game, phase: "over" })).toBe(false);
    expect(isGame({ ...game, phase: "nomove" })).toBe(false);
    expect(isGame({ ...game, phase: "nomove", dice: [6, 5] })).toBe(true);
    expect(isGame(null)).toBe(false);
  });

  it("accepts games with or without the exact bear-off flag", () => {
    const { exactBearOff: _, ...old } = createGame(["A", "B"], 1);
    expect(isGame(old)).toBe(true);
    expect(isGame({ ...old, exactBearOff: true })).toBe(true);
    expect(isGame({ ...old, exactBearOff: "yes" })).toBe(false);
  });

  it("requires 15 checkers per side", () => {
    const position = newPosition();
    expect(isPosition(position)).toBe(true);
    expect(
      isPosition({ ...position, pts: position.pts.map((value, i) => (i === 6 ? 4 : value)) }),
    ).toBe(false);
    expect(isPosition({ ...position, bar: [0] })).toBe(false);
  });

  it("validates moves", () => {
    expect(isMove({ from: "bar", to: 20, die: 5 })).toBe(true);
    expect(isMove({ from: 0, to: 20, die: 5 })).toBe(false);
    expect(isMove({ from: 3, to: "off", die: 3, hit: "x" })).toBe(false);
  });
});

describe("local storage", () => {
  const isNumber = (value: unknown): value is number => typeof value === "number";

  it("round-trips valid values and falls back otherwise", () => {
    writeJson("k", 5);
    expect(readJson("k", isNumber, 0)).toBe(5);
    writeJson("k", "str");
    expect(readJson("k", isNumber, 0)).toBe(0);
    expect(readJson("missing", isNumber, 1)).toBe(1);
  });

  it("survives storage errors", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(() => writeJson("k", 1)).not.toThrow();
    spy.mockRestore();
  });
});
