import { render } from "@testing-library/react";
import type { Move } from "@/engine/backgammon.types";
import { allSequences } from "@/engine/moves.utils";
import { newPosition } from "@/engine/position.utils";
import { targetsFor } from "@/engine/turn.utils";
import { makePosition } from "@/test/positions.utils";
import { BoardBase } from "./board-base.component";
import { geometry } from "./board-geometry.utils";
import { CheckersLayer } from "./checkers-layer.component";
import { LastMovesLayer, SelectionLayer } from "./marks-layer.component";

// Snapshots guard the exact SVG output while the board code is refactored.

const GEO = geometry(1200, 900);
const BUSY = makePosition({ 6: 7, 5: 2, 2: 1, 3: -1, 20: -8 }, [1, 2]);
const LAST: Move[] = [
  { from: 8, to: 5, die: 3 },
  { from: 6, to: 2, die: 4 },
];

/** Markup of `children` rendered inside a bare SVG. */
function svg(children: React.ReactNode): string {
  // biome-ignore lint/a11y/noSvgWithoutTitle: test wrapper, never shown
  return render(<svg>{children}</svg>).container.innerHTML;
}

describe("board layers", () => {
  it("draws the base with boxed sources and outlined targets", () => {
    for (const portrait of [false, true]) {
      expect(
        svg(
          <BoardBase
            geo={GEO}
            perspective={portrait ? 1 : 0}
            sources={new Set(["6", "8"])}
            outlined={new Set(["2"])}
            showNumbers
            portrait={portrait}
            flipped={false}
          />,
        ),
      ).toMatchSnapshot();
    }
  });

  it("leaves out the point numbers but keeps the source boxes", () => {
    for (const portrait of [false, true]) {
      /** Base layer with or without point numbers. */
      const base = (showNumbers: boolean) => {
        const host = document.createElement("div");
        host.innerHTML = svg(
          <BoardBase
            geo={GEO}
            perspective={portrait ? 1 : 0}
            sources={new Set(["6", "8"])}
            outlined={new Set(["2"])}
            showNumbers={showNumbers}
            portrait={portrait}
            flipped={portrait}
          />,
        );

        return host;
      };
      const numbered = base(true);
      const plain = base(false);
      expect(numbered.querySelectorAll("text")).toHaveLength(24);
      expect(plain.querySelectorAll("text")).toHaveLength(0);
      expect(plain.querySelectorAll("[data-source] rect")).toHaveLength(2);

      // Apart from the numbers, both boards are identical.
      for (const text of numbered.querySelectorAll("text")) text.remove();

      expect(plain.innerHTML).toBe(numbered.innerHTML);
    }
  });

  it("draws checkers on points, bar and trays plus a centred or owned cube", () => {
    expect(
      svg(
        <CheckersLayer
          geo={GEO}
          pos={newPosition()}
          cube={{ value: 1, owner: -1 }}
          trayTarget={-1}
          portrait={false}
          flipBlack={false}
        />,
      ),
    ).toMatchSnapshot();
    expect(
      svg(
        <CheckersLayer
          geo={GEO}
          pos={BUSY}
          cube={{ value: 4, owner: 1 }}
          trayTarget={0}
          portrait
          flipBlack={false}
        />,
      ),
    ).toMatchSnapshot();
  });

  it("rings the last moves only when shown", () => {
    expect(svg(<LastMovesLayer geo={GEO} pos={BUSY} last={LAST} show />)).toMatchSnapshot();
    expect(svg(<LastMovesLayer geo={GEO} pos={BUSY} last={LAST} show={false} />)).toBe(
      '<svg><g data-layer="last"></g></svg>',
    );
  });

  it("marks the selected checker and its targets, including hits and bear-off", () => {
    const pos = makePosition({ 6: 3, 5: 2, 3: -1, 20: -14 }, [0, 0]);
    const { sequences } = allSequences(pos, 0, [3, 1]);
    const targets = targetsFor(sequences, [], 6);
    expect(Object.keys(targets).sort()).toEqual(["2", "3", "5"]);
    expect(
      svg(
        <SelectionLayer
          geo={GEO}
          pos={pos}
          turn={0}
          dice={[3, 1]}
          selected={6}
          targets={targets}
          showTargets
          portrait={false}
          flipped={false}
        />,
      ),
    ).toMatchSnapshot();
    const home = makePosition({ 2: 1, 1: 1, 20: -2 });
    const offTargets = targetsFor(allSequences(home, 0, [6, 6, 6, 6]).sequences, [], 2);
    expect(
      svg(
        <SelectionLayer
          geo={GEO}
          pos={home}
          turn={0}
          dice={[6, 6, 6, 6]}
          selected={2}
          targets={offTargets}
          showTargets
          portrait
          flipped={false}
        />,
      ),
    ).toMatchSnapshot();
    expect(
      svg(
        <SelectionLayer
          geo={GEO}
          pos={BUSY}
          turn={0}
          dice={[3, 1]}
          selected="bar"
          targets={{}}
          showTargets={false}
          portrait={false}
          flipped={false}
        />,
      ),
    ).toMatchSnapshot();
  });

  describe("face-to-face", () => {
    /** Transform of the board label reading `text`. */
    const transformOf = (markup: string, text: string) => {
      const host = document.createElement("div");
      host.innerHTML = markup;
      const label = [...host.querySelectorAll("text")].find((node) => node.textContent === text);

      return label?.getAttribute("transform") ?? null;
    };

    it("turns Black's stack count, tray count and owned cube, not White's", () => {
      const pos = makePosition({ 6: 7, 5: 5, 20: -8, 21: -5 });
      const markup = svg(
        <CheckersLayer
          geo={GEO}
          pos={pos}
          cube={{ value: 2, owner: 1 }}
          trayTarget={-1}
          portrait={false}
          flipBlack
        />,
      );
      expect(transformOf(markup, "8")).toMatch(/^rotate\(180 /);
      expect(transformOf(markup, "2/15")).toMatch(/^rotate\(180 /);
      expect(transformOf(markup, "2")).toMatch(/^rotate\(180 /);
      expect(transformOf(markup, "7")).toBeNull();
      expect(transformOf(markup, "3/15")).toBeNull();
    });

    it("turns the point numbers in portrait by a quarter turn the other way", () => {
      const markup = svg(
        <BoardBase
          geo={GEO}
          perspective={1}
          sources={new Set()}
          outlined={new Set()}
          showNumbers
          portrait
          flipped
        />,
      );
      expect(transformOf(markup, "24")).toMatch(/^rotate\(90 /);
    });

    it("turns Black's target labels and puts the HIT tooltip above the marker as Black reads it", () => {
      const pos = makePosition({ 19: -3, 22: 1, 6: 14 }, [0, 0]);
      const { sequences } = allSequences(pos, 1, [3, 1]);
      const targets = targetsFor(sequences, [], 19);
      const markup = svg(
        <SelectionLayer
          geo={GEO}
          pos={pos}
          turn={1}
          dice={[3, 1]}
          selected={19}
          targets={targets}
          showTargets
          portrait={false}
          flipped
        />,
      );
      const host = document.createElement("div");
      host.innerHTML = markup;
      const lines = [...host.querySelectorAll('[data-target="22"] text')];
      expect(lines.map((line) => line.textContent)).toEqual(["3", "HIT"]);
      const [dice, hit] = lines.map((line) => Number(line.getAttribute("y")));
      // Black reads the board turned by 180°, so "above" lies further down the screen.
      expect(hit).toBeGreaterThan(dice ?? 0);
      expect(lines[0]?.getAttribute("transform")).toMatch(/^rotate\(180 /);
      expect(lines[1]?.getAttribute("transform")).toMatch(/^rotate\(180 /);
      expect(host.querySelector("[data-bar-ghost]")).toBeNull();
    });
  });
});
