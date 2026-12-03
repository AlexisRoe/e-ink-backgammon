import { memo } from "react";
import type { Move, MoveFrom, Player, Position } from "@/engine/backgammon.types";
import type { TargetOption, Targets } from "@/engine/game.types";
import {
  type Geometry,
  MAX_POINT_STACK,
  pointX,
  roundToTenth,
  slotY,
  targetCentre,
  topCheckerCentre,
} from "./board-geometry.utils";
import { sameMoves, samePosition } from "./board-memo.utils";
import { targetLabel } from "./board-tap.utils";
import { SvgText } from "./svg-text.component";

/** Props of {@link LastMovesLayer}. */
interface LastMovesLayerProps {
  /** Board layout. */
  geo: Geometry;
  /** Current position. */
  pos: Position;
  /** Moves of the opponent's last turn. */
  last: readonly Move[];
  /** Draw the rings (only before the next roll). */
  show: boolean;
}

/** Dashed ring around the top checker on `point`; nothing when the point is empty. */
function LastMoveRing({ geo, pos, point }: { geo: Geometry; pos: Position; point: number }) {
  const count = Math.abs(pos.pts[point] ?? 0);

  if (!count) return null;

  return (
    <circle
      cx={roundToTenth(pointX(geo, point))}
      cy={roundToTenth(slotY(geo, point, Math.min(count, MAX_POINT_STACK) - 1))}
      r={roundToTenth(geo.checkerRadius + 5)}
      fill="none"
      stroke="var(--ink)"
      strokeWidth={2}
      strokeDasharray="3 5"
    />
  );
}

/** Draws a ring on each landing point of the last turn while `show` is set. */
function LastMovesLayerView({ geo, pos, last, show }: LastMovesLayerProps) {
  return (
    <g data-layer="last">
      {show &&
        last.map((move, index) =>
          move.to === "off" ? null : (
            // biome-ignore lint/suspicious/noArrayIndexKey: moves of one turn have a fixed order
            <LastMoveRing key={index} geo={geo} pos={pos} point={move.to} />
          ),
        )}
    </g>
  );
}

/** Dashed rings where the opponent's checkers landed last turn (drawn beneath the checkers). */
export const LastMovesLayer = memo(
  LastMovesLayerView,
  (prev, next) =>
    prev.geo === next.geo &&
    prev.show === next.show &&
    (!prev.show || (sameMoves(prev.last, next.last) && samePosition(prev.pos, next.pos))),
);

/** Props of {@link SelectionLayer}. */
interface SelectionLayerProps {
  /** Board layout. */
  geo: Geometry;
  /** Current position. */
  pos: Position;
  /** Player on turn. */
  turn: Player;
  /** Dice of the current roll. */
  dice: readonly number[];
  /** Selected checker, or null when nothing is selected or no move is possible. */
  selected: MoveFrom | null;
  /** Reachable targets of the selected checker. */
  targets: Targets;
  /** Draw the target markers; taps work either way. */
  showTargets: boolean;
  /** Counter-rotates labels for the turned portrait board. */
  portrait: boolean;
}

/** Props of {@link TargetMarker}. */
interface TargetMarkerProps
  extends Pick<SelectionLayerProps, "geo" | "pos" | "turn" | "dice" | "portrait"> {
  /** Target location: a point number as string or "off". */
  targetKey: string;
  /** Ways to reach the target; the first sets the label. */
  options: readonly TargetOption[];
}

/** Round marker on a reachable target, labelled with the dice used and "HIT" when a route hits. */
function TargetMarker({ geo, pos, turn, dice, portrait, targetKey, options }: TargetMarkerProps) {
  const first = options[0];

  if (!first) return null;

  const label = targetLabel(
    dice,
    first.moves.map((move) => move.die),
  );
  const hits = options.some((option) => option.moves[option.moves.length - 1]?.hit);
  const { x, y } = targetCentre(geo, pos, turn, targetKey);

  const radius = Math.min(
    geo.checkerRadius,
    targetKey === "off" ? geo.trayWidth / 2 - 4 : geo.checkerRadius,
  );

  const fontSize = radius * (label.length <= 1 ? 0.95 : label.length <= 3 ? 0.62 : 0.5);

  /** One centred line of marker text. */
  const line = (lineY: number, text: string, size: number) => (
    <SvgText x={x} y={lineY} size={size} fill="var(--ink)" portrait={portrait}>
      {text}
    </SvgText>
  );

  return (
    <g data-target={targetKey}>
      <circle
        cx={roundToTenth(x)}
        cy={roundToTenth(y)}
        r={roundToTenth(radius)}
        fill="var(--paper)"
        stroke="var(--ink)"
        strokeWidth={4}
      />
      <circle
        cx={roundToTenth(x)}
        cy={roundToTenth(y)}
        r={roundToTenth(radius - 7)}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={1.5}
        strokeDasharray="4 4"
      />
      {hits ? (
        <>
          {line(y - radius * 0.22, label, fontSize * 0.85)}
          {line(y + radius * 0.42, "HIT", radius * 0.32)}
        </>
      ) : (
        line(y, label, fontSize)
      )}
    </g>
  );
}

/** Draws the selection ring and, if enabled, a marker on every reachable target. */
function SelectionLayerView({
  geo,
  pos,
  turn,
  dice,
  selected,
  targets,
  showTargets,
  portrait,
}: SelectionLayerProps) {
  if (selected === null) return <g data-layer="selection" />;

  const centre = topCheckerCentre(geo, pos, turn, selected);
  return (
    <g data-layer="selection">
      <circle
        data-testid="selection"
        cx={roundToTenth(centre.x)}
        cy={roundToTenth(centre.y)}
        r={roundToTenth(geo.checkerRadius + 7)}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={5}
        strokeDasharray="9 6"
      />
      {showTargets &&
        Object.entries(targets).map(([targetKey, options]) => (
          <TargetMarker
            key={`tg${targetKey}`}
            geo={geo}
            pos={pos}
            turn={turn}
            dice={dice}
            portrait={portrait}
            targetKey={targetKey}
            options={options}
          />
        ))}
    </g>
  );
}

/** Selection ring and target markers of the selected checker, drawn on top of everything. */
export const SelectionLayer = memo(SelectionLayerView);
