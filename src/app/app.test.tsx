import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { barSlot, geometry, pointX, slotY } from "@/features/board/board-geometry.utils";
import { SETTINGS_STORAGE_KEY } from "@/storage/storage.constants";
import { useGameStore } from "@/stores/game.store";
import { useHistoryStore } from "@/stores/history.store";
import { useSettingsStore } from "@/stores/settings.store";
import { game, loadGame } from "@/test/game.utils";
import { makePosition } from "@/test/positions.utils";
import { App } from "./app.component";

// jsdom has no layout: the board falls back to a 1200×900 viewBox, drawn 1:1.
const GEO = geometry(1200, 900);

beforeEach(() => {
  vi.spyOn(SVGElement.prototype, "getBoundingClientRect").mockReturnValue({
    left: 0,
    top: 0,
    width: 1200,
    height: 900,
    x: 0,
    y: 0,
    right: 1200,
    bottom: 900,
    toJSON: () => ({}),
  });
  useSettingsStore.setState({ anim: false });
});

afterEach(() => vi.restoreAllMocks());

function tapPoint(i: number, k = 0) {
  const svg = screen.getByRole("img", { name: "Backgammon board" });
  fireEvent.click(svg, { clientX: pointX(GEO, i), clientY: slotY(GEO, i, k) });
}

function mockRolls(...values: number[]) {
  const spy = vi.spyOn(crypto, "getRandomValues");
  for (const value of values) {
    spy.mockImplementationOnce(<T extends ArrayBufferView | null>(arr: T): T => {
      if (arr instanceof Uint8Array) arr[0] = value - 1;
      return arr;
    });
  }
}

/** White rolls `w`, Black rolls `b`, then the starter rolls `x`-`y`. */
function playOpening(w: number, b: number, x: number, y: number) {
  mockRolls(w, b, x, y);
  fireEvent.click(within(panel(/White/)).getByRole("button", { name: "Roll" }));
  fireEvent.click(within(panel(/Black/)).getByRole("button", { name: "Roll" }));
  const starter = w > b ? /White/ : /Black/;
  fireEvent.click(within(panel(starter)).getByRole("button", { name: "Roll" }));
}

const panel = (name: RegExp) => screen.getByRole("region", { name });

describe("App", () => {
  it("starts in light mode with both players ready to roll", () => {
    render(<App />);
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(screen.getAllByText("Roll your die — highest starts")).toHaveLength(2);
    expect(within(panel(/White/)).getByRole("button", { name: "Roll" })).toBeEnabled();
  });

  it("lets each player roll their own opening die, then the starter rolls again", () => {
    mockRolls(5, 2, 4, 3);
    render(<App />);
    fireEvent.click(within(panel(/Black/)).getByRole("button", { name: "Roll" }));
    expect(within(panel(/Black/)).getByText("Rolled 5 — waiting")).toBeInTheDocument();
    expect(within(panel(/Black/)).queryByRole("button", { name: "Roll" })).toBeNull();
    fireEvent.click(within(panel(/White/)).getByRole("button", { name: "Roll" }));
    expect(game().phase).toBe("preroll");
    expect(
      within(panel(/Black/)).getByText("Black starts with 5 vs 2 · Round 1"),
    ).toBeInTheDocument();
    expect(within(panel(/White/)).getByText("Lost the start with 2 vs 5")).toBeInTheDocument();
    expect(within(panel(/White/)).getByRole("img", { name: "die 2 used" })).toBeInTheDocument();
    expect(within(panel(/Black/)).getByRole("img", { name: "die 5" })).toBeInTheDocument();
    expect(within(panel(/White/)).queryByRole("button", { name: "Roll" })).toBeNull();
    fireEvent.click(within(panel(/Black/)).getByRole("button", { name: "Roll" }));
    expect(game().phase).toBe("moving");
    expect(game().dice).toEqual([4, 3]);
  });

  it("plays an opening roll and a move by tapping checker and target", () => {
    render(<App />);
    playOpening(6, 1, 6, 1);
    expect(game().phase).toBe("moving");

    tapPoint(13, 4);
    expect(screen.getByTestId("selection")).toBeInTheDocument();
    expect(document.querySelector("[data-target='7']")).not.toBeNull();

    tapPoint(7);
    expect(game().played).toEqual([{ from: 13, to: 7, die: 6 }]);
    expect(screen.getByRole("img", { name: "die 6 used" })).toBeInTheDocument();
    tapPoint(8, 2);
    tapPoint(7, 1);
    expect(game().phase).toBe("preroll");
    expect(game().turn).toBe(1);
    expect(screen.getByText("White played 6-1 · Round 1")).toBeInTheDocument();
  });

  it("hides the target outlines when hints are off but still moves on tap", () => {
    useSettingsStore.setState({ hints: false });
    render(<App />);
    playOpening(6, 1, 6, 1);
    tapPoint(13, 4);
    expect(screen.getByTestId("selection")).toBeInTheDocument();
    expect(document.querySelector("[data-target]")).toBeNull();
    expect(document.querySelector("[data-layer='base'] path[stroke-dasharray]")).toBeNull();
    tapPoint(7);
    expect(game().played).toEqual([{ from: 13, to: 7, die: 6 }]);
  });

  it("hides the point numbers from the settings and keeps the movable points boxed", () => {
    render(<App />);
    playOpening(6, 1, 6, 1);
    /** Point numbers drawn around the board. */
    const numbers = () => document.querySelectorAll("[data-layer='base'] text").length;
    expect(numbers()).toBe(24);
    const boxes = document.querySelectorAll("[data-source] rect").length;
    expect(boxes).toBeGreaterThan(0);
    fireEvent.click(within(panel(/White/)).getByRole("button", { name: "Menu" }));
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(screen.getByRole("tab", { name: "Display" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Show numbers below field" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(numbers()).toBe(0);
    expect(document.querySelectorAll("[data-source] rect")).toHaveLength(boxes);
    expect(JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) ?? "{}").pointNumbers).toBe(false);
    useSettingsStore.setState({ pointNumbers: true });
  });

  describe("several checkers after a double", () => {
    /** Loads White on turn with a double of `die` in `pos`. */
    const loadDouble = (die: number, pos: ReturnType<typeof makePosition>) =>
      loadGame({
        phase: "moving",
        turn: 0,
        turns: 2,
        dice: [die, die, die, die],
        pos,
        turnStart: pos,
      });
    const START = makePosition({ 24: 2, 13: 5, 8: 3, 6: 5, 1: -2, 12: -5, 17: -3, 19: -5 });
    /** Number of ringed checkers. */
    const rings = () => screen.queryAllByTestId("selection").length;

    it.each([2, 3, 4])("moves %i checkers with one tap on the target", (count) => {
      loadDouble(3, START);
      render(<App />);

      for (let n = 1; n <= count; n++) {
        tapPoint(13);
        expect(rings()).toBe(n);
      }

      tapPoint(10);
      expect(game().pos.pts[10]).toBe(count);
      expect(game().pos.pts[13]).toBe(5 - count);
      // Four checkers use up the double, so the turn passes.
      expect(game().turn).toBe(count === 4 ? 1 : 0);
      expect(game().played).toHaveLength(count === 4 ? 0 : count);
      expect(rings()).toBe(0);
    });

    it("clears the selection with one more tap after the most that can move", () => {
      loadDouble(3, START);
      render(<App />);
      for (const expected of [1, 2, 0, 1]) {
        tapPoint(24);
        expect(rings()).toBe(expected);
      }
    });

    it("starts again with one checker on another stack and drops far targets of a group", () => {
      loadDouble(3, START);
      render(<App />);
      tapPoint(13);
      expect(document.querySelector("[data-target='4']")).not.toBeNull();
      tapPoint(13);
      expect(document.querySelector("[data-target='4']")).toBeNull();
      expect(document.querySelector("[data-target='7']")).not.toBeNull();
      tapPoint(8);
      expect(rings()).toBe(1);
    });

    it("plays the remaining dice after a group move, two steps at a time too", () => {
      loadDouble(3, START);
      render(<App />);
      tapPoint(13);
      tapPoint(13);
      tapPoint(10);
      expect(game().played).toHaveLength(2);
      tapPoint(6);
      tapPoint(6);
      tapPoint(6);
      // Only two dice are left, so the third tap clears the selection.
      expect(rings()).toBe(0);
      tapPoint(6);
      tapPoint(6);
      tapPoint(3);
      expect(game().turn).toBe(1);
      expect(game().pos.pts[3]).toBe(2);
    });

    it("moves two checkers two steps with one tap", () => {
      loadDouble(3, START);
      render(<App />);
      tapPoint(13);
      tapPoint(13);
      tapPoint(7);
      expect(game().pos.pts[7]).toBe(2);
      expect(game().turn).toBe(1);
    });

    it("hits a blot with the first checker of the group", () => {
      loadDouble(3, makePosition({ 13: 5, 6: 10, 10: -1, 1: -14 }));
      render(<App />);
      tapPoint(13);
      tapPoint(13);
      tapPoint(10);
      expect(game().pos.bar[1]).toBe(1);
      expect(game().pos.pts[10]).toBe(2);
    });

    it("enters several checkers from the bar, starting with one selected", () => {
      loadDouble(3, makePosition({ 6: 12, 1: -15 }, [3, 0]));
      render(<App />);
      expect(rings()).toBe(1);
      const svg = screen.getByRole("img", { name: "Backgammon board" });
      const bar = barSlot(GEO, 0, 0);
      fireEvent.click(svg, { clientX: bar.x, clientY: bar.y });
      fireEvent.click(svg, { clientX: bar.x, clientY: bar.y });
      expect(rings()).toBe(3);
      tapPoint(22);
      expect(game().pos.bar[0]).toBe(0);
      expect(game().pos.pts[22]).toBe(3);
    });

    it("wins by bearing off the last checkers together", () => {
      loadDouble(6, makePosition({ 2: 3, 24: -15 }));
      render(<App />);
      tapPoint(2);
      tapPoint(2);
      tapPoint(2);
      const svg = screen.getByRole("img", { name: "Backgammon board" });
      fireEvent.click(svg, { clientX: GEO.trayX + GEO.trayWidth / 2, clientY: 700 });
      expect(game()).toMatchObject({ phase: "over", winner: 0 });
    });

    it("still deselects with the second tap when the dice differ", () => {
      loadGame({ phase: "moving", turn: 0, turns: 2, dice: [6, 1], pos: START, turnStart: START });
      render(<App />);
      tapPoint(13);
      expect(rings()).toBe(1);
      tapPoint(13);
      expect(rings()).toBe(0);
    });
  });

  it("lets the player choose between routes that hit differently", () => {
    const pos = makePosition({ 13: 1, 1: 14, 9: -1, 24: -14 });
    loadGame({ phase: "moving", turn: 0, dice: [6, 4], pos, turnStart: pos });
    render(<App />);
    tapPoint(13);
    tapPoint(3);
    const dlg = screen.getByRole("dialog", { name: "Choose your route" });
    fireEvent.click(within(dlg).getByRole("button", { name: "Via 9 — hits on 9" }));
    expect(game().pos.bar[1]).toBe(1);
    expect(game().phase).toBe("preroll");
  });

  it("turns Black's dialogs and the result of Black's win towards Black in face-to-face play", () => {
    useSettingsStore.setState({ flip: true });
    const pos = makePosition({ 12: -1, 24: -14, 16: 1, 1: 14 });
    loadGame({ phase: "moving", turn: 1, dice: [6, 4], pos, turnStart: pos });
    render(<App />);
    const dialog = () => screen.getByRole("dialog");
    tapPoint(12);
    tapPoint(22);
    expect(screen.getByRole("dialog", { name: "Choose your route" })).toBeInTheDocument();
    expect(dialog()).toHaveClass("eink-modal--flipped");
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(within(panel(/White/)).getByRole("button", { name: "Menu" }));
    expect(dialog()).not.toHaveClass("eink-modal--flipped");
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(within(panel(/Black/)).getByRole("button", { name: "Menu" }));
    fireEvent.click(screen.getByRole("button", { name: "Rules" }));
    expect(dialog()).toHaveClass("eink-modal--flipped");
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(within(panel(/White/)).getByRole("button", { name: "Menu" }));
    fireEvent.click(screen.getByRole("button", { name: "White resigns" }));
    expect(screen.getByRole("dialog", { name: "Black wins" })).toHaveClass("eink-modal--flipped");
    useSettingsStore.setState({ flip: false });
  });

  it("keeps a roll without moves visible and passes the turn when the countdown ends", () => {
    vi.useFakeTimers();
    const pos = makePosition({ 1: 14, 19: -2, 20: -2, 21: -2, 22: -2, 23: -2, 24: -2 }, [1, 0]);
    loadGame({ phase: "preroll", turn: 0, turns: 2, pos });
    mockRolls(6, 5);
    render(<App />);
    fireEvent.click(within(panel(/White/)).getByRole("button", { name: "Roll" }));
    expect(within(panel(/White/)).getByText("No move possible · 3")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000));
    expect(within(panel(/White/)).getByText("No move possible · 2")).toBeInTheDocument();
    expect(game().phase).toBe("nomove");
    act(() => vi.advanceTimersByTime(2000));
    expect(game().phase).toBe("preroll");
    expect(game().turn).toBe(1);
    vi.useRealTimers();
  });

  describe("waiting time without a move", () => {
    /** White on the bar against a closed home board: no roll can be played. */
    const pos = makePosition({ 1: 14, 19: -2, 20: -2, 21: -2, 22: -2, 23: -2, 24: -2 }, [1, 0]);

    beforeEach(() => vi.useFakeTimers());

    afterEach(() => {
      vi.useRealTimers();
      useSettingsStore.setState({ noMoveSeconds: 3 });
    });

    it.each([1, 2, 3] as const)("passes the turn after %i seconds", (seconds) => {
      useSettingsStore.setState({ noMoveSeconds: seconds });
      loadGame({ phase: "nomove", turn: 0, turns: 2, dice: [6, 5], pos, turnStart: pos });
      render(<App />);
      expect(within(panel(/White/)).getByText(`No move possible · ${seconds}`)).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(seconds * 1000 - 1));
      expect(game().phase).toBe("nomove");
      act(() => vi.advanceTimersByTime(1));
      expect(game()).toMatchObject({ phase: "preroll", turn: 1 });
    });

    it("passes the turn at once with 'Immediately' and leaves the note", () => {
      loadGame({ phase: "preroll", turn: 0, turns: 2, pos });
      mockRolls(6, 5);
      render(<App />);
      fireEvent.click(within(panel(/White/)).getByRole("button", { name: "Menu" }));
      fireEvent.click(screen.getByRole("button", { name: "Settings" }));
      fireEvent.click(screen.getByRole("tab", { name: "Gameplay" }));
      fireEvent.click(screen.getByRole("radio", { name: "Immediately" }));
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
      fireEvent.click(within(panel(/White/)).getByRole("button", { name: "Roll" }));
      expect(game()).toMatchObject({ phase: "preroll", turn: 1, turns: 3 });
      expect(screen.queryByText(/No move possible/)).toBeNull();
      expect(screen.getByText("White rolled 6-5: no move · Round 2")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(5000));
      expect(game()).toMatchObject({ phase: "preroll", turn: 1, turns: 3 });
    });

    it("passes the turn at once when a saved no-move roll is loaded with 'Immediately'", () => {
      useSettingsStore.setState({ noMoveSeconds: 0 });
      loadGame({ phase: "nomove", turn: 0, turns: 2, dice: [6, 5], pos, turnStart: pos });
      render(<App />);
      expect(game()).toMatchObject({ phase: "preroll", turn: 1, turns: 3 });
    });

    it("keeps the length of a countdown that is already running", () => {
      loadGame({ phase: "nomove", turn: 0, turns: 2, dice: [6, 5], pos, turnStart: pos });
      render(<App />);
      act(() => vi.advanceTimersByTime(1000));
      act(() => useSettingsStore.setState({ noMoveSeconds: 0 }));
      expect(within(panel(/White/)).getByText("No move possible · 2")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1999));
      expect(game().phase).toBe("nomove");
      act(() => vi.advanceTimersByTime(1));
      expect(game().turn).toBe(1);
    });
  });

  it("hands over at once from the no-move panel", () => {
    const pos = makePosition({ 1: 14, 19: -2, 20: -2, 21: -2, 22: -2, 23: -2, 24: -2 }, [1, 0]);
    loadGame({ phase: "nomove", turn: 0, turns: 2, dice: [6, 5], pos, turnStart: pos });
    render(<App />);
    fireEvent.click(within(panel(/White/)).getByRole("button", { name: "Hand over" }));
    expect(game().turn).toBe(1);
    expect(screen.getByText("White rolled 6-5: no move · Round 2")).toBeInTheDocument();
  });

  it("doubles and takes via the panels", () => {
    loadGame({ phase: "preroll", turn: 0, turns: 2 });
    render(<App />);
    fireEvent.click(within(panel(/White/)).getByRole("button", { name: "Double ×2" }));
    expect(screen.getByText("White doubles to 2")).toBeInTheDocument();
    fireEvent.click(within(panel(/Black/)).getByRole("button", { name: "Take" }));
    expect(game().cube).toEqual({ value: 2, owner: 1 });
    expect(screen.getByTestId("cube")).toHaveTextContent("2");
  });

  it("ends the game when a double is dropped", () => {
    loadGame({ phase: "preroll", turn: 0, turns: 2 });
    render(<App />);
    fireEvent.click(within(panel(/White/)).getByRole("button", { name: "Double ×2" }));
    fireEvent.click(within(panel(/Black/)).getByRole("button", { name: "Drop" }));
    const dialog = screen.getByRole("dialog", { name: "White wins" });
    expect(dialog).toHaveTextContent("1 point — the double was declined, cube at 1.");
  });

  it("switches to dark mode in the settings and shows the build info", () => {
    render(<App />);
    fireEvent.click(within(panel(/White/)).getByRole("button", { name: "Menu" }));
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    const dlg = screen.getByRole("dialog", { name: "Settings" });
    fireEvent.click(within(dlg).getByRole("tab", { name: "About" }));
    expect(within(dlg).getByText("E-ink Backgammon")).toBeInTheDocument();
    expect(within(dlg).getByText("Version")).toBeInTheDocument();
    expect(within(dlg).getByText("Commit")).toBeInTheDocument();

    fireEvent.change(within(dlg).getByLabelText("White player name"), {
      target: { value: "Ann" },
    });
    fireEvent.click(within(dlg).getByRole("tab", { name: "Display" }));
    expect(within(dlg).getByRole("radio", { name: "Light" })).toBeChecked();
    fireEvent.click(within(dlg).getByRole("radio", { name: "Dark" }));
    fireEvent.click(within(dlg).getByRole("button", { name: "Save" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) ?? "{}").theme).toBe("dark");
    expect(game().names[0]).toBe("Ann");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  describe("turning a dialog", () => {
    const dialog = () => screen.getByRole("dialog");
    const turn = () => screen.getByRole("button", { name: "Turn to the other player" });
    const openMenu = (name: RegExp) =>
      fireEvent.click(within(panel(name)).getByRole("button", { name: "Menu" }));

    it("keeps the selected settings tab", () => {
      useSettingsStore.setState({ flip: true });
      render(<App />);
      openMenu(/White/);
      fireEvent.click(screen.getByRole("button", { name: "Settings" }));
      fireEvent.click(screen.getByRole("tab", { name: "Gameplay" }));
      fireEvent.click(turn());
      expect(dialog()).toHaveClass("eink-modal--flipped");
      expect(screen.getByRole("tabpanel", { name: "Gameplay" })).toBeInTheDocument();
    });

    it("turns the open dialog and keeps the direction for dialogs opened from it", () => {
      useSettingsStore.setState({ flip: true });
      render(<App />);
      openMenu(/White/);
      expect(dialog()).not.toHaveClass("eink-modal--flipped");
      turn().focus();
      fireEvent.click(turn());
      expect(dialog()).toHaveClass("eink-modal--flipped");
      expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement);
      fireEvent.click(turn());
      expect(dialog()).not.toHaveClass("eink-modal--flipped");

      fireEvent.click(turn());
      fireEvent.click(screen.getByRole("button", { name: "History" }));
      expect(screen.getByRole("dialog", { name: "Game history" })).toHaveClass(
        "eink-modal--flipped",
      );
      fireEvent.keyDown(document, { key: "Escape" });
      expect(screen.queryByRole("dialog")).toBeNull();

      openMenu(/White/);
      expect(dialog()).not.toHaveClass("eink-modal--flipped");
      useSettingsStore.setState({ flip: false });
    });

    it("lets the next result face its winner after a dialog was turned", () => {
      useSettingsStore.setState({ flip: true });
      loadGame({ phase: "preroll", turn: 0, turns: 2 });
      render(<App />);
      openMenu(/White/);
      fireEvent.click(turn());
      fireEvent.click(screen.getByRole("button", { name: "Black resigns" }));
      expect(screen.getByRole("dialog", { name: "White wins" })).not.toHaveClass(
        "eink-modal--flipped",
      );
      expect(turn()).toBeInTheDocument();
      useSettingsStore.setState({ flip: false });
    });

    it("offers no turn button without face-to-face play", () => {
      useSettingsStore.setState({ flip: false });
      render(<App />);
      openMenu(/Black/);
      expect(screen.queryByRole("button", { name: "Turn to the other player" })).toBeNull();
    });
  });

  it("opens rules and history from the menu; Escape closes", () => {
    render(<App />);
    fireEvent.click(within(panel(/White/)).getByRole("button", { name: "Menu" }));
    fireEvent.click(screen.getByRole("button", { name: "Rules" }));
    expect(screen.getByRole("dialog", { name: "Rules in brief" })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(within(panel(/Black/)).getByRole("button", { name: "Menu" }));
    fireEvent.click(screen.getByRole("button", { name: "History" }));
    expect(screen.getByText(/No games yet/)).toBeInTheDocument();
  });

  it("asks before abandoning a running game and records it", () => {
    loadGame({ phase: "preroll", turn: 1, turns: 3 });
    render(<App />);
    fireEvent.click(within(panel(/White/)).getByRole("button", { name: "Menu" }));
    fireEvent.click(screen.getByRole("button", { name: "New game" }));
    fireEvent.click(screen.getByRole("button", { name: "Start new game" }));
    expect(game().phase).toBe("opening");
    expect(useHistoryStore.getState().entries[0]?.finished).toBe(false);
  });

  it("shows the result after a resignation and lists it in the history", () => {
    loadGame({ phase: "preroll", turn: 0, turns: 2 });
    render(<App />);
    fireEvent.click(within(panel(/White/)).getByRole("button", { name: "Menu" }));
    fireEvent.click(screen.getByRole("button", { name: "White resigns" }));
    const dlg = screen.getByRole("dialog", { name: "Black wins" });
    expect(dlg).toHaveTextContent("3 points — White resigned (backgammon), cube at 1.");
    fireEvent.click(within(dlg).getByRole("button", { name: "History" }));
    const hist = screen.getByRole("dialog", { name: "Game history" });
    expect(hist).toHaveTextContent("No fully played games yet.");
    fireEvent.click(within(hist).getByRole("checkbox", { name: "Show all games" }));
    expect(within(hist).getByTestId("totals")).toHaveTextContent("Black: 1 win, 3 pts");
    expect(within(hist).getByTestId("stats")).toHaveTextContent(
      "Games: 1 (1 completed, 0 not finished) · White: 0 wins · Black: 1 win",
    );
    expect(hist).toHaveTextContent("Black won — resigned, backgammon");
    fireEvent.click(within(hist).getByRole("button", { name: "Clear history" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(useHistoryStore.getState().entries).toEqual([]);
    expect(within(panel(/Black/)).getByText("Winner — 3 pts")).toBeInTheDocument();
    fireEvent.click(within(panel(/Black/)).getByRole("button", { name: "New game" }));
    expect(game().phase).toBe("opening");
  });

  it("keeps the history when clearing is cancelled", () => {
    loadGame({ phase: "preroll", turn: 0, turns: 2 });
    render(<App />);
    fireEvent.click(within(panel(/White/)).getByRole("button", { name: "Menu" }));
    fireEvent.click(screen.getByRole("button", { name: "White resigns" }));
    fireEvent.click(screen.getByRole("button", { name: "History" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear history" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("dialog", { name: "Game history" })).toBeInTheDocument();
    expect(useHistoryStore.getState().entries).toHaveLength(1);
  });

  it("animates the roll with hard cuts and ignores button taps meanwhile", () => {
    vi.useFakeTimers();
    useSettingsStore.setState({ anim: true });
    loadGame({ phase: "preroll", turn: 0 });
    render(<App />);
    const roll = () => within(panel(/White/)).getByRole("button", { name: "Roll" });
    const random = vi.spyOn(crypto, "getRandomValues");
    fireEvent.click(roll());
    // Looks unchanged (no extra e-ink refresh) but ignores taps.
    expect(roll()).toBeEnabled();
    expect(roll()).toHaveAttribute("aria-disabled", "true");
    const calls = random.mock.calls.length;
    fireEvent.click(roll());
    expect(random.mock.calls.length).toBe(calls);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(useGameStore.getState().game.phase).not.toBe("preroll");
    vi.useRealTimers();
  });

  it("re-lays out on resize into portrait", () => {
    vi.useFakeTimers();
    render(<App />);
    Object.defineProperty(window, "innerWidth", { value: 600, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 900, configurable: true });
    act(() => {
      window.dispatchEvent(new Event("resize"));
      vi.advanceTimersByTime(200);
    });
    expect(document.querySelector("main")).toHaveClass("vb");
    Object.defineProperty(window, "innerWidth", { value: 1024, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 768, configurable: true });
    vi.useRealTimers();
  });
});
