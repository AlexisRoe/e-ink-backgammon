import { memo } from "react";
import {
  CHECKERS_PER_PLAYER,
  INITIAL_CUBE_VALUE,
  MAX_CUBE,
  NO_PLAYER,
} from "@/engine/backgammon.constants";
import type { Player, Position } from "@/engine/backgammon.types";
import type { Cube } from "@/engine/game.types";
import { BLACK, WHITE } from "@/engine/position.utils";
import { BLACK_CHECKER, INK, PAPER, SOFT, WHITE_CHECKER } from "@/styles/theme.constants";
import {
  BOARD_POINTS,
  barSlot,
  cubeCentre,
  type Geometry,
  MAX_BAR_STACK,
  MAX_POINT_STACK,
  pointX,
  roundToTenth,
  slotY,
  trayY,
} from "./board-geometry.utils";
import { samePosition } from "./board-memo.utils";
import { FRAME_STROKE, TARGET_OUTLINE_DASH, TARGET_OUTLINE_STROKE } from "./board-style.constants";
import type { NO_TRAY_TARGET } from "./board-tap.utils";
import { Checker } from "./checker.component";
import { SvgText } from "./svg-text.component";

/** Props of {@link CheckersLayer}. */
interface CheckersLayerProps {
  /** Board layout. */
  geo: Geometry;
  /** Position to draw. */
  pos: Position;
  /** Doubling cube, or null when playing without it. */
  cube: Cube | null;
  /** Player whose tray is outlined as a bear-off target, or -1. */
  trayTarget: Player | typeof NO_TRAY_TARGET;
  /** Counter-rotates labels for the turned portrait board. */
  portrait: boolean;
  /** Turns Black's labels (stack counts, tray count, owned cube) towards Black for face-to-face play. */
  flipBlack: boolean;
}

/** Both players, White first. */
const ALL_PLAYERS: readonly Player[] = [WHITE, BLACK];

/** Space between a bar checker and the bar's side walls. */
const BAR_CHECKER_INSET = 3;

/** Height of one borne-off checker in the tray, in checker diameters. */
const BORNE_OFF_HEIGHT = 0.3;

/** Tray length kept free for the "n/15" count. */
const TRAY_COUNT_SPACE = 50;

/** Padding between the tray's end and the first borne-off checker. */
const TRAY_PADDING = 4;

/** Corner radius of a tray. */
const TRAY_CORNER_RADIUS = 4;

/** Space between a borne-off checker and the tray's side walls. */
const BORNE_OFF_INSET = 6;

/** Gap between two borne-off checkers. */
const BORNE_OFF_GAP = 1.5;

/** Corner radius of a borne-off checker. */
const BORNE_OFF_CORNER_RADIUS = 2;

/** Line width of a borne-off checker. */
const BORNE_OFF_STROKE = 1.5;

/** Distance of the "n/15" count from the tray's inner end. */
const TRAY_COUNT_OFFSET = 20;

/** Font size of the "n/15" count. */
const TRAY_COUNT_SIZE = 17;

/** Cube size as a share of the bar width. */
const CUBE_SHARE_OF_BAR = 0.78;

/** Cube size as a share of the checker diameter. */
const CUBE_SHARE_OF_CHECKER = 0.9;

/** Corner radius of the cube. */
const CUBE_CORNER_RADIUS = 6;

/** Line width of the cube. */
const CUBE_STROKE = 3;

/** Font size of the cube value, as a share of the cube size. */
const CUBE_FONT_SHARE = 0.48;

/** Indices 0…count-1, for drawing stacks. */
const range = (count: number) => Array.from({ length: count }, (_, i) => i);

/** Label for the top checker of a capped stack: the full count when some are hidden. */
const stackLabel = (count: number, drawn: number, slot: number, cap: number) =>
  count > cap && slot === drawn - 1 ? count : undefined;

/** Checkers on one point, capped at {@link MAX_POINT_STACK} with a count on top. */
function PointStack({
  geo,
  pos,
  point,
  portrait,
  flipBlack,
}: Pick<CheckersLayerProps, "geo" | "pos" | "portrait" | "flipBlack"> & { point: number }) {
  const signedCount = pos.pts[point] ?? 0;
  const player: Player = signedCount > 0 ? WHITE : BLACK;
  const count = Math.abs(signedCount);
  const drawn = Math.min(count, MAX_POINT_STACK);

  return range(drawn).map((slot) => (
    <Checker
      key={`c${point}-${slot}`}
      x={pointX(geo, point)}
      y={slotY(geo, point, slot)}
      player={player}
      radius={geo.checkerRadius}
      label={stackLabel(count, drawn, slot, MAX_POINT_STACK)}
      portrait={portrait}
      flipped={flipBlack && player === BLACK}
    />
  ));
}

/** `player`'s checkers on the bar, capped at {@link MAX_BAR_STACK} with a count on top. */
function BarCheckers({
  geo,
  pos,
  player,
  portrait,
  flipBlack,
}: Pick<CheckersLayerProps, "geo" | "pos" | "portrait" | "flipBlack"> & { player: Player }) {
  const count = pos.bar[player];
  const drawn = Math.min(count, MAX_BAR_STACK);

  return range(drawn).map((slot) => {
    const centre = barSlot(geo, player, slot);

    return (
      <Checker
        key={`bar${player}-${slot}`}
        x={centre.x}
        y={centre.y}
        player={player}
        radius={Math.min(geo.checkerRadius, geo.barWidth / 2 - BAR_CHECKER_INSET)}
        label={stackLabel(count, drawn, slot, MAX_BAR_STACK)}
        portrait={portrait}
        flipped={flipBlack && player === BLACK}
      />
    );
  });
}

/** `player`'s bear-off tray with one bar per borne-off checker and an "n/15" count. */
function BearOffTray({
  geo,
  pos,
  player,
  outlined,
  portrait,
  flipBlack,
}: Pick<CheckersLayerProps, "geo" | "pos" | "portrait" | "flipBlack"> & {
  player: Player;
  outlined: boolean;
}) {
  const tray = trayY(geo, player);
  const borneOff = pos.off[player];
  const white = player === WHITE;
  const barHeight = Math.min(
    geo.checkerDiameter * BORNE_OFF_HEIGHT,
    (tray.y1 - tray.y0 - TRAY_COUNT_SPACE) / CHECKERS_PER_PLAYER,
  );

  /** Top edge of the `slot`-th borne-off checker, stacked from the outer end. */
  const barY = (slot: number) =>
    white
      ? tray.y1 - TRAY_PADDING - (slot + 1) * barHeight
      : tray.y0 + TRAY_PADDING + slot * barHeight;

  return (
    <>
      <rect
        x={roundToTenth(geo.trayX)}
        y={roundToTenth(tray.y0)}
        width={roundToTenth(geo.trayWidth)}
        height={roundToTenth(tray.y1 - tray.y0)}
        rx={TRAY_CORNER_RADIUS}
        fill={SOFT}
        stroke={INK}
        strokeWidth={outlined ? TARGET_OUTLINE_STROKE : FRAME_STROKE}
        strokeDasharray={outlined ? TARGET_OUTLINE_DASH : undefined}
      />
      {range(borneOff).map((slot) => (
        <rect
          key={`off${player}-${slot}`}
          x={roundToTenth(geo.trayX + BORNE_OFF_INSET)}
          y={roundToTenth(barY(slot))}
          width={roundToTenth(geo.trayWidth - 2 * BORNE_OFF_INSET)}
          height={roundToTenth(barHeight - BORNE_OFF_GAP)}
          rx={BORNE_OFF_CORNER_RADIUS}
          fill={white ? WHITE_CHECKER : BLACK_CHECKER}
          stroke={white ? BLACK_CHECKER : INK}
          strokeWidth={BORNE_OFF_STROKE}
        />
      ))}
      {borneOff > 0 && (
        <SvgText
          x={geo.trayX + geo.trayWidth / 2}
          y={white ? tray.y0 + TRAY_COUNT_OFFSET : tray.y1 - TRAY_COUNT_OFFSET}
          size={TRAY_COUNT_SIZE}
          fill={INK}
          portrait={portrait}
          flipped={flipBlack && !white}
        >
          {`${borneOff}/${CHECKERS_PER_PLAYER}`}
        </SvgText>
      )}
    </>
  );
}

/** Doubling cube: centred on the bar showing 64, or at the owner's tray showing its value. */
function DoublingCube({
  geo,
  cube,
  portrait,
  flipBlack,
}: Pick<CheckersLayerProps, "geo" | "portrait" | "flipBlack"> & { cube: Cube }) {
  const size = Math.min(
    geo.barWidth * CUBE_SHARE_OF_BAR,
    geo.checkerDiameter * CUBE_SHARE_OF_CHECKER,
  );

  const centre = cubeCentre(geo, cube.owner, size);
  const shown =
    cube.owner === NO_PLAYER && cube.value === INITIAL_CUBE_VALUE ? MAX_CUBE : cube.value;

  return (
    <g data-testid="cube">
      <rect
        x={roundToTenth(centre.x - size / 2)}
        y={roundToTenth(centre.y - size / 2)}
        width={roundToTenth(size)}
        height={roundToTenth(size)}
        rx={CUBE_CORNER_RADIUS}
        fill={PAPER}
        stroke={INK}
        strokeWidth={CUBE_STROKE}
      />
      <SvgText
        x={centre.x}
        y={centre.y}
        size={size * CUBE_FONT_SHARE}
        fill={INK}
        portrait={portrait}
        flipped={flipBlack && cube.owner === BLACK}
      >
        {shown}
      </SvgText>
    </g>
  );
}

/** Draws every checker, the trays and the cube for {@link CheckersLayer}. */
function CheckersLayerView({
  geo,
  pos,
  cube,
  trayTarget,
  portrait,
  flipBlack,
}: CheckersLayerProps) {
  return (
    <g data-layer="checkers">
      {BOARD_POINTS.map((point) => (
        <PointStack
          key={`pt${point}`}
          geo={geo}
          pos={pos}
          point={point}
          portrait={portrait}
          flipBlack={flipBlack}
        />
      ))}
      {ALL_PLAYERS.map((player) => (
        <BarCheckers
          key={`bar${player}`}
          geo={geo}
          pos={pos}
          player={player}
          portrait={portrait}
          flipBlack={flipBlack}
        />
      ))}
      {ALL_PLAYERS.map((player) => (
        <BearOffTray
          key={`tray${player}`}
          geo={geo}
          pos={pos}
          player={player}
          outlined={trayTarget === player}
          portrait={portrait}
          flipBlack={flipBlack}
        />
      ))}
      {cube && <DoublingCube geo={geo} cube={cube} portrait={portrait} flipBlack={flipBlack} />}
    </g>
  );
}

/** True when both cubes look the same (or both are absent). */
const sameCube = (first: Cube | null, second: Cube | null) =>
  first === second ||
  (first !== null &&
    second !== null &&
    first.value === second.value &&
    first.owner === second.owner);

/**
 * Checkers on the points and the bar, the bear-off trays and the doubling cube.
 * Re-renders only when a checker, the cube or the tray outline actually changes.
 */
export const CheckersLayer = memo(
  CheckersLayerView,
  (prev, next) =>
    prev.geo === next.geo &&
    prev.portrait === next.portrait &&
    prev.flipBlack === next.flipBlack &&
    prev.trayTarget === next.trayTarget &&
    sameCube(prev.cube, next.cube) &&
    samePosition(prev.pos, next.pos),
);
