import { memo } from "react";
import type { Player } from "@/engine/backgammon.types";
import { WHITE } from "@/engine/position.utils";
import { type Geometry, pointX, roundToTenth } from "./board-geometry.utils";
import { sameKeys } from "./board-memo.utils";
import { SvgText } from "./svg-text.component";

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
  /** Counter-rotates the numbers for the turned portrait board. */
  portrait: boolean;
}

/** Props of one point (triangle plus number). */
interface PointProps {
  /** Board layout. */
  geo: Geometry;
  /** Point number 1–24 in White's numbering. */
  point: number;
  /** Number shown to the player in perspective. */
  label: number;
  /** Outline the triangle as a reachable target. */
  outlined: boolean;
  /** Box the number as a movable source. */
  source: boolean;
  /** Counter-rotates the number for the turned portrait board. */
  portrait: boolean;
}

/** One triangle with its point number in the margin. */
function BoardPoint({ geo, point, label, outlined, source, portrait }: PointProps) {
  const x = pointX(geo, point);
  const top = point >= 13;
  const baseY = top ? geo.margin : geo.height - geo.margin;
  const tipY = top ? geo.margin + geo.pointLength : geo.height - geo.margin - geo.pointLength;
  const labelY = top ? geo.margin / 2 + 1 : geo.height - geo.margin / 2 - 1;
  const halfWidth = geo.pointWidth / 2 - 2;
  return (
    <>
      <path
        d={`M${roundToTenth(x - halfWidth)} ${roundToTenth(baseY)} L${roundToTenth(x)} ${roundToTenth(tipY)} L${roundToTenth(x + halfWidth)} ${roundToTenth(baseY)} Z`}
        fill={point % 2 ? "var(--mid)" : "var(--paper)"}
        stroke="var(--ink)"
        strokeWidth={outlined ? 6 : 1.5}
        strokeLinejoin="round"
        strokeDasharray={outlined ? "14 7" : undefined}
      />
      <g data-source={source ? point : undefined}>
        {source && (
          <rect
            x={roundToTenth(x - 17)}
            y={roundToTenth(labelY - 13)}
            width={34}
            height={26}
            rx={5}
            fill="var(--ink)"
          />
        )}
        <SvgText
          x={x}
          y={labelY}
          size={source ? 18 : 16}
          fill={source ? "var(--paper)" : "var(--ink)"}
          weight={source ? 700 : 400}
          portrait={portrait}
        >
          {label}
        </SvgText>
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
        x={1.5}
        y={1.5}
        width={geo.width - 3}
        height={roundToTenth(geo.height - 3)}
        fill="var(--paper)"
      />
      {[geo.leftX, geo.rightX].map((halfX) => (
        <rect
          key={`half${halfX}`}
          x={roundToTenth(halfX)}
          y={geo.margin}
          width={roundToTenth(6 * geo.pointWidth)}
          height={innerHeight}
          fill="var(--paper)"
          stroke="var(--ink)"
          strokeWidth={2.5}
        />
      ))}
      <rect
        x={roundToTenth(geo.barX)}
        y={geo.margin}
        width={roundToTenth(geo.barWidth)}
        height={innerHeight}
        fill="var(--soft)"
        stroke="var(--ink)"
        strokeWidth={2.5}
      />
    </>
  );
}

/** All 24 points of the board. */
const POINTS = Array.from({ length: 24 }, (_, i) => i + 1);

/** Draws the static board for {@link BoardBase}. */
function BoardBaseView({ geo, perspective, sources, outlined, portrait }: BoardBaseProps) {
  return (
    <g data-layer="base">
      <BoardFrame geo={geo} />
      {POINTS.map((point) => (
        <BoardPoint
          key={point}
          geo={geo}
          point={point}
          label={perspective === WHITE ? point : 25 - point}
          outlined={outlined.has(String(point))}
          source={sources.has(String(point))}
          portrait={portrait}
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
    prev.portrait === next.portrait &&
    sameKeys(prev.sources, next.sources) &&
    sameKeys(prev.outlined, next.outlined),
);
