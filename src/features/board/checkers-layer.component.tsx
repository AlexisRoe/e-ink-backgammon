import { memo } from "react";
import type { Player, Position } from "@/engine/backgammon.types";
import type { Cube } from "@/engine/game.types";
import { BLACK, WHITE } from "@/engine/position.utils";
import {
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
  trayTarget: Player | -1;
  /** Counter-rotates labels for the turned portrait board. */
  portrait: boolean;
}

/** Both players, White first. */
const ALL_PLAYERS: readonly Player[] = [WHITE, BLACK];

/** All 24 points of the board. */
const POINTS = Array.from({ length: 24 }, (_, i) => i + 1);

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
}: Pick<CheckersLayerProps, "geo" | "pos" | "portrait"> & { point: number }) {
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
    />
  ));
}

/** `player`'s checkers on the bar, capped at {@link MAX_BAR_STACK} with a count on top. */
function BarCheckers({
  geo,
  pos,
  player,
  portrait,
}: Pick<CheckersLayerProps, "geo" | "pos" | "portrait"> & { player: Player }) {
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
        radius={Math.min(geo.checkerRadius, geo.barWidth / 2 - 3)}
        label={stackLabel(count, drawn, slot, MAX_BAR_STACK)}
        portrait={portrait}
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
}: Pick<CheckersLayerProps, "geo" | "pos" | "portrait"> & { player: Player; outlined: boolean }) {
  const tray = trayY(geo, player);
  const borneOff = pos.off[player];
  const white = player === WHITE;
  const barHeight = Math.min(geo.checkerDiameter * 0.3, (tray.y1 - tray.y0 - 50) / 15);

  /** Top edge of the `slot`-th borne-off checker, stacked from the outer end. */
  const barY = (slot: number) =>
    white ? tray.y1 - 4 - (slot + 1) * barHeight : tray.y0 + 4 + slot * barHeight;

  return (
    <>
      <rect
        x={roundToTenth(geo.trayX)}
        y={roundToTenth(tray.y0)}
        width={roundToTenth(geo.trayWidth)}
        height={roundToTenth(tray.y1 - tray.y0)}
        rx={4}
        fill="var(--soft)"
        stroke="var(--ink)"
        strokeWidth={outlined ? 6 : 2.5}
        strokeDasharray={outlined ? "14 7" : undefined}
      />
      {range(borneOff).map((slot) => (
        <rect
          key={`off${player}-${slot}`}
          x={roundToTenth(geo.trayX + 6)}
          y={roundToTenth(barY(slot))}
          width={roundToTenth(geo.trayWidth - 12)}
          height={roundToTenth(barHeight - 1.5)}
          rx={2}
          fill={white ? "#fff" : "#000"}
          stroke={white ? "#000" : "var(--ink)"}
          strokeWidth={1.5}
        />
      ))}
      {borneOff > 0 && (
        <SvgText
          x={geo.trayX + geo.trayWidth / 2}
          y={white ? tray.y0 + 20 : tray.y1 - 20}
          size={17}
          fill="var(--ink)"
          portrait={portrait}
        >
          {`${borneOff}/15`}
        </SvgText>
      )}
    </>
  );
}

/** Doubling cube: centred on the bar showing 64, or at the owner's tray showing its value. */
function DoublingCube({ geo, cube, portrait }: { geo: Geometry; cube: Cube; portrait: boolean }) {
  const size = Math.min(geo.barWidth * 0.78, geo.checkerDiameter * 0.9);
  const centre = cubeCentre(geo, cube.owner, size);
  const shown = cube.owner === -1 && cube.value === 1 ? 64 : cube.value;

  return (
    <g data-testid="cube">
      <rect
        x={roundToTenth(centre.x - size / 2)}
        y={roundToTenth(centre.y - size / 2)}
        width={roundToTenth(size)}
        height={roundToTenth(size)}
        rx={6}
        fill="var(--paper)"
        stroke="var(--ink)"
        strokeWidth={3}
      />
      <SvgText x={centre.x} y={centre.y} size={size * 0.48} fill="var(--ink)" portrait={portrait}>
        {shown}
      </SvgText>
    </g>
  );
}

/** Draws every checker, the trays and the cube for {@link CheckersLayer}. */
function CheckersLayerView({ geo, pos, cube, trayTarget, portrait }: CheckersLayerProps) {
  return (
    <g data-layer="checkers">
      {POINTS.map((point) => (
        <PointStack key={`pt${point}`} geo={geo} pos={pos} point={point} portrait={portrait} />
      ))}
      {ALL_PLAYERS.map((player) => (
        <BarCheckers key={`bar${player}`} geo={geo} pos={pos} player={player} portrait={portrait} />
      ))}
      {ALL_PLAYERS.map((player) => (
        <BearOffTray
          key={`tray${player}`}
          geo={geo}
          pos={pos}
          player={player}
          outlined={trayTarget === player}
          portrait={portrait}
        />
      ))}
      {cube && <DoublingCube geo={geo} cube={cube} portrait={portrait} />}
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
    prev.trayTarget === next.trayTarget &&
    sameCube(prev.cube, next.cube) &&
    samePosition(prev.pos, next.pos),
);
