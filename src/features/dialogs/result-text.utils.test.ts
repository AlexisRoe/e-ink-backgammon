import { createGame } from "@/stores/game.store";
import type { HistoryEntry } from "@/stores/history.store";
import { gameEndText, historyResultText } from "./result-text.utils";

describe("result texts", () => {
  const finished = { ...createGame(["Ann", "Bob"], 1), phase: "over" as const, winner: 0 as const };

  it("describes how a game ended", () => {
    const result = { level: 2 as const, points: 2 };
    expect(gameEndText({ ...finished, result: { ...result, how: "borne off" } })).toBe("gammon");
    expect(gameEndText({ ...finished, result: { ...result, how: "resigned" } })).toBe(
      "Bob resigned (gammon)",
    );
    expect(
      gameEndText({ ...finished, result: { level: 0, points: 1, how: "double declined" } }),
    ).toBe("the double was declined");
    expect(gameEndText(createGame(["Ann", "Bob"], 1))).toBe("");
  });

  it("describes a history row", () => {
    const entry: HistoryEntry = {
      n: 1,
      start: 0,
      end: 1,
      names: ["Ann", "Bob"],
      finished: true,
      winner: 0,
      winnerName: "Ann",
      level: 1,
      how: "borne off",
      points: 1,
      cube: 1,
      turns: 10,
      rounds: 5,
    };
    expect(historyResultText(entry)).toBe("Ann won — Single game");
    expect(historyResultText({ ...entry, how: "double declined", level: 0 })).toBe(
      "Ann won — double declined",
    );
    expect(historyResultText({ ...entry, finished: false })).toBe("Not finished");
  });
});
