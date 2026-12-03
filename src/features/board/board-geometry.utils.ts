import type { MoveFrom, Player, Position } from "@/engine/backgammon.types";
import type { Cube } from "@/engine/game.types";
import { WHITE } from "@/engine/position.utils";

/** Board geometry in viewBox units (the board is always laid out landscape). */
export interface Geometry {
  /** ViewBox width. */
  width: number;
  /** ViewBox height. */
  height: number;
  /** Top/bottom margin holding the point numbers. */
  margin: number;
  /** Width of one point. */
  pointWidth: number;
  /** Left edge of the left half. */
  leftX: number;
  /** Left edge of the bar. */
  barX: number;
  /** Bar width. */
  barWidth: number;
  /** Left edge of the right half. */
  rightX: number;
  /** Left edge of the bear-off trays. */
  trayX: number;
  /** Tray width. */
  trayWidth: number;
  /** Height of one board half (top or bottom row of points). */
  halfHeight: number;
  /** Checker diameter. */
  checkerDiameter: number;
  /** Checker radius. */
  checkerRadius: number;
  /** Point (triangle) length. */
  pointLength: number;
}

/** A point in board coordinates. */
export interface BoardPoint {
  /** Horizontal coordinate. */
  x: number;
  /** Vertical coordinate. */
  y: number;
}

/** Fixed width of the board's viewBox. */
export const BOARD_WIDTH = 1200;

/** Most checkers drawn per point; a number on the top checker shows the rest. */
export const MAX_POINT_STACK = 5;

/** Most checkers drawn per player on the bar. */
export const MAX_BAR_STACK = 3;

/** Rounds to one decimal for compact SVG attributes. */
export function roundToTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Height of the board viewBox for a container of the given pixel size. In
 * portrait the board is turned by 90°, so the aspect ratio is inverted.
 */
export function boardHeight(
  containerWidth: number,
  containerHeight: number,
  portrait: boolean,
): number {
  const width = containerWidth || 800;
  const height = containerHeight || 600;
  const rawHeight = portrait ? (BOARD_WIDTH * width) / height : (BOARD_WIDTH * height) / width;

  return Math.max(560, Math.min(1100, rawHeight));
}

/** Computes the layout of all board parts for a viewBox of `width`×`height`. */
export function geometry(width: number, height: number): Geometry {
  const margin = 30;
  const sideMargin = 10;
  const trayWidth = width * 0.075;
  const barWidth = width * 0.062;
  const trayGap = 8;
  const pointWidth = (width - 2 * sideMargin - trayWidth - barWidth - trayGap) / 12;
  const leftX = sideMargin;
  const barX = leftX + 6 * pointWidth;
  const rightX = barX + barWidth;
  const trayX = rightX + 6 * pointWidth + trayGap;
  const halfHeight = (height - 2 * margin) / 2;
  const checkerDiameter = Math.min(pointWidth * 0.94, (halfHeight - 14) / 5.15);
  const pointLength = Math.max(Math.min(halfHeight - 16, halfHeight * 0.9), checkerDiameter * 4);

  return {
    width,
    height,
    margin,
    pointWidth,
    leftX,
    barX,
    barWidth,
    rightX,
    trayX,
    trayWidth,
    halfHeight,
    checkerDiameter,
    checkerRadius: checkerDiameter / 2,
    pointLength,
  };
}

/** Horizontal centre of point `point`. */
export function pointX(geo: Geometry, point: number): number {
  if (point >= 19) return geo.rightX + (point - 19 + 0.5) * geo.pointWidth;

  if (point >= 13) return geo.leftX + (point - 13 + 0.5) * geo.pointWidth;

  if (point >= 7) return geo.leftX + (12 - point + 0.5) * geo.pointWidth;

  return geo.rightX + (6 - point + 0.5) * geo.pointWidth;
}

/** Vertical centre of the `slot`-th checker (0 = outermost) on point `point`. */
export function slotY(geo: Geometry, point: number, slot: number): number {
  const fromEdge = geo.margin + 3 + geo.checkerRadius + slot * geo.checkerDiameter;

  return point >= 13 ? fromEdge : geo.height - fromEdge;
}

/** Centre of the `slot`-th checker of `player` on the bar. */
export function barSlot(geo: Geometry, player: Player, slot: number): BoardPoint {
  const centreY = geo.height / 2;
  const offset = geo.checkerDiameter * 1.08 + slot * geo.checkerDiameter;

  return {
    x: geo.barX + geo.barWidth / 2,
    y: player === WHITE ? centreY + offset : centreY - offset,
  };
}

/** Vertical extent of `player`'s bear-off tray. */
export function trayY(geo: Geometry, player: Player): { y0: number; y1: number } {
  const cubeSpace = geo.checkerDiameter * 0.62 + 6;

  return player === WHITE
    ? { y0: geo.height / 2 + cubeSpace, y1: geo.height - geo.margin }
    : { y0: geo.margin, y1: geo.height / 2 - cubeSpace };
}

/** Centre of the topmost drawn checker at `location` (a point or the bar of `player`). */
export function topCheckerCentre(
  geo: Geometry,
  position: Position,
  player: Player,
  location: MoveFrom,
): BoardPoint {
  if (location === "bar") {
    return barSlot(geo, player, Math.min(position.bar[player], MAX_BAR_STACK) - 1);
  }

  const count = Math.abs(position.pts[location] ?? 0);

  return {
    x: pointX(geo, location),
    y: slotY(geo, location, Math.min(count, MAX_POINT_STACK) - 1),
  };
}

/**
 * Centre of the target marker at `key` for `player`: the middle of the tray for
 * "off", otherwise the next free slot on own points or the outermost slot.
 */
export function targetCentre(
  geo: Geometry,
  position: Position,
  player: Player,
  key: string,
): BoardPoint {
  if (key === "off") {
    const tray = trayY(geo, player);

    return { x: geo.trayX + geo.trayWidth / 2, y: (tray.y0 + tray.y1) / 2 };
  }

  const point = Number(key);
  const signedCount = position.pts[point] ?? 0;
  const ownPoint = signedCount * (player === WHITE ? 1 : -1) > 0;
  const slot = ownPoint ? Math.min(Math.abs(signedCount), MAX_POINT_STACK - 1) : 0;

  return { x: pointX(geo, point), y: slotY(geo, point, slot) };
}

/** Centre of the doubling cube: on the bar while centred, else beside the owner's tray. */
export function cubeCentre(geo: Geometry, owner: Cube["owner"], cubeSize: number): BoardPoint {
  if (owner === -1) return { x: geo.barX + geo.barWidth / 2, y: geo.height / 2 };

  const side = owner === WHITE ? 1 : -1;

  return { x: geo.trayX + geo.trayWidth / 2, y: geo.height / 2 + side * cubeSize * 0.62 };
}

/** Board location at board coordinates (x, y): a point 1–24, "bar", "off" or null. */
export function hitTest(geo: Geometry, x: number, y: number): number | "bar" | "off" | null {
  if (x >= geo.trayX - 4 && x <= geo.trayX + geo.trayWidth + 6) return "off";

  if (x >= geo.barX && x < geo.barX + geo.barWidth) return "bar";

  const inLeftHalf = x >= geo.leftX && x < geo.barX;
  const inRightHalf = x >= geo.rightX && x < geo.rightX + 6 * geo.pointWidth;

  if (!inLeftHalf && !inRightHalf) return null;

  const halfX = inLeftHalf ? geo.leftX : geo.rightX;
  const column = Math.max(0, Math.min(5, Math.floor((x - halfX) / geo.pointWidth)));

  if (y < geo.height / 2) return inLeftHalf ? 13 + column : 19 + column;

  return inLeftHalf ? 12 - column : 6 - column;
}

/** Screen rectangle of the SVG element. */
export interface Rect {
  /** Left edge in CSS pixels. */
  left: number;
  /** Top edge in CSS pixels. */
  top: number;
  /** Width in CSS pixels. */
  width: number;
  /** Height in CSS pixels. */
  height: number;
}

/**
 * Converts a click position to board coordinates. The SVG scales its viewBox
 * with `xMidYMid meet`; in portrait the board group is turned by
 * `translate(H 0) rotate(90)`, which is inverted here.
 */
export function clientToBoard(
  rect: Rect,
  clientX: number,
  clientY: number,
  geo: Pick<Geometry, "width" | "height">,
  portrait: boolean,
): BoardPoint {
  const viewBoxWidth = portrait ? geo.height : geo.width;
  const viewBoxHeight = portrait ? geo.width : geo.height;
  const scale = Math.min(rect.width / viewBoxWidth, rect.height / viewBoxHeight) || 1;
  const originX = rect.left + (rect.width - viewBoxWidth * scale) / 2;
  const originY = rect.top + (rect.height - viewBoxHeight * scale) / 2;
  const viewBoxX = (clientX - originX) / scale;
  const viewBoxY = (clientY - originY) / scale;

  return portrait ? { x: viewBoxY, y: geo.height - viewBoxX } : { x: viewBoxX, y: viewBoxY };
}
