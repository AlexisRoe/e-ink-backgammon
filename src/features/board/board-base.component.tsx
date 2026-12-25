import { memo } from "react";
import { BAR_PIP } from "@/engine/backgammon.constants";
import type { Player } from "@/engine/backgammon.types";
import { WHITE } from "@/engine/position.utils";
import {
  FONT_WEIGHT_BOLD,
  FONT_WEIGHT_REGULAR,
  INK,
  MID,
  PAPER,
  SOFT,
} from "@/styles/theme.constants";
import {
  BOARD_POINTS,
  type Geometry,
  POINTS_PER_QUARTER,
  pointX,
  roundToTenth,
} from "./board-geometry.utils";
import { sameKeys } from "./board-memo.utils";
import { FRAME_STROKE, TARGET_OUTLINE_DASH, TARGET_OUTLINE_STROKE } from "./board-style.constants";
import { SvgText } from "./svg-text.component";

/** Lowest point of the top row (points 13–24 point down from the top). */
const FIRST_TOP_POINT = 13;

/** Shift of the point numbers away from the board, to centre them in the margin. */
const NUMBER_NUDGE = 1;

/** Space between a point triangle and the edge of its column, on each side. */
const POINT_SIDE_GAP = 2;

/** Line width of a point triangle that is not outlined. */
const POINT_STROKE = 1.5;

/** Width of the box behind a movable source's point number. */
const SOURCE_BOX_WIDTH = 34;

/** Height of the box behind a movable source's point number. */
const SOURCE_BOX_HEIGHT = 26;

/** Corner radius of the source box. */
const SOURCE_BOX_CORNER_RADIUS = 5;

/** Font size of a boxed (movable source) point number. */
const SOURCE_NUMBER_SIZE = 18;

/** Font size of a plain point number. */
const POINT_NUMBER_SIZE = 16;

/** Inset of the paper background from the SVG edge (half the frame line). */
const FRAME_INSET = 1.5;

/** Props of {@link BoardBase}. */
interface BoardBaseProps {
  /** Board layout. */
  geo: Geometry;
  /** Player whose view sets the point numbers. */
  perspective: Player;
  /** Points whose number is boxed as a movable source. */
  sources: ReadonlySet<string>;
  /** Points outlined as reachable targets. */
  outlined: ReadonlySet<string>;
  /** Draw the point numbers; the boxes of movable sources stay either way. */
  showNumbers: boolean;
  /** Counter-rotates the numbers for the turned portrait board. */
  portrait: boolean;
  /** Turns the numbers towards Black (face-to-face play while Black's numbering is shown). */
  flipped: boolean;
}

/** Props of one point (triangle plus number). */
interface PointProps {
  /** Board layout. */
  geo: Geometry;
  /** Point number 1–24 in White's numbering. */
  point: number;
  /** Number shown to the player in perspective, or null for none. */
  label: number | null;
  /** Outline the triangle as a reachable target. */
  outlined: boolean;
  /** Box the number as a movable source. */
  source: boolean;
  /** Counter-rotates the number for the turned portrait board. */
  portrait: boolean;
  /** Turns the number towards Black for face-to-face play. */
  flipped: boolean;
}

/** One triangle with its point number in the margin. */
function BoardPoint({ geo, point, label, outlined, source, portrait, flipped }: PointProps) {
  const x = pointX(geo, point);
  const top = point >= FIRST_TOP_POINT;
  const baseY = top ? geo.margin : geo.height - geo.margin;
  const tipY = top ? geo.margin + geo.pointLength : geo.height - geo.margin - geo.pointLength;
  const labelY = top ? geo.margin / 2 + NUMBER_NUDGE : geo.height - geo.margin / 2 - NUMBER_NUDGE;
  const halfWidth = geo.pointWidth / 2 - POINT_SIDE_GAP;

  return (
    <>
      <path
        d={`M${roundToTenth(x - halfWidth)} ${roundToTenth(baseY)} L${roundToTenth(x)} ${roundToTenth(tipY)} L${roundToTenth(x + halfWidth)} ${roundToTenth(baseY)} Z`}
        fill={point % 2 ? MID : PAPER}
        stroke={INK}
        strokeWidth={outlined ? TARGET_OUTLINE_STROKE : POINT_STROKE}
        strokeLinejoin="round"
        strokeDasharray={outlined ? TARGET_OUTLINE_DASH : undefined}
      />
      <g data-source={source ? point : undefined}>
        {source && (
          <rect
            x={roundToTenth(x - SOURCE_BOX_WIDTH / 2)}
            y={roundToTenth(labelY - SOURCE_BOX_HEIGHT / 2)}
            width={SOURCE_BOX_WIDTH}
            height={SOURCE_BOX_HEIGHT}
            rx={SOURCE_BOX_CORNER_RADIUS}
            fill={INK}
          />
        )}
        {label !== null && (
          <SvgText
            x={x}
            y={labelY}
            size={source ? SOURCE_NUMBER_SIZE : POINT_NUMBER_SIZE}
            fill={source ? PAPER : INK}
            weight={source ? FONT_WEIGHT_BOLD : FONT_WEIGHT_REGULAR}
            portrait={portrait}
            flipped={flipped}
          >
            {label}
          </SvgText>
        )}
      </g>
    </>
  );
}

/** Frame, both board halves and the bar. */
function BoardFrame({ geo }: { geo: Geometry }) {
  const innerHeight = roundToTenth(geo.height - 2 * geo.margin);

  return (
    <>
      <rect
        x={FRAME_INSET}
        y={FRAME_INSET}
        width={geo.width - 2 * FRAME_INSET}
        height={roundToTenth(geo.height - 2 * FRAME_INSET)}
        fill={PAPER}
      />
      {[geo.leftX, geo.rightX].map((halfX) => (
        <rect
          key={`half${halfX}`}
          x={roundToTenth(halfX)}
          y={geo.margin}
          width={roundToTenth(POINTS_PER_QUARTER * geo.pointWidth)}
          height={innerHeight}
          fill={PAPER}
          stroke={INK}
          strokeWidth={FRAME_STROKE}
        />
      ))}
      <rect
        x={roundToTenth(geo.barX)}
        y={geo.margin}
        width={roundToTenth(geo.barWidth)}
        height={innerHeight}
        fill={SOFT}
        stroke={INK}
        strokeWidth={FRAME_STROKE}
      />
    </>
  );
}

/** Draws the static board for {@link BoardBase}. */
function BoardBaseView({
  geo,
  perspective,
  sources,
  outlined,
  showNumbers,
  portrait,
  flipped,
}: BoardBaseProps) {
  /** Number of `point` as the player in perspective counts. */
  const numberOf = (point: number) => (perspective === WHITE ? point : BAR_PIP - point);

  return (
    <g data-layer="base">
      <BoardFrame geo={geo} />
      {BOARD_POINTS.map((point) => (
        <BoardPoint
          key={point}
          geo={geo}
          point={point}
          label={showNumbers ? numberOf(point) : null}
          outlined={outlined.has(String(point))}
          source={sources.has(String(point))}
          portrait={portrait}
          flipped={flipped}
        />
      ))}
    </g>
  );
}

/**
 * Static board: frame, bar, points and point numbers. Re-renders only when the
 * size, the numbering, the boxed sources or the outlined targets change.
 */
export const BoardBase = memo(
  BoardBaseView,
  (prev, next) =>
    prev.geo === next.geo &&
    prev.perspective === next.perspective &&
    prev.showNumbers === next.showNumbers &&
    prev.portrait === next.portrait &&
    prev.flipped === next.flipped &&
    sameKeys(prev.sources, next.sources) &&
    sameKeys(prev.outlined, next.outlined),
);
