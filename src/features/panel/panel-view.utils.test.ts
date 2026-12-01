import { createGame } from "@/stores/game.store";
import { panelDice, panelView } from "./panel-view.utils";

const base = createGame(["Ann", "Bo"], 1);

describe("panelView", () => {
  it("shows Roll for both players at the opening", () => {
    const v = panelView(base, 0, true);
    expect(v.message).toBe("Highest die starts");
    expect(v.buttons.map((b) => b.label)).toEqual(["Roll"]);
    expect(v.active).toBe(false);
  });

  it("offers Roll and Double before the roll, hourglass for the other", () => {
    const g = { ...base, phase: "preroll" as const, turns: 2 };
    const v = panelView(g, 0, true);
    expect(v.message).toBe("Round 2");
    expect(v.buttons.map((b) => b.label)).toEqual(["Roll", "Double ×2"]);
    expect(panelView(g, 0, false).buttons).toHaveLength(1);
    expect(panelView(g, 1, true).message).toBeNull();
  });

  it("asks the opponent to take or drop", () => {
    const g = { ...base, phase: "offer" as const };
    const v = panelView(g, 1, true);
    expect(v.message).toBe("Ann doubles to 2");
    expect(v.buttons.map((b) => b.label)).toEqual(["Take", "Drop"]);
    expect(v.active).toBe(true);
    expect(panelView(g, 0, true).message).toBeNull();
  });

  it("guides the mover", () => {
    const g = { ...base, phase: "moving" as const, dice: [3, 1] };
    expect(panelView(g, 0, true).message).toBe("Tap a checker");
    const bar = { ...g, pos: { ...g.pos, bar: [1, 0] as [number, number] } };
    expect(panelView(bar, 0, true).message).toBe("Enter from the bar");
    expect(panelView({ ...g, notes: ["Ann starts", ""] }, 0, true).message).toBe("Ann starts");
  });

  it("shows winner and loser", () => {
    const g = {
      ...base,
      phase: "over" as const,
      winner: 1 as const,
      result: { level: 2 as const, how: "borne off" as const, points: 2 },
    };
    expect(panelView(g, 1, true).message).toBe("Winner — 2 pts");
    expect(panelView(g, 0, true).message).toBe("Lost");
    expect(panelView({ ...g, result: { ...g.result, points: 1 } }, 1, true).message).toBe(
      "Winner — 1 pt",
    );
  });
});

describe("panelDice", () => {
  it("shows the opening die per player", () => {
    expect(panelDice({ ...base, openDice: [5, 0] }, 0)).toEqual([{ value: 5, used: false }]);
    expect(panelDice({ ...base, openDice: [5, 0] }, 1)).toEqual([]);
  });

  it("marks played dice as used", () => {
    const g = {
      ...base,
      phase: "moving" as const,
      dice: [2, 2, 2, 2],
      played: [
        { from: 13, to: 11, die: 2 },
        { from: 11, to: 9, die: 2 },
      ],
    };
    expect(panelDice(g, 0).map((d) => d.used)).toEqual([true, true, false, false]);
    expect(panelDice(g, 1)).toEqual([]);
  });
});
