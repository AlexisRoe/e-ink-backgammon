import { memo } from "react";
import type { Move, MoveFrom, Player, Position } from "@/engine/backgammon.types";
import type { TargetOption, Targets } from "@/engine/game.types";
import { INK, PAPER } from "@/styles/theme.constants";
import {
  type Geometry,
  MAX_POINT_STACK,
  pointX,
  readerDown,
  roundToTenth,
  slotY,
  targetCentre,
  topCheckerCentre,
} from "./board-geometry.utils";
import { sameMoves, samePosition } from "./board-memo.utils";
import { targetLabel } from "./board-tap.utils";
import { SvgText } from "./svg-text.component";

/** Gap between a checker's edge and the last-move ring around it. */
const LAST_MOVE_RING_GAP = 5;

/** Line width of the last-move ring. */
const LAST_MOVE_RING_STROKE = 2;

/** Dash pattern (dash, gap) of the last-move ring. */
const LAST_MOVE_RING_DASH = "3 5";

/** Gap between the selected checker's edge and the selection ring. */
const SELECTION_RING_GAP = 7;

/** Line width of the selection ring. */
const SELECTION_RING_STROKE = 5;

/** Dash pattern (dash, gap) of the selection ring. */
const SELECTION_RING_DASH = "9 6";

/** Target key of the bear-off tray. */
const OFF_TARGET = "off";

/** Space kept between a bear-off marker and the tray's side walls. */
const TRAY_MARKER_INSET = 4;

/** Line width of a target marker's solid outline. */
const MARKER_OUTLINE_STROKE = 4;

/** Distance from the marker's outline to its dashed inner ring. */
const MARKER_INNER_RING_INSET = 7;

/** Line width of a target marker's dashed inner ring. */
const MARKER_INNER_RING_STROKE = 1.5;

/** Dash pattern (dash, gap) of a target marker's inner ring. */
const MARKER_INNER_RING_DASH = "4 4";

/** Font size of a one-character dice label, relative to the marker radius. */
const LABEL_SIZE_SHORT = 0.95;

/** Font size of a two- or three-character dice label, relative to the marker radius. */
const LABEL_SIZE_MEDIUM = 0.62;

/** Font size of a longer dice label, relative to the marker radius. */
const LABEL_SIZE_LONG = 0.5;

/** Longest label drawn at {@link LABEL_SIZE_SHORT}. */
const SHORT_LABEL_MAX_LENGTH = 1;

/** Longest label drawn at {@link LABEL_SIZE_MEDIUM}. */
const MEDIUM_LABEL_MAX_LENGTH = 3;

/** Text of the second marker line when a route hits a blot. */
const HIT_TEXT = "HIT";

/** Upward shift of the dice label when "HIT" is shown below it, relative to the marker radius. */
const HIT_LABEL_OFFSET = 0.22;

/** Dice label font size when "HIT" is shown, relative to its normal size. */
const HIT_LABEL_SCALE = 0.85;

/** Downward shift of the "HIT" line, relative to the marker radius. */
const HIT_TEXT_OFFSET = 0.42;

/** Font size of the "HIT" line, relative to the marker radius. */
const HIT_TEXT_SIZE = 0.32;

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
      r={roundToTenth(geo.checkerRadius + LAST_MOVE_RING_GAP)}
      fill="none"
      stroke={INK}
      strokeWidth={LAST_MOVE_RING_STROKE}
      strokeDasharray={LAST_MOVE_RING_DASH}
    />
  );
}

/** Draws a ring on each landing point of the last turn while `show` is set. */
function LastMovesLayerView({ geo, pos, last, show }: LastMovesLayerProps) {
  return (
    <g data-layer="last">
      {show &&
        last.map((move, index) =>
          move.to === OFF_TARGET ? null : (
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
  /** Turns the target labels towards the mover when Black is on turn in face-to-face play. */
  flipped: boolean;
}

/** Props of {@link TargetMarker}. */
interface TargetMarkerProps
  extends Pick<SelectionLayerProps, "geo" | "pos" | "turn" | "dice" | "portrait" | "flipped"> {
  /** Target location: a point number as string or "off". */
  targetKey: string;
  /** Ways to reach the target; the first sets the label. */
  options: readonly TargetOption[];
}

/** Round marker on a reachable target, labelled with the dice used and "HIT" when a route hits. */
function TargetMarker({
  geo,
  pos,
  turn,
  dice,
  portrait,
  flipped,
  targetKey,
  options,
}: TargetMarkerProps) {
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
    targetKey === OFF_TARGET ? geo.trayWidth / 2 - TRAY_MARKER_INSET : geo.checkerRadius,
  );

  const fontSize =
    radius *
    (label.length <= SHORT_LABEL_MAX_LENGTH
      ? LABEL_SIZE_SHORT
      : label.length <= MEDIUM_LABEL_MAX_LENGTH
        ? LABEL_SIZE_MEDIUM
        : LABEL_SIZE_LONG);

  /** One centred line of marker text, shifted `down` marker radii as the reader sees it. */
  const line = (down: number, text: string, size: number) => {
    const offset = readerDown(portrait, flipped, radius * down);

    return (
      <SvgText
        x={x + offset.x}
        y={y + offset.y}
        size={size}
        fill={INK}
        portrait={portrait}
        flipped={flipped}
      >
        {text}
      </SvgText>
    );
  };

  return (
    <g data-target={targetKey}>
      <circle
        cx={roundToTenth(x)}
        cy={roundToTenth(y)}
        r={roundToTenth(radius)}
        fill={PAPER}
        stroke={INK}
        strokeWidth={MARKER_OUTLINE_STROKE}
      />
      <circle
        cx={roundToTenth(x)}
        cy={roundToTenth(y)}
        r={roundToTenth(radius - MARKER_INNER_RING_INSET)}
        fill="none"
        stroke={INK}
        strokeWidth={MARKER_INNER_RING_STROKE}
        strokeDasharray={MARKER_INNER_RING_DASH}
      />
      {hits ? (
        <>
          {line(-HIT_LABEL_OFFSET, label, fontSize * HIT_LABEL_SCALE)}
          {line(HIT_TEXT_OFFSET, HIT_TEXT, radius * HIT_TEXT_SIZE)}
        </>
      ) : (
        line(0, label, fontSize)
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
  flipped,
}: SelectionLayerProps) {
  if (selected === null) return <g data-layer="selection" />;

  const centre = topCheckerCentre(geo, pos, turn, selected);

  return (
    <g data-layer="selection">
      <circle
        data-testid="selection"
        cx={roundToTenth(centre.x)}
        cy={roundToTenth(centre.y)}
        r={roundToTenth(geo.checkerRadius + SELECTION_RING_GAP)}
        fill="none"
        stroke={INK}
        strokeWidth={SELECTION_RING_STROKE}
        strokeDasharray={SELECTION_RING_DASH}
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
            flipped={flipped}
            targetKey={targetKey}
            options={options}
          />
        ))}
    </g>
  );
}

/** Selection ring and target markers of the selected checker, drawn on top of everything. */
export const SelectionLayer = memo(SelectionLayerView);
