import { memo } from "react";
import type { MoveFrom } from "@/engine/backgammon.types";
import type { Game, Targets } from "@/engine/game.types";
import { BLACK } from "@/engine/position.utils";
import { BoardBase } from "./board-base.component";
import { BOARD_WIDTH, roundToTenth } from "./board-geometry.utils";
import { useBoardLayout } from "./board-layout.hook";
import { type BoardLocation, boardHighlights, NO_KEYS } from "./board-tap.utils";
import { CheckersLayer } from "./checkers-layer.component";
import { LastMovesLayer, SelectionLayer } from "./marks-layer.component";

/** Props of {@link Board}. */
interface BoardProps {
  /** The running game. */
  game: Game;
  /** Selected checker location, or null. */
  selected: MoveFrom | null;
  /** Number of checkers selected there. */
  selectedCount: number;
  /** Targets all selected checkers can reach. */
  targets: Targets;
  /** Locations the next checker can move from (boxed while the player may move). */
  sources: ReadonlySet<string>;
  /** True while the player on turn may move (move phase, no animation running). */
  moving: boolean;
  /** Draw the doubling cube. */
  cubeEnabled: boolean;
  /** Outline the reachable targets of the selected checker; taps work either way. */
  showTargets: boolean;
  /** Draw the point numbers; the boxes of movable points stay either way. */
  showNumbers: boolean;
  /** Board turned by 90° for a portrait screen. */
  portrait: boolean;
  /** Face-to-face play: Black's labels (numbers in Black's view, counts, markers) are turned towards Black. */
  flipBlack: boolean;
  /** Changes whenever the layout may have changed, to re-measure the board. */
  layoutKey: number;
  /** Called with the tapped board location. */
  onTap: (location: BoardLocation) => void;
}

/**
 * The backgammon board as one SVG, turned by 90° in portrait, with Black's
 * labels turned towards Black in face-to-face play. It is drawn in
 * memoised layers so that an action only touches the SVG nodes that change,
 * which keeps e-ink refreshes small.
 */
function BoardView({
  game,
  selected,
  selectedCount,
  targets,
  sources,
  moving,
  cubeEnabled,
  showTargets,
  showNumbers,
  portrait,
  flipBlack,
  layoutKey,
  onTap,
}: BoardProps) {
  const { wrapRef, geo, locationAt } = useBoardLayout(portrait, layoutKey);
  const showMarks = moving && selected !== null && showTargets;
  const { perspective, outlined, trayTarget } = boardHighlights(game, targets, showMarks);
  const height = roundToTenth(geo.height);

  return (
    <div className="bw" ref={wrapRef}>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the board is a touch surface; all other actions have buttons */}
      <svg
        className="board"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Backgammon board"
        viewBox={portrait ? `0 0 ${height} ${BOARD_WIDTH}` : `0 0 ${BOARD_WIDTH} ${height}`}
        onClick={(event) => onTap(locationAt(event))}
      >
        <g transform={portrait ? `translate(${height} 0) rotate(90)` : undefined}>
          <BoardBase
            geo={geo}
            perspective={perspective}
            sources={moving ? sources : NO_KEYS}
            outlined={outlined}
            showNumbers={showNumbers}
            portrait={portrait}
            flipped={flipBlack && perspective === BLACK}
          />
          <LastMovesLayer
            geo={geo}
            pos={game.pos}
            last={game.last}
            show={game.phase === "preroll" || game.phase === "offer"}
          />
          <CheckersLayer
            geo={geo}
            pos={game.pos}
            cube={cubeEnabled ? game.cube : null}
            trayTarget={trayTarget}
            portrait={portrait}
            flipBlack={flipBlack}
          />
          <SelectionLayer
            geo={geo}
            pos={game.pos}
            turn={game.turn}
            dice={game.dice}
            selected={moving ? selected : null}
            selectedCount={selectedCount}
            targets={targets}
            showTargets={showTargets}
            portrait={portrait}
            flipped={flipBlack && game.turn === BLACK}
          />
        </g>
      </svg>
    </div>
  );
}

/** The backgammon board; skipped entirely when none of its props change (e.g. during a dice roll). */
export const Board = memo(BoardView);
