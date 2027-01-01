import { HOME_BOARD_POINTS, NO_PLAYER, POINT_COUNT } from "@/engine/backgammon.constants";
import type { MoveFrom, Player, Position } from "@/engine/backgammon.types";
import type { Cube } from "@/engine/game.types";
import { SIGN, WHITE } from "@/engine/position.utils";
import { FACE_TO_FACE_ROTATION, PORTRAIT_LABEL_ROTATION } from "./board-style.constants";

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

/** Most checkers drawn per player on the bar: four, so all that can enter together show a ring. */
export const MAX_BAR_STACK = 4;

/** All points of the board, 1 to {@link POINT_COUNT}. */
export const BOARD_POINTS = Array.from({ length: POINT_COUNT }, (_, i) => i + 1);

/** Points in one quarter of the board (one side of the bar, top or bottom row). */
export const POINTS_PER_QUARTER = HOME_BOARD_POINTS;

/** Lowest point of the top row (points 13–24 run along the top). */
const FIRST_TOP_POINT = 13;

/** Lowest point of the top-right quarter (19–24). */
const FIRST_TOP_RIGHT_POINT = 19;

/** Highest point of the bottom-left quarter (7–12). */
const LAST_BOTTOM_LEFT_POINT = 12;

/** Highest point of the bottom-right quarter (1–6). */
const LAST_BOTTOM_RIGHT_POINT = 6;

/** Lowest point of the bottom-left quarter (7–12). */
const FIRST_BOTTOM_LEFT_POINT = 7;

/** Offset from a column's left edge to its centre, in point widths. */
const COLUMN_CENTRE = 0.5;

/** Factor for rounding to one decimal. */
const TENTHS = 10;

/** Container width assumed before the board has been measured, in CSS pixels. */
const FALLBACK_CONTAINER_WIDTH = 800;

/** Container height assumed before the board has been measured, in CSS pixels. */
const FALLBACK_CONTAINER_HEIGHT = 600;

/** Smallest viewBox height, so the board never gets too flat. */
const MIN_BOARD_HEIGHT = 560;

/** Largest viewBox height, so the board never gets too tall. */
const MAX_BOARD_HEIGHT = 1100;

/** Top and bottom margin that holds the point numbers. */
const NUMBER_MARGIN = 30;

/** Left margin between the frame and the first board half. */
const SIDE_MARGIN = 10;

/** Width of the bear-off trays, as a share of the board width. */
const TRAY_WIDTH_SHARE = 0.075;

/** Width of the bar, as a share of the board width. */
const BAR_WIDTH_SHARE = 0.062;

/** Gap between the right board half and the trays. */
const TRAY_GAP = 8;

/** Checker diameter as a share of the point width. */
const CHECKER_SHARE_OF_POINT = 0.94;

/** Vertical room in a board half not available to a checker stack. */
const STACK_PADDING = 14;

/** Height of a full stack in checker diameters ({@link MAX_POINT_STACK} plus a little air). */
const STACK_HEIGHT_IN_CHECKERS = 5.15;

/** Smallest gap between a point's tip and the middle of the board. */
const POINT_TIP_GAP = 16;

/** Longest point, as a share of the board half height. */
const MAX_POINT_SHARE = 0.9;

/** Shortest point, in checker diameters. */
const MIN_POINT_LENGTH_IN_CHECKERS = 4;

/** Gap between the board edge and the outermost checker of a stack. */
const STACK_EDGE_GAP = 3;

/** Distance from the board's middle to the first bar checker, in checker diameters. */
const FIRST_BAR_SLOT_OFFSET = 1.08;

/** Room kept free for an owned cube next to a tray, in checker diameters. */
const TRAY_CUBE_ROOM = 0.62;

/** Extra gap between an owned cube and the tray. */
const TRAY_CUBE_GAP = 6;

/** Distance from the board's middle to an owned cube's centre, in cube sizes. */
const OWNED_CUBE_OFFSET = 0.62;

/** Extra tap area left of the trays. */
const TRAY_TAP_SLACK_LEFT = 4;

/** Extra tap area right of the trays. */
const TRAY_TAP_SLACK_RIGHT = 6;

/** Rounds to one decimal for compact SVG attributes. */
export function roundToTenth(value: number): number {
  return Math.round(value * TENTHS) / TENTHS;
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
  const width = containerWidth || FALLBACK_CONTAINER_WIDTH;
  const height = containerHeight || FALLBACK_CONTAINER_HEIGHT;
  const rawHeight = portrait ? (BOARD_WIDTH * width) / height : (BOARD_WIDTH * height) / width;

  return Math.max(MIN_BOARD_HEIGHT, Math.min(MAX_BOARD_HEIGHT, rawHeight));
}

/** Computes the layout of all board parts for a viewBox of `width`×`height`. */
export function geometry(width: number, height: number): Geometry {
  const margin = NUMBER_MARGIN;
  const trayWidth = width * TRAY_WIDTH_SHARE;
  const barWidth = width * BAR_WIDTH_SHARE;
  const pointsPerRow = 2 * POINTS_PER_QUARTER;
  const pointWidth = (width - 2 * SIDE_MARGIN - trayWidth - barWidth - TRAY_GAP) / pointsPerRow;
  const leftX = SIDE_MARGIN;
  const barX = leftX + POINTS_PER_QUARTER * pointWidth;
  const rightX = barX + barWidth;
  const trayX = rightX + POINTS_PER_QUARTER * pointWidth + TRAY_GAP;
  const halfHeight = (height - 2 * margin) / 2;

  const checkerDiameter = Math.min(
    pointWidth * CHECKER_SHARE_OF_POINT,
    (halfHeight - STACK_PADDING) / STACK_HEIGHT_IN_CHECKERS,
  );

  const pointLength = Math.max(
    Math.min(halfHeight - POINT_TIP_GAP, halfHeight * MAX_POINT_SHARE),
    checkerDiameter * MIN_POINT_LENGTH_IN_CHECKERS,
  );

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
  if (point >= FIRST_TOP_RIGHT_POINT) {
    return geo.rightX + (point - FIRST_TOP_RIGHT_POINT + COLUMN_CENTRE) * geo.pointWidth;
  }

  if (point >= FIRST_TOP_POINT) {
    return geo.leftX + (point - FIRST_TOP_POINT + COLUMN_CENTRE) * geo.pointWidth;
  }

  if (point >= FIRST_BOTTOM_LEFT_POINT) {
    return geo.leftX + (LAST_BOTTOM_LEFT_POINT - point + COLUMN_CENTRE) * geo.pointWidth;
  }

  return geo.rightX + (LAST_BOTTOM_RIGHT_POINT - point + COLUMN_CENTRE) * geo.pointWidth;
}

/** Vertical centre of the `slot`-th checker (0 = outermost) on point `point`. */
export function slotY(geo: Geometry, point: number, slot: number): number {
  const fromEdge = geo.margin + STACK_EDGE_GAP + geo.checkerRadius + slot * geo.checkerDiameter;

  return point >= FIRST_TOP_POINT ? fromEdge : geo.height - fromEdge;
}

/** Centre of the `slot`-th checker of `player` on the bar. */
export function barSlot(geo: Geometry, player: Player, slot: number): BoardPoint {
  const centreY = geo.height / 2;
  const offset = geo.checkerDiameter * FIRST_BAR_SLOT_OFFSET + slot * geo.checkerDiameter;

  return {
    x: geo.barX + geo.barWidth / 2,
    y: player === WHITE ? centreY + offset : centreY - offset,
  };
}

/** Vertical extent of `player`'s bear-off tray. */
export function trayY(geo: Geometry, player: Player): { y0: number; y1: number } {
  const cubeSpace = geo.checkerDiameter * TRAY_CUBE_ROOM + TRAY_CUBE_GAP;

  return player === WHITE
    ? { y0: geo.height / 2 + cubeSpace, y1: geo.height - geo.margin }
    : { y0: geo.margin, y1: geo.height / 2 - cubeSpace };
}

/** Vertical direction from the edge of point `point` towards the middle of the board: 1 down, -1 up. */
export function towardsMiddle(point: number): number {
  return point >= FIRST_TOP_POINT ? 1 : -1;
}

/** Size of a tooltip box and its pointer. */
export interface TooltipShape {
  /** Box width across the pointer's direction. */
  width: number;
  /** Box height along the pointer's direction. */
  height: number;
  /** Corner radius of the box. */
  corner: number;
  /** Length of the pointer from the box edge to its tip. */
  pointerLength: number;
  /** Half the width of the pointer where it meets the box. */
  pointerHalfWidth: number;
}

/**
 * SVG path of a rounded tooltip box whose pointer tip touches (`x`, `tipY`).
 * `direction` is 1 for a box below the tip and -1 for a box above it.
 */
export function tooltipPath(
  x: number,
  tipY: number,
  direction: number,
  shape: TooltipShape,
): string {
  const { width, height, corner, pointerLength, pointerHalfWidth } = shape;
  const near = tipY + direction * pointerLength;
  const far = near + direction * height;
  const left = x - width / 2;
  const right = x + width / 2;
  const nearInset = near + direction * corner;
  const farInset = far - direction * corner;
  const round = roundToTenth;

  return [
    `M${round(x)} ${round(tipY)}`,
    `L${round(x + pointerHalfWidth)} ${round(near)}`,
    `H${round(right - corner)}`,
    `Q${round(right)} ${round(near)} ${round(right)} ${round(nearInset)}`,
    `V${round(farInset)}`,
    `Q${round(right)} ${round(far)} ${round(right - corner)} ${round(far)}`,
    `H${round(left + corner)}`,
    `Q${round(left)} ${round(far)} ${round(left)} ${round(farInset)}`,
    `V${round(nearInset)}`,
    `Q${round(left)} ${round(near)} ${round(left + corner)} ${round(near)}`,
    `H${round(x - pointerHalfWidth)}`,
    "Z",
  ].join("");
}

/** A drawn checker and where the next ones of its stack touch it. */
export interface StackedChecker extends BoardPoint {
  /** Another checker of the stack touches it from above (smaller y). */
  touchedAbove: boolean;
  /** Another checker of the stack touches it from below (larger y). */
  touchedBelow: boolean;
}

/**
 * Path of a ring of `radius` around `checker` that leaves a gap towards touching
 * checkers: it ends halfway to them, `halfSpacing` from the centre, where the ring
 * of the next checker starts. Drawn as a left and a right arc, both from top to bottom.
 */
export function ringPath(checker: StackedChecker, radius: number, halfSpacing: number): string {
  /** Distance of an arc's end from the centre: on the axis, or beside it at a cut. */
  const arcEnd = (cut: boolean) =>
    cut ? { x: Math.sqrt(radius ** 2 - halfSpacing ** 2), y: halfSpacing } : { x: 0, y: radius };
  const top = arcEnd(checker.touchedAbove);
  const bottom = arcEnd(checker.touchedBelow);
  const round = roundToTenth;
  /** The arc on one side: -1 left, 1 right. */
  const arc = (side: -1 | 1) =>
    [
      `M${round(checker.x + side * top.x)} ${round(checker.y - top.y)}`,
      `A${round(radius)} ${round(radius)} 0 0 ${side === 1 ? 1 : 0}`,
      `${round(checker.x + side * bottom.x)} ${round(checker.y + bottom.y)}`,
    ].join(" ");

  return arc(-1) + arc(1);
}

/**
 * The `count` topmost drawn checkers at `location` (a point or the
 * bar of `player`), from the open end of the stack.
 */
export function topCheckers(
  geo: Geometry,
  position: Position,
  player: Player,
  location: MoveFrom,
  count: number,
): StackedChecker[] {
  const onBar = location === "bar";
  const drawn = onBar
    ? Math.min(position.bar[player], MAX_BAR_STACK)
    : Math.min(Math.abs(position.pts[location] ?? 0), MAX_POINT_STACK);

  /** Centre of the checker in `slot`. */
  const centreOf = (slot: number): BoardPoint =>
    onBar
      ? barSlot(geo, player, slot)
      : { x: pointX(geo, location), y: slotY(geo, location, slot) };
  const stacksDown = centreOf(1).y > centreOf(0).y;

  return Array.from({ length: Math.min(count, drawn) }, (_, i) => {
    const slot = drawn - 1 - i;
    const hasInner = slot > 0;
    const hasOuter = i > 0;

    return {
      ...centreOf(slot),
      touchedAbove: stacksDown ? hasInner : hasOuter,
      touchedBelow: stacksDown ? hasOuter : hasInner,
    };
  });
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
  const ownPoint = signedCount * SIGN[player] > 0;
  const slot = ownPoint ? Math.min(Math.abs(signedCount), MAX_POINT_STACK - 1) : 0;

  return { x: pointX(geo, point), y: slotY(geo, point, slot) };
}

/** Centre of the doubling cube: on the bar while centred, else beside the owner's tray. */
export function cubeCentre(geo: Geometry, owner: Cube["owner"], cubeSize: number): BoardPoint {
  if (owner === NO_PLAYER) return { x: geo.barX + geo.barWidth / 2, y: geo.height / 2 };

  return {
    x: geo.trayX + geo.trayWidth / 2,
    y: geo.height / 2 + SIGN[owner] * cubeSize * OWNED_CUBE_OFFSET,
  };
}

/** Board location at board coordinates (x, y): a point 1–24, "bar", "off" or null. */
export function hitTest(geo: Geometry, x: number, y: number): number | "bar" | "off" | null {
  if (x >= geo.trayX - TRAY_TAP_SLACK_LEFT && x <= geo.trayX + geo.trayWidth + TRAY_TAP_SLACK_RIGHT)
    return "off";

  if (x >= geo.barX && x < geo.barX + geo.barWidth) return "bar";

  const inLeftHalf = x >= geo.leftX && x < geo.barX;
  const inRightHalf = x >= geo.rightX && x < geo.rightX + POINTS_PER_QUARTER * geo.pointWidth;

  if (!inLeftHalf && !inRightHalf) return null;

  const halfX = inLeftHalf ? geo.leftX : geo.rightX;
  const column = Math.max(
    0,
    Math.min(POINTS_PER_QUARTER - 1, Math.floor((x - halfX) / geo.pointWidth)),
  );

  if (y < geo.height / 2) {
    return inLeftHalf ? FIRST_TOP_POINT + column : FIRST_TOP_RIGHT_POINT + column;
  }

  return inLeftHalf ? LAST_BOTTOM_LEFT_POINT - column : LAST_BOTTOM_RIGHT_POINT - column;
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

/**
 * Rotation in degrees of a board label: upright on the board turned for
 * portrait, and turned towards Black when `flipped` (face-to-face play).
 */
export function labelRotation(portrait: boolean, flipped: boolean): number {
  return (portrait ? PORTRAIT_LABEL_ROTATION : 0) + (flipped ? FACE_TO_FACE_ROTATION : 0);
}

/** Degrees in a half turn, to convert a label rotation to radians. */
const DEGREES_PER_HALF_TURN = 180;

/**
 * Board offset that moves a label `distance` units down as its reader sees
 * it, for a label turned by {@link labelRotation}. Used to stack two lines.
 */
export function readerDown(portrait: boolean, flipped: boolean, distance: number): BoardPoint {
  const radians = (labelRotation(portrait, flipped) * Math.PI) / DEGREES_PER_HALF_TURN;

  return {
    x: (0 - Math.round(Math.sin(radians))) * distance,
    y: Math.round(Math.cos(radians)) * distance,
  };
}
