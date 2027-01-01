import { BLACK, WHITE } from "@/engine/position.utils";
import { makePosition } from "@/test/positions.utils";
import {
  barSlot,
  boardHeight,
  clientToBoard,
  geometry,
  hitTest,
  labelRotation,
  pointX,
  readerDown,
  ringPath,
  slotY,
  tooltipPath,
  topCheckers,
  towardsMiddle,
  trayY,
} from "./board-geometry.utils";
import { boardHighlights, decideTap, targetLabel } from "./board-tap.utils";

const geo = geometry(1200, 800);

describe("board geometry", () => {
  it("clamps the board height and inverts it for portrait", () => {
    expect(boardHeight(1200, 800, false)).toBe(800);
    expect(boardHeight(800, 1200, true)).toBe(800);
    expect(boardHeight(2000, 100, false)).toBe(560);
    expect(boardHeight(0, 0, false)).toBe(900);
  });

  it("hits every point at its own centre", () => {
    for (let i = 1; i <= 24; i++) {
      expect(hitTest(geo, pointX(geo, i), slotY(geo, i, 0))).toBe(i);
    }
  });

  it("hits the bar, the trays and nothing outside", () => {
    expect(hitTest(geo, barSlot(geo, WHITE, 0).x, barSlot(geo, WHITE, 0).y)).toBe("bar");
    const tray = trayY(geo, BLACK);
    expect(hitTest(geo, geo.trayX + geo.trayWidth / 2, (tray.y0 + tray.y1) / 2)).toBe("off");
    expect(hitTest(geo, 2, 400)).toBeNull();
  });

  it("puts White's bar checkers below and Black's above the centre", () => {
    expect(barSlot(geo, WHITE, 0).y).toBeGreaterThan(geo.height / 2);
    expect(barSlot(geo, BLACK, 0).y).toBeLessThan(geo.height / 2);
  });

  it("points from the edge towards the middle of the board", () => {
    expect(towardsMiddle(13)).toBe(1);
    expect(towardsMiddle(24)).toBe(1);
    expect(towardsMiddle(1)).toBe(-1);
    expect(towardsMiddle(12)).toBe(-1);
  });

  it("draws a tooltip box beyond its pointer in either direction", () => {
    const shape = { width: 40, height: 20, corner: 4, pointerLength: 10, pointerHalfWidth: 5 };
    expect(tooltipPath(100, 50, -1, shape)).toBe(
      "M100 50L105 40H116Q120 40 120 36V24Q120 20 116 20H84Q80 20 80 24V36Q80 40 84 40H95Z",
    );
    expect(tooltipPath(100, 50, 1, shape)).toBe(
      "M100 50L105 60H116Q120 60 120 64V76Q120 80 116 80H84Q80 80 80 76V64Q80 60 84 60H95Z",
    );
  });

  it("converts screen to board coordinates in landscape and portrait", () => {
    const rect = { left: 0, top: 0, width: 600, height: 400 };
    expect(clientToBoard(rect, 300, 200, geo, false)).toEqual({ x: 600, y: 400 });
    const portraitRect = { left: 0, top: 0, width: 400, height: 600 };
    // Portrait: viewBox is H×W (800×1200), turned by 90°.
    const boardPoint = clientToBoard(portraitRect, 0, 0, geo, true);
    expect(boardPoint).toEqual({ x: 0, y: 800 });
  });
});

describe("label rotation", () => {
  it("counter-rotates for portrait and turns towards Black when flipped", () => {
    expect(labelRotation(false, false)).toBe(0);
    expect(labelRotation(true, false)).toBe(-90);
    expect(labelRotation(false, true)).toBe(180);
    expect(labelRotation(true, true)).toBe(90);
  });

  it("moves a line down as its reader sees it", () => {
    expect(readerDown(false, false, 10)).toEqual({ x: 0, y: 10 });
    expect(readerDown(false, true, 10)).toEqual({ x: 0, y: -10 });
    expect(readerDown(true, false, 10)).toEqual({ x: 10, y: 0 });
    expect(readerDown(true, true, 10)).toEqual({ x: -10, y: 0 });
  });
});

describe("decideTap", () => {
  const targets = { "7": [{ signature: "7:6", moves: [{ from: 13, to: 7, die: 6 }] }] };
  const srcs = new Set(["13", "8"]);

  it("moves to a marked target", () => {
    expect(decideTap(7, 13, targets, srcs, false).type).toBe("move");
  });

  it("selects and toggles a source", () => {
    expect(decideTap(8, null, {}, srcs, false)).toEqual({ type: "select", src: 8 });
    expect(decideTap(8, 8, {}, srcs, false)).toEqual({ type: "select", src: null });
  });

  it("adds to the selected stack while more checkers can move, on that stack only", () => {
    expect(decideTap(13, 13, targets, srcs, true)).toEqual({ type: "add" });
    expect(decideTap("bar", "bar", {}, new Set(["bar"]), true)).toEqual({ type: "add" });
    expect(decideTap(8, 13, targets, srcs, true)).toEqual({ type: "select", src: 8 });
    expect(decideTap(7, 13, targets, srcs, true).type).toBe("move");
    expect(decideTap(3, 13, targets, srcs, true)).toEqual({ type: "select", src: null });
  });

  it("clears the selection elsewhere but keeps a forced bar selection", () => {
    expect(decideTap(3, 13, targets, srcs, false)).toEqual({ type: "select", src: null });
    expect(decideTap("off", 13, {}, srcs, false)).toEqual({ type: "select", src: null });
    expect(decideTap(3, "bar", {}, srcs, false)).toEqual({ type: "none" });
    expect(decideTap(null, 13, {}, srcs, false)).toEqual({ type: "none" });
  });

  it("labels targets with the dice used", () => {
    expect(targetLabel([6, 4], [6])).toBe("6");
    expect(targetLabel([6, 4], [6, 4])).toBe("6+4");
    expect(targetLabel([3, 3, 3, 3], [3, 3, 3])).toBe("3×3");
  });
});

describe("boardHighlights", () => {
  const targets = {
    "7": [{ signature: "7:6", moves: [{ from: 13, to: 7, die: 6 }] }],
    off: [{ signature: "off:6", moves: [{ from: 6, to: "off" as const, die: 6 }] }],
  };

  it("numbers from the acting player's side and White outside a game", () => {
    expect(boardHighlights({ phase: "moving", turn: BLACK }, {}, false).perspective).toBe(BLACK);
    expect(boardHighlights({ phase: "offer", turn: WHITE }, {}, false).perspective).toBe(BLACK);
    expect(boardHighlights({ phase: "over", turn: BLACK }, {}, false).perspective).toBe(WHITE);
  });

  it("outlines targets and the tray only while marks are shown", () => {
    const shown = boardHighlights({ phase: "moving", turn: BLACK }, targets, true);
    expect([...shown.outlined]).toEqual(["7"]);
    expect(shown.trayTarget).toBe(BLACK);
    const hidden = boardHighlights({ phase: "moving", turn: BLACK }, targets, false);
    expect(hidden.outlined.size).toBe(0);
    expect(hidden.trayTarget).toBe(-1);
  });
});

describe("selection rings", () => {
  const geo = geometry(1200, 900);
  /** Which sides of the top `count` checkers on `location` are touched, as [above, below]. */
  const touched = (pos: ReturnType<typeof makePosition>, location: number | "bar", count: number) =>
    topCheckers(geo, pos, WHITE, location, count).map((checker) => [
      checker.touchedAbove,
      checker.touchedBelow,
    ]);

  it("knows the touching checkers on top points, bottom points, the bar and alone", () => {
    const pos = makePosition({ 13: 3, 6: 3, 8: 1 }, [2, 0]);
    expect(touched(pos, 13, 2)).toEqual([
      [true, false],
      [true, true],
    ]);
    expect(touched(pos, 6, 2)).toEqual([
      [false, true],
      [true, true],
    ]);
    expect(touched(pos, "bar", 2)).toEqual([
      [true, false],
      [false, true],
    ]);
    expect(touched(pos, 8, 1)).toEqual([[false, false]]);
  });

  it("ends a ring halfway to a touching checker and closes it elsewhere", () => {
    const checker = { x: 100, y: 100, touchedAbove: true, touchedBelow: false };
    expect(ringPath(checker, 50, 40)).toBe(
      "M70 60 A50 50 0 0 0 100 150M130 60 A50 50 0 0 1 100 150",
    );
  });
});
