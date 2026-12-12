import { newPosition } from "@/engine/position.utils";
import { GAME_STORAGE_KEY } from "@/storage/storage.constants";
import { game, loadGame } from "@/test/game.utils";
import { makePosition } from "@/test/positions.utils";
import { useGameStore } from "./game.store";
import { useHistoryStore } from "./history.store";
import { useSettingsStore } from "./settings.store";

const store = () => useGameStore.getState();

/** Both opening dice, then the starter's first roll. */
function start(white: number, black: number, a = white, b = black) {
  store().applyOpeningDie(0, white);
  store().applyOpeningDie(1, black);
  store().applyRoll(a, b);
}

describe("game store", () => {
  it("starts with a fresh opening and persists it", () => {
    expect(game().phase).toBe("opening");
    expect(localStorage.getItem(GAME_STORAGE_KEY)).not.toBeNull();
  });

  it("takes one opening die per player and ignores a second roll", () => {
    store().applyOpeningDie(1, 4);
    expect(game().openDice).toEqual([0, 4]);
    store().applyOpeningDie(1, 6);
    expect(game().openDice).toEqual([0, 4]);
    expect(game().phase).toBe("opening");
  });

  it("asks for a re-roll on an opening tie and clears both dice on the next roll", () => {
    store().applyOpeningDie(0, 4);
    store().applyOpeningDie(1, 4);
    expect(game().phase).toBe("opening");
    expect(game().openDice).toEqual([4, 4]);
    expect(game().notes).toEqual(["Tie — roll again", "Tie — roll again"]);
    store().applyOpeningDie(1, 2);
    expect(game().openDice).toEqual([0, 2]);
    expect(game().notes).toEqual(["", ""]);
  });

  it("lets the higher opening die start and roll again", () => {
    store().applyOpeningDie(0, 3);
    store().applyOpeningDie(1, 5);
    const current = game();
    expect(current.phase).toBe("preroll");
    expect(current.turn).toBe(1);
    expect(current.dice).toEqual([]);
    expect(current.openDice).toEqual([3, 5]);
    expect(current.notes).toEqual(["Lost the start with 3 vs 5", "Black starts with 5 vs 3"]);
    store().applyRoll(2, 1);
    expect(game().phase).toBe("moving");
    expect(game().dice).toEqual([2, 1]);
    expect(game().openDice).toEqual([0, 0]);
  });

  it("ignores opening dice after the opening", () => {
    store().applyOpeningDie(0, 6);
    store().applyOpeningDie(1, 1);
    store().applyOpeningDie(1, 6);
    expect(game().openDice).toEqual([6, 1]);
    expect(game().turn).toBe(0);
  });

  it("passes the turn automatically once all dice are used", () => {
    start(6, 1);
    store().doMoves([{ from: 13, to: 7, die: 6 }]);
    expect(game().played).toHaveLength(1);
    store().doMoves([{ from: 8, to: 7, die: 1 }]);
    const current = game();
    expect(current.phase).toBe("preroll");
    expect(current.turn).toBe(1);
    expect(current.turns).toBe(1);
    expect(current.notes[1]).toBe("White played 6-1");
    expect(current.last).toHaveLength(2);
  });

  it("keeps a roll without legal moves on screen until the roller hands over", () => {
    // White on the bar, Black's home board closed.
    const pos = makePosition({ 1: 14, 19: -2, 20: -2, 21: -2, 22: -2, 23: -2, 24: -2 }, [1, 0]);
    loadGame({ phase: "preroll", turn: 0, pos });
    store().applyRoll(6, 5);
    expect(game().phase).toBe("nomove");
    expect(game().turn).toBe(0);
    expect(game().dice).toEqual([6, 5]);
    store().doMoves([{ from: "bar", to: 19, die: 6 }]);
    expect(game().phase).toBe("nomove");
    store().load();
    expect(game().phase).toBe("nomove");
    expect(game().dice).toEqual([6, 5]);
    store().handOver();
    const current = game();
    expect(current.phase).toBe("preroll");
    expect(current.turn).toBe(1);
    expect(current.turns).toBe(1);
    expect(current.dice).toEqual([]);
    expect(current.notes[1]).toBe("White rolled 6-5: no move");
    store().handOver();
    expect(game().turn).toBe(1);
  });

  it("fixes the exact bear-off rule when a game starts", () => {
    useSettingsStore.setState({ exactBearOff: true });
    store().startNew();
    expect(game().exactBearOff).toBe(true);
    useSettingsStore.setState({ exactBearOff: false });
    loadGame({
      phase: "preroll",
      turn: 0,
      pos: makePosition({ 3: 1, 22: -15 }),
      exactBearOff: true,
    });
    store().applyRoll(6, 5);
    expect(game().phase).toBe("nomove");
    store().handOver();
    expect(game().notes[1]).toBe("White rolled 6-5: no move");
  });

  it("loads a stored game without the bear-off rule as standard", () => {
    loadGame({ phase: "preroll", turn: 0, pos: makePosition({ 3: 1, 22: -15 }) });
    const { exactBearOff: _, ...old } = game();
    localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(old));
    store().load();
    store().applyRoll(6, 5);
    expect(game().phase).toBe("moving");
    expect(store().sequences).toEqual([[{ from: 3, to: "off", die: 6, hit: false }]]);
  });

  it("selects the bar automatically when a checker must enter", () => {
    loadGame({ phase: "preroll", turn: 0, pos: makePosition({ 6: 14, 19: -15 }, [1, 0]) });
    store().applyRoll(3, 1);
    expect(store().selected).toBe("bar");
  });

  it("handles double, take and drop", () => {
    loadGame({ phase: "preroll", turn: 0, pos: newPosition() });
    store().offerDouble();
    expect(game().phase).toBe("offer");
    store().take();
    expect(game().cube).toEqual({ value: 2, owner: 1 });
    expect(game().notes[0]).toBe("Double taken — roll");
    store().offerDouble();
    store().drop();
    const current = game();
    expect(current.phase).toBe("over");
    expect(current.winner).toBe(0);
    expect(current.result).toEqual({ level: 0, how: "double declined", points: 2 });
    expect(useHistoryStore.getState().entries).toHaveLength(1);
  });

  it("scores a resignation with the board's result level", () => {
    loadGame({ phase: "preroll", turn: 0, pos: newPosition() });
    store().resign(0);
    expect(game().winner).toBe(1);
    expect(game().result).toEqual({ level: 3, how: "resigned", points: 3 });
  });

  it("wins by bearing off and applies the Jacoby rule", () => {
    useSettingsStore.setState({ jacoby: true });
    const pos = makePosition({ 1: 1, 20: -15 });
    loadGame({ phase: "moving", turn: 0, dice: [2, 1], pos, turnStart: pos });
    store().doMoves([{ from: 1, to: "off", die: 1 }]);
    const current = game();
    expect(current.phase).toBe("over");
    expect(current.result).toEqual({ level: 1, how: "borne off", points: 1 });
    const recorded = useHistoryStore.getState().entries[0];
    expect(recorded).toMatchObject({ finished: true, winner: 0, winnerName: "White", points: 1 });
  });

  it("scores a gammon times the cube", () => {
    const pos = makePosition({ 1: 1, 20: -15 });
    loadGame({
      phase: "moving",
      turn: 0,
      dice: [2, 1],
      pos,
      turnStart: pos,
      cube: { value: 2, owner: 0 },
    });
    store().doMoves([{ from: 1, to: "off", die: 2 }]);
    expect(game().result).toEqual({ level: 2, how: "borne off", points: 4 });
  });

  it("records an abandoned game when a new one starts", () => {
    start(6, 1);
    store().startNew();
    const recorded = useHistoryStore.getState().entries;
    expect(recorded).toHaveLength(1);
    expect(recorded[0]).toMatchObject({ finished: false, winner: -1, points: 0 });
    expect(game().phase).toBe("opening");
  });

  it("does not record an untouched opening", () => {
    store().startNew();
    store().applyOpeningDie(0, 6);
    store().applyOpeningDie(1, 1);
    store().startNew();
    expect(useHistoryStore.getState().entries).toHaveLength(0);
  });

  it("resumes a move phase after reload and ends a completed turn", () => {
    const pos = newPosition();
    loadGame({
      phase: "moving",
      turn: 0,
      dice: [6, 1],
      turnStart: pos,
      pos,
      played: [],
    });
    expect(store().maxLen).toBe(2);
    const after = { ...pos, pts: pos.pts.slice() };
    loadGame({
      phase: "moving",
      turn: 0,
      dice: [6, 1],
      turnStart: pos,
      pos: after,
      played: [
        { from: 13, to: 7, die: 6 },
        { from: 8, to: 7, die: 1 },
      ],
    });
    expect(game().phase).toBe("preroll");
    expect(game().turn).toBe(1);
  });

  it("falls back to a new game when stored data is invalid", () => {
    localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify({ pos: { pts: [1, 2] } }));
    store().load();
    expect(game().phase).toBe("opening");
    localStorage.setItem(GAME_STORAGE_KEY, "{not json");
    store().load();
    expect(game().phase).toBe("opening");
  });

  it("renames players only while the game is not over", () => {
    store().renamePlayers(["Ann", "Bo"]);
    expect(game().names).toEqual(["Ann", "Bo"]);
    loadGame({
      phase: "over",
      winner: 0,
      result: { level: 1, how: "resigned", points: 1 },
    });
    store().renamePlayers(["X", "Y"]);
    expect(game().names).toEqual(["White", "Black"]);
  });

  it("ignores actions in the wrong phase", () => {
    const before = game();
    store().applyRoll(1, 2);
    store().take();
    store().drop();
    store().offerDouble();
    store().doMoves([]);
    store().resign(0);
    expect(game()).toEqual(before);
  });
});
