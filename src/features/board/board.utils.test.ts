import { BLACK, WHITE } from "@/engine/position.utils";
import {
  barSlot,
  boardHeight,
  clientToBoard,
  geometry,
  hitTest,
  labelRotation,
  pointX,
  readerDown,
  slotY,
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
    expect(decideTap(7, 13, targets, srcs).type).toBe("move");
  });

  it("selects and toggles a source", () => {
    expect(decideTap(8, null, {}, srcs)).toEqual({ type: "select", src: 8 });
    expect(decideTap(8, 8, {}, srcs)).toEqual({ type: "select", src: null });
  });

  it("clears the selection elsewhere but keeps a forced bar selection", () => {
    expect(decideTap(3, 13, targets, srcs)).toEqual({ type: "select", src: null });
    expect(decideTap("off", 13, {}, srcs)).toEqual({ type: "select", src: null });
    expect(decideTap(3, "bar", {}, srcs)).toEqual({ type: "none" });
    expect(decideTap(null, 13, {}, srcs)).toEqual({ type: "none" });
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
