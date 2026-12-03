import { BLACK, WHITE } from "@/engine/position.utils";
import {
  barSlot,
  boardHeight,
  clientToBoard,
  geometry,
  hitTest,
  pointX,
  slotY,
  trayY,
} from "./board-geometry.utils";
import { decideTap, targetLabel } from "./board-tap.utils";

const g = geometry(1200, 800);

describe("board geometry", () => {
  it("clamps the board height and inverts it for portrait", () => {
    expect(boardHeight(1200, 800, false)).toBe(800);
    expect(boardHeight(800, 1200, true)).toBe(800);
    expect(boardHeight(2000, 100, false)).toBe(560);
    expect(boardHeight(0, 0, false)).toBe(900);
  });

  it("hits every point at its own centre", () => {
    for (let i = 1; i <= 24; i++) {
      expect(hitTest(g, pointX(g, i), slotY(g, i, 0))).toBe(i);
    }
  });

  it("hits the bar, the trays and nothing outside", () => {
    expect(hitTest(g, barSlot(g, WHITE, 0).x, barSlot(g, WHITE, 0).y)).toBe("bar");
    const t = trayY(g, BLACK);
    expect(hitTest(g, g.trayX + g.trayWidth / 2, (t.y0 + t.y1) / 2)).toBe("off");
    expect(hitTest(g, 2, 400)).toBeNull();
  });

  it("puts White's bar checkers below and Black's above the centre", () => {
    expect(barSlot(g, WHITE, 0).y).toBeGreaterThan(g.height / 2);
    expect(barSlot(g, BLACK, 0).y).toBeLessThan(g.height / 2);
  });

  it("converts screen to board coordinates in landscape and portrait", () => {
    const rect = { left: 0, top: 0, width: 600, height: 400 };
    expect(clientToBoard(rect, 300, 200, g, false)).toEqual({ x: 600, y: 400 });
    const prect = { left: 0, top: 0, width: 400, height: 600 };
    // Portrait: viewBox is H×W (800×1200), turned by 90°.
    const p = clientToBoard(prect, 0, 0, g, true);
    expect(p).toEqual({ x: 0, y: 800 });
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
