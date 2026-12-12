import { createGame } from "@/stores/game.store";
import { panelDice, panelView, samePanelDice, samePanelView } from "./panel-view.utils";

const base = createGame(["Ann", "Bo"], 1);

describe("panelView", () => {
  it("shows Roll for both players at the opening", () => {
    const view = panelView(base, 0, true);
    expect(view.message).toBe("Roll your die — highest starts");
    expect(view.buttons.map((button) => button.label)).toEqual(["Roll"]);
    expect(view.active).toBe(true);
  });

  it("lets a player who rolled wait for the other", () => {
    const game = { ...base, openDice: [4, 0] as [number, number] };
    const view = panelView(game, 0, true);
    expect(view.message).toBe("Rolled 4 — waiting");
    expect(view.buttons).toHaveLength(0);
    expect(view.active).toBe(false);
    expect(panelView(game, 1, true).buttons.map((button) => button.label)).toEqual(["Roll"]);
  });

  it("offers Roll to both after a tie", () => {
    const game = {
      ...base,
      openDice: [3, 3] as [number, number],
      notes: ["Tie — roll again", "Tie — roll again"] as [string, string],
    };
    for (const player of [0, 1] as const) {
      expect(panelView(game, player, true).message).toBe("Tie — roll again");
      expect(panelView(game, player, true).buttons.map((button) => button.label)).toEqual(["Roll"]);
    }
  });

  it("lets the starter roll without doubling and tells the other the result", () => {
    const game = {
      ...base,
      phase: "preroll" as const,
      turn: 1 as const,
      openDice: [2, 5] as [number, number],
      notes: ["Lost the start with 2 vs 5", "Bo starts with 5 vs 2"] as [string, string],
    };
    const view = panelView(game, 1, true);
    expect(view.message).toBe("Bo starts with 5 vs 2 · Round 1");
    expect(view.buttons.map((button) => button.label)).toEqual(["Roll"]);
    expect(view.active).toBe(true);
    expect(panelView(game, 0, true).message).toBe("Lost the start with 2 vs 5");
    expect(panelView(game, 0, true).active).toBe(false);
  });

  it("offers Roll and Double before the roll, hourglass for the other", () => {
    const game = { ...base, phase: "preroll" as const, turns: 2 };
    const view = panelView(game, 0, true);
    expect(view.message).toBe("Round 2");
    expect(view.buttons.map((button) => button.label)).toEqual(["Roll", "Double ×2"]);
    expect(panelView(game, 0, false).buttons).toHaveLength(1);
    expect(panelView(game, 1, true).message).toBeNull();
  });

  it("asks the opponent to take or drop", () => {
    const game = { ...base, phase: "offer" as const };
    const view = panelView(game, 1, true);
    expect(view.message).toBe("Ann doubles to 2");
    expect(view.buttons.map((button) => button.label)).toEqual(["Take", "Drop"]);
    expect(view.active).toBe(true);
    expect(panelView(game, 0, true).message).toBeNull();
  });

  it("guides the mover", () => {
    const game = { ...base, phase: "moving" as const, dice: [3, 1] };
    expect(panelView(game, 0, true).message).toBe("Tap a checker");
    const bar = { ...game, pos: { ...game.pos, bar: [1, 0] as [number, number] } };
    expect(panelView(bar, 0, true).message).toBe("Enter from the bar");
    expect(panelView({ ...game, notes: ["Ann starts", ""] }, 0, true).message).toBe("Ann starts");
  });

  it("shows the countdown and Hand over to the roller when no move is possible", () => {
    const game = { ...base, phase: "nomove" as const, turn: 1 as const, dice: [6, 5] };
    const view = panelView(game, 1, true, 2);
    expect(view.message).toBe("No move possible · 2");
    expect(view.buttons.map((button) => button.label)).toEqual(["Hand over"]);
    expect(view.active).toBe(true);
    expect(panelView(game, 0, true, 2)).toEqual({ active: false, message: null, buttons: [] });
    expect(panelDice(game, 1)).toEqual([
      { value: 6, used: false },
      { value: 5, used: false },
    ]);
  });

  it("shows winner and loser", () => {
    const game = {
      ...base,
      phase: "over" as const,
      winner: 1 as const,
      result: { level: 2 as const, how: "borne off" as const, points: 2 },
    };
    expect(panelView(game, 1, true).message).toBe("Winner — 2 pts");
    expect(panelView(game, 0, true).message).toBe("Lost");
    expect(panelView({ ...game, result: { ...game.result, points: 1 } }, 1, true).message).toBe(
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
    const game = {
      ...base,
      phase: "preroll" as const,
      turn: 1 as const,
      openDice: [2, 5] as [number, number],
    };
    expect(panelDice(game, 1)).toEqual([{ value: 5, used: false }]);
    expect(panelDice(game, 0)).toEqual([{ value: 2, used: true }]);
  });

  it("marks played dice as used", () => {
    const game = {
      ...base,
      phase: "moving" as const,
      dice: [2, 2, 2, 2],
      played: [
        { from: 13, to: 11, die: 2 },
        { from: 11, to: 9, die: 2 },
      ],
    };
    expect(panelDice(game, 0).map((die) => die.used)).toEqual([true, true, false, false]);
    expect(panelDice(game, 1)).toEqual([]);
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
    const die = [{ value: 3, used: false }];
    expect(samePanelDice(die, die)).toBe(true);
    expect(samePanelDice(die, [{ value: 3, used: false }])).toBe(true);
    expect(samePanelDice(die, [{ value: 3, used: true }])).toBe(false);
    expect(samePanelDice(die, [])).toBe(false);
  });
});
