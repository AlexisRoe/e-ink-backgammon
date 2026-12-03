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
            portrait={portrait}
          />,
        ),
      ).toMatchSnapshot();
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
        />,
      ),
    ).toMatchSnapshot();
  });
});
