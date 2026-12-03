import { createGame } from "@/stores/game.store";
import { panelDice, panelView, samePanelDice, samePanelView } from "./panel-view.utils";

const base = createGame(["Ann", "Bo"], 1);

describe("panelView", () => {
  it("shows Roll for both players at the opening", () => {
    const v = panelView(base, 0, true);
    expect(v.message).toBe("Roll your die — highest starts");
    expect(v.buttons.map((b) => b.label)).toEqual(["Roll"]);
    expect(v.active).toBe(true);
  });

  it("lets a player who rolled wait for the other", () => {
    const g = { ...base, openDice: [4, 0] as [number, number] };
    const v = panelView(g, 0, true);
    expect(v.message).toBe("Rolled 4 — waiting");
    expect(v.buttons).toHaveLength(0);
    expect(v.active).toBe(false);
    expect(panelView(g, 1, true).buttons.map((b) => b.label)).toEqual(["Roll"]);
  });

  it("offers Roll to both after a tie", () => {
    const g = {
      ...base,
      openDice: [3, 3] as [number, number],
      notes: ["Tie — roll again", "Tie — roll again"] as [string, string],
    };
    for (const p of [0, 1] as const) {
      expect(panelView(g, p, true).message).toBe("Tie — roll again");
      expect(panelView(g, p, true).buttons.map((b) => b.label)).toEqual(["Roll"]);
    }
  });

  it("lets the starter roll without doubling and tells the other the result", () => {
    const g = {
      ...base,
      phase: "preroll" as const,
      turn: 1 as const,
      openDice: [2, 5] as [number, number],
      notes: ["Lost the start with 2 vs 5", "Bo starts with 5 vs 2"] as [string, string],
    };
    const v = panelView(g, 1, true);
    expect(v.message).toBe("Bo starts with 5 vs 2 · Round 1");
    expect(v.buttons.map((b) => b.label)).toEqual(["Roll"]);
    expect(v.active).toBe(true);
    expect(panelView(g, 0, true).message).toBe("Lost the start with 2 vs 5");
    expect(panelView(g, 0, true).active).toBe(false);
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

  it("keeps both opening dice until the starter rolls, the loser's marked used", () => {
    const g = {
      ...base,
      phase: "preroll" as const,
      turn: 1 as const,
      openDice: [2, 5] as [number, number],
    };
    expect(panelDice(g, 1)).toEqual([{ value: 5, used: false }]);
    expect(panelDice(g, 0)).toEqual([{ value: 2, used: true }]);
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

describe("panel equality", () => {
  const view = {
    active: true,
    message: "Round 2",
    buttons: [{ action: "roll" as const, label: "Roll", primary: true }],
  };

  it("compares views by content", () => {
    expect(samePanelView(view, view)).toBe(true);
    expect(samePanelView(view, structuredClone(view))).toBe(true);
    expect(samePanelView(view, { ...view, active: false })).toBe(false);
    expect(samePanelView(view, { ...view, message: null })).toBe(false);
    expect(samePanelView(view, { ...view, buttons: [] })).toBe(false);
    expect(
      samePanelView(view, {
        ...view,
        buttons: [{ action: "roll", label: "Roll", primary: false }],
      }),
    ).toBe(false);
  });

  it("compares dice by content", () => {
    const d = [{ value: 3, used: false }];
    expect(samePanelDice(d, d)).toBe(true);
    expect(samePanelDice(d, [{ value: 3, used: false }])).toBe(true);
    expect(samePanelDice(d, [{ value: 3, used: true }])).toBe(false);
    expect(samePanelDice(d, [])).toBe(false);
  });
});
