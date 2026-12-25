import { describe, expect, it } from "vitest";
import { tabIndexForKey } from "./tabs.utils";

describe("tabIndexForKey", () => {
  it.each([
    ["ArrowRight", 1, 2],
    ["ArrowRight", 4, 0],
    ["ArrowLeft", 1, 0],
    ["ArrowLeft", 0, 4],
    ["Home", 3, 0],
    ["End", 1, 4],
  ])("moves with %s from %i to %i", (key, current, next) => {
    expect(tabIndexForKey(key, current, 5)).toBe(next);
  });

  it("ignores other keys", () => {
    expect(tabIndexForKey("a", 1, 5)).toBeNull();
    expect(tabIndexForKey("Tab", 1, 5)).toBeNull();
  });
});
