import { type MouseEvent, memo, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { MoveFrom } from "@/engine/backgammon.types";
import type { Game, Targets } from "@/engine/game.types";
import { WHITE } from "@/engine/position.utils";
import { actor } from "@/engine/turn.utils";
import { BoardBase } from "./board-base.component";
import {
  BOARD_WIDTH,
  boardHeight,
  clientToBoard,
  f1,
  geometry,
  hitTest,
} from "./board-geometry.utils";
import { CheckersLayer } from "./checkers-layer.component";
import { LastMovesLayer, SelectionLayer } from "./marks-layer.component";

interface BoardProps {
  game: Game;
  sel: MoveFrom | null;
  targets: Targets;
  /** Locations the next checker can move from (boxed while the player may move). */
  sources: ReadonlySet<string>;
  /** True while the player on turn may move (move phase, no animation running). */
  moving: boolean;
  cubeEnabled: boolean;
  /** Outline the reachable targets of the selected checker; taps work either way. */
  showTargets: boolean;
  portrait: boolean;
  /** Changes whenever the layout may have changed, to re-measure the board. */
  layoutKey: number;
  onTap: (location: number | "bar" | "off" | null) => void;
}

const NONE: ReadonlySet<string> = new Set();

/**
 * The backgammon board as one SVG, turned by 90° in portrait. It is drawn in
 * memoised layers so that an action only touches the SVG nodes that change,
 * which keeps e-ink refreshes small.
 */
function BoardView({
  game,
  sel,
  targets,
  sources,
  moving,
  cubeEnabled,
  showTargets,
  portrait,
  layoutKey,
  onTap,
}: BoardProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ cw: 0, ch: 0 });

  // biome-ignore lint/correctness/useExhaustiveDependencies: layoutKey and portrait trigger re-measuring
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (el)
      setSize((s) =>
        s.cw === el.clientWidth && s.ch === el.clientHeight
          ? s
          : { cw: el.clientWidth, ch: el.clientHeight },
      );
  }, [layoutKey, portrait]);

  const Hd = boardHeight(size.cw, size.ch, portrait);
  const g = useMemo(() => geometry(BOARD_WIDTH, Hd), [Hd]);
  const persp = game.phase === "opening" || game.phase === "over" ? WHITE : actor(game);
  const showMarks = moving && sel !== null;
  const outlined = useMemo(() => {
    if (!showMarks || !showTargets) return NONE;
    return new Set(Object.keys(targets).filter((k) => k !== "off"));
  }, [showMarks, showTargets, targets]);
  const trayTarget = showMarks && showTargets && targets.off ? game.turn : -1;

  const handleClick = (ev: MouseEvent<SVGSVGElement>) => {
    const rect = ev.currentTarget.getBoundingClientRect();
    const p = clientToBoard(rect, ev.clientX, ev.clientY, g, portrait);
    onTap(hitTest(g, p.x, p.y));
  };

  return (
    <div className="bw" ref={wrapRef}>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the board is a touch surface; all other actions have buttons */}
      <svg
        className="board"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Backgammon board"
        viewBox={portrait ? `0 0 ${f1(Hd)} ${BOARD_WIDTH}` : `0 0 ${BOARD_WIDTH} ${f1(Hd)}`}
        onClick={handleClick}
      >
        <g transform={portrait ? `translate(${f1(Hd)} 0) rotate(90)` : undefined}>
          <BoardBase
            g={g}
            persp={persp}
            sources={moving ? sources : NONE}
            outlined={outlined}
            portrait={portrait}
          />
          <LastMovesLayer
            g={g}
            pos={game.pos}
            last={game.last}
            show={game.phase === "preroll" || game.phase === "offer"}
          />
          <CheckersLayer
            g={g}
            pos={game.pos}
            cube={cubeEnabled ? game.cube : null}
            trayTarget={trayTarget}
            portrait={portrait}
          />
          <SelectionLayer
            g={g}
            pos={game.pos}
            turn={game.turn}
            dice={game.dice}
            sel={moving ? sel : null}
            targets={targets}
            showTargets={showTargets}
            portrait={portrait}
          />
        </g>
      </svg>
    </div>
  );
}

/** The backgammon board; skipped entirely when none of its props change (e.g. during a dice roll). */
export const Board = memo(BoardView);
