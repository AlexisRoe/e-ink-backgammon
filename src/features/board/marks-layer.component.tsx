import { memo } from "react";
import type { Move, MoveFrom, Player, Position } from "@/engine/backgammon.types";
import type { TargetOption, Targets } from "@/engine/game.types";
import { opponent } from "@/engine/position.utils";
import { INK, PAPER } from "@/styles/theme.constants";
import {
  type Geometry,
  hitBarSlot,
  MAX_POINT_STACK,
  pointX,
  roundToTenth,
  slotY,
  targetCentre,
  tooltipPath,
  topCheckerCentre,
  towardsMiddle,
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

/** Text of the tooltip above a marker whose route hits a blot. */
const HIT_TEXT = "HIT";

/** Dice label font size on a hit marker, relative to its normal size, to keep clear of the ticks. */
const HIT_LABEL_SCALE = 0.85;

/** Length of each crosshair tick on a hit marker, measured inward from its edge. */
const CROSSHAIR_TICK_LENGTH = 10;

/** Line width of the crosshair ticks. */
const CROSSHAIR_TICK_STROKE = 4;

/** Angles in degrees of the four crosshair ticks. */
const CROSSHAIR_TICK_ANGLES = [0, 90, 180, 270] as const;

/** Degrees in a half turn, to convert the tick angles to radians. */
const DEGREES_PER_HALF_TURN = 180;

/** Font size of the "HIT" tooltip text, relative to the checker radius. */
const HIT_TOOLTIP_TEXT_SIZE = 0.42;

/** Long side of the "HIT" tooltip box, relative to the checker radius. */
const HIT_TOOLTIP_LONG_SIDE = 1.5;

/** Short side of the "HIT" tooltip box, relative to the checker radius. */
const HIT_TOOLTIP_SHORT_SIDE = 0.66;

/** Corner radius of the "HIT" tooltip box. */
const HIT_TOOLTIP_CORNER = 8;

/** Length of the tooltip's pointer towards the marker. */
const HIT_TOOLTIP_POINTER_LENGTH = 11;

/** Half the width of the tooltip's pointer where it meets the box. */
const HIT_TOOLTIP_POINTER_HALF_WIDTH = 10;

/** Gap between the marker's edge and the tip of the tooltip's pointer. */
const HIT_TOOLTIP_GAP = 3;

/** Line width of the tooltip outline, which rounds its corners. */
const HIT_TOOLTIP_STROKE = 2;

/** Space kept between the dotted bar stone and the size of a real checker. */
const BAR_GHOST_INSET = 2;

/** Line width of the dotted edge of the stone shown on the bar. */
const BAR_GHOST_EDGE_STROKE = 4;

/** Dot pattern (dot, gap) of the bar stone's edge; round caps turn the dots into circles. */
const BAR_GHOST_EDGE_DOTS = "0.1 9";

/** Radius of the bar stone's dotted inner ring, as a share of the checker radius. */
const BAR_GHOST_INNER_SHARE = 0.62;

/** Line width of the bar stone's dotted inner ring. */
const BAR_GHOST_INNER_STROKE = 2;

/** Dot pattern (dot, gap) of the bar stone's inner ring. */
const BAR_GHOST_INNER_DOTS = "0.1 7";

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

/** Crosshair: four short ticks pointing inward from the edge of a circle at (`x`, `y`). */
function CrosshairTicks({ x, y, radius }: { x: number; y: number; radius: number }) {
  return (
    <>
      {CROSSHAIR_TICK_ANGLES.map((angle) => {
        const radians = (angle * Math.PI) / DEGREES_PER_HALF_TURN;
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);
        const inner = radius - CROSSHAIR_TICK_LENGTH;

        return (
          <line
            key={angle}
            x1={roundToTenth(x + cos * inner)}
            y1={roundToTenth(y + sin * inner)}
            x2={roundToTenth(x + cos * radius)}
            y2={roundToTenth(y + sin * radius)}
            stroke={INK}
            strokeWidth={CROSSHAIR_TICK_STROKE}
            strokeLinecap="round"
          />
        );
      })}
    </>
  );
}

/** Black "HIT" tooltip on the board-middle side of the hit marker on `point`, pointing at it. */
function HitTooltip({
  geo,
  point,
  x,
  y,
  portrait,
  flipped,
}: Pick<SelectionLayerProps, "geo" | "portrait" | "flipped"> & {
  point: number;
  x: number;
  y: number;
}) {
  const direction = towardsMiddle(point);
  const longSide = geo.checkerRadius * HIT_TOOLTIP_LONG_SIDE;
  const shortSide = geo.checkerRadius * HIT_TOOLTIP_SHORT_SIDE;
  // In portrait the board is turned, so the box is turned too to stay wide for the reader.
  const width = portrait ? shortSide : longSide;
  const height = portrait ? longSide : shortSide;
  const tipY = y + direction * (geo.checkerRadius + HIT_TOOLTIP_GAP);
  const textY = tipY + direction * (HIT_TOOLTIP_POINTER_LENGTH + height / 2);

  const path = tooltipPath(x, tipY, direction, {
    width,
    height,
    corner: HIT_TOOLTIP_CORNER,
    pointerLength: HIT_TOOLTIP_POINTER_LENGTH,
    pointerHalfWidth: HIT_TOOLTIP_POINTER_HALF_WIDTH,
  });

  return (
    <g data-hit-tooltip={point}>
      <path
        d={path}
        fill={INK}
        stroke={INK}
        strokeWidth={HIT_TOOLTIP_STROKE}
        strokeLinejoin="round"
      />
      <SvgText
        x={x}
        y={textY}
        size={geo.checkerRadius * HIT_TOOLTIP_TEXT_SIZE}
        fill={PAPER}
        portrait={portrait}
        flipped={flipped}
      >
        {HIT_TEXT}
      </SvgText>
    </g>
  );
}

/** Dotted stone on the bar where the opponent's checker would land when hit. */
function BarGhost({ geo, pos, player }: { geo: Geometry; pos: Position; player: Player }) {
  const { x, y } = hitBarSlot(geo, pos, player);

  return (
    <g data-bar-ghost={player}>
      <circle
        cx={roundToTenth(x)}
        cy={roundToTenth(y)}
        r={roundToTenth(geo.checkerRadius - BAR_GHOST_INSET)}
        fill={PAPER}
        stroke={INK}
        strokeWidth={BAR_GHOST_EDGE_STROKE}
        strokeDasharray={BAR_GHOST_EDGE_DOTS}
        strokeLinecap="round"
      />
      <circle
        cx={roundToTenth(x)}
        cy={roundToTenth(y)}
        r={roundToTenth(geo.checkerRadius * BAR_GHOST_INNER_SHARE)}
        fill="none"
        stroke={INK}
        strokeWidth={BAR_GHOST_INNER_STROKE}
        strokeDasharray={BAR_GHOST_INNER_DOTS}
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * Round marker on a reachable target, labelled with the dice used. When the
 * move hits a blot, the marker becomes a crosshair with a "HIT" tooltip and a
 * dotted stone shows where the blot goes on the bar.
 */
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

  const hits =
    targetKey !== OFF_TARGET &&
    options.some((option) => option.moves[option.moves.length - 1]?.hit);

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

  return (
    <g data-target={targetKey}>
      {hits && <BarGhost geo={geo} pos={pos} player={opponent(turn)} />}
      <circle
        cx={roundToTenth(x)}
        cy={roundToTenth(y)}
        r={roundToTenth(radius)}
        fill={PAPER}
        stroke={INK}
        strokeWidth={MARKER_OUTLINE_STROKE}
      />
      {hits ? (
        <CrosshairTicks x={x} y={y} radius={radius} />
      ) : (
        <circle
          cx={roundToTenth(x)}
          cy={roundToTenth(y)}
          r={roundToTenth(radius - MARKER_INNER_RING_INSET)}
          fill="none"
          stroke={INK}
          strokeWidth={MARKER_INNER_RING_STROKE}
          strokeDasharray={MARKER_INNER_RING_DASH}
        />
      )}
      <SvgText
        x={x}
        y={y}
        size={hits ? fontSize * HIT_LABEL_SCALE : fontSize}
        fill={INK}
        portrait={portrait}
        flipped={flipped}
      >
        {label}
      </SvgText>
      {hits && (
        <HitTooltip
          geo={geo}
          point={Number(targetKey)}
          x={x}
          y={y}
          portrait={portrait}
          flipped={flipped}
        />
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
