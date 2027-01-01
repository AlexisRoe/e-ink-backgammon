import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { geometry, pointX, slotY } from "@/features/board/board-geometry.utils";
import { useSettingsStore } from "@/stores/settings.store";
import { game, loadGame } from "@/test/game.utils";
import { makePosition } from "@/test/positions.utils";
import { App } from "./app.component";

// Each action must only touch the DOM nodes that change: on e-ink every
// changed node becomes a refreshed (flashing) screen region.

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
  useSettingsStore.setState({ anim: false, hints: true, flip: false });
});

afterEach(() => vi.restoreAllMocks());

const board = () => screen.getByRole("img", { name: "Backgammon board" });
const panel = (name: RegExp) => screen.getByRole("region", { name });

function tapPoint(i: number, k = 0) {
  fireEvent.click(board(), { clientX: pointX(GEO, i), clientY: slotY(GEO, i, k) });
}

/** Starts recording every DOM change below `el`. */
function watch(element: Element) {
  const observer = new MutationObserver(() => {});
  observer.observe(element, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  });
  return {
    /** Changed nodes (elements, or the parent element of changed text). */
    nodes(): Element[] {
      const out = observer
        .takeRecords()
        .map((record) =>
          record.target instanceof Element ? record.target : record.target.parentElement,
        );
      observer.disconnect();
      return out.filter((node): node is Element => node !== null);
    },
  };
}

const layerOf = (node: Element) =>
  node.closest("[data-layer]")?.getAttribute("data-layer") ?? "svg";

function startMoving() {
  const pos = makePosition({ 13: 5, 8: 3, 6: 5, 24: 2, 1: -2, 12: -5, 17: -3, 19: -5 });
  loadGame({ phase: "moving", turn: 0, turns: 2, dice: [6, 1], pos, turnStart: pos });
}

describe("minimal repaint", () => {
  it("selecting a checker only touches the selection layer (hints off)", () => {
    useSettingsStore.setState({ hints: false });
    startMoving();
    render(<App />);
    const recorder = watch(board());
    tapPoint(13, 4);
    const nodes = recorder.nodes();
    expect(nodes.length).toBeGreaterThan(0);
    expect(new Set(nodes.map(layerOf))).toEqual(new Set(["selection"]));
  });

  it("selecting a checker with hints only adds markers and outlines target points", () => {
    startMoving();
    render(<App />);
    const recorder = watch(board());
    tapPoint(13, 4);
    for (const node of recorder.nodes()) {
      const layer = layerOf(node);
      expect(layer === "selection" || (layer === "base" && node.tagName === "path")).toBe(true);
    }
  });

  it("adding a checker to the selection touches neither the checkers nor the rails", () => {
    const pos = makePosition({ 13: 5, 8: 3, 6: 5, 24: 2, 1: -2, 12: -5, 17: -3, 19: -5 });
    loadGame({ phase: "moving", turn: 0, turns: 2, dice: [3, 3, 3, 3], pos, turnStart: pos });
    render(<App />);
    tapPoint(13);
    const recorder = watch(board());
    const rails = [panel(/White/), panel(/Black/)].map(watch);
    tapPoint(13);
    expect(screen.getAllByTestId("selection")).toHaveLength(2);

    for (const node of recorder.nodes()) {
      const layer = layerOf(node);
      expect(layer === "selection" || (layer === "base" && node.tagName === "path")).toBe(true);
    }

    for (const rail of rails) expect(rail.nodes()).toEqual([]);
  });

  it("keeps the source numbers boxed while a checker is selected", () => {
    startMoving();
    render(<App />);
    const before = document.querySelectorAll("[data-source]").length;
    expect(before).toBeGreaterThan(0);
    tapPoint(13, 4);
    expect(screen.getByTestId("selection")).toBeInTheDocument();
    expect(document.querySelectorAll("[data-source]")).toHaveLength(before);
  });

  it("a move leaves the last-move rings and the cube untouched", () => {
    startMoving();
    render(<App />);
    tapPoint(13, 4);
    const recorder = watch(board());
    tapPoint(7);
    expect(game().played).toHaveLength(1);
    const nodes = recorder.nodes();
    expect(nodes.some((node) => layerOf(node) === "checkers")).toBe(true);
    expect(nodes.some((node) => layerOf(node) === "last")).toBe(false);
    expect(nodes.some((node) => node.closest("[data-testid='cube']"))).toBe(false);
  });

  it("turning a dialog touches neither the board nor the rails", () => {
    useSettingsStore.setState({ flip: true });
    startMoving();
    render(<App />);
    fireEvent.click(within(panel(/White/)).getByRole("button", { name: "Menu" }));
    const recorders = [board(), panel(/White/), panel(/Black/)].map(watch);
    fireEvent.click(screen.getByRole("button", { name: "Turn to the other player" }));
    expect(screen.getByRole("dialog")).toHaveClass("eink-modal--flipped");
    for (const recorder of recorders) expect(recorder.nodes()).toEqual([]);
  });

  it("a dice roll animation touches neither the board nor the other player's rail", () => {
    vi.useFakeTimers();
    useSettingsStore.setState({ anim: true });
    loadGame({ phase: "preroll", turn: 0, turns: 2 });
    render(<App />);
    const onBoard = watch(board());
    const onBlack = watch(panel(/Black/));
    const white = panel(/White/);
    fireEvent.click(within(white).getByRole("button", { name: "Roll" }));
    act(() => {
      vi.advanceTimersByTime(700);
    });
    expect(game().phase).toBe("preroll");
    expect(onBoard.nodes()).toEqual([]);
    expect(onBlack.nodes()).toEqual([]);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(game().phase).not.toBe("preroll");
    vi.useRealTimers();
  });
});
