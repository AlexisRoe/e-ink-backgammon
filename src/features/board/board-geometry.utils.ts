import type { Player } from "@/engine/backgammon.types";
import { WHITE } from "@/engine/position.utils";

/** Board geometry in viewBox units (the board is always laid out landscape). */
export interface Geometry {
  W: number;
  H: number;
  /** Top/bottom margin holding the point numbers. */
  m: number;
  /** Width of one point. */
  pw: number;
  /** Left edge of the left half. */
  x0: number;
  /** Left edge of the bar. */
  xb: number;
  /** Bar width. */
  bw: number;
  /** Left edge of the right half. */
  xr: number;
  /** Left edge of the bear-off trays. */
  xt: number;
  /** Tray width. */
  tw: number;
  halfH: number;
  /** Checker diameter. */
  cd: number;
  /** Checker radius. */
  r: number;
  /** Point (triangle) length. */
  pl: number;
}

/** Fixed width of the board's viewBox. */
export const BOARD_WIDTH = 1200;

/** Rounds to one decimal for compact SVG attributes. */
export function f1(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Height of the board viewBox for a container of `cw`×`ch` pixels. In portrait
 * the board is turned by 90°, so the aspect ratio is inverted.
 */
export function boardHeight(cw: number, ch: number, portrait: boolean): number {
  const w = cw || 800;
  const h = ch || 600;
  const hd = portrait ? (BOARD_WIDTH * w) / h : (BOARD_WIDTH * h) / w;
  return Math.max(560, Math.min(1100, hd));
}

/** Computes the layout of all board parts. */
export function geometry(Wd: number, Hd: number): Geometry {
  const m = 30;
  const ms = 10;
  const tw = Wd * 0.075;
  const bw = Wd * 0.062;
  const gap = 8;
  const pw = (Wd - 2 * ms - tw - bw - gap) / 12;
  const x0 = ms;
  const xb = x0 + 6 * pw;
  const xr = xb + bw;
  const xt = xr + 6 * pw + gap;
  const halfH = (Hd - 2 * m) / 2;
  const cd = Math.min(pw * 0.94, (halfH - 14) / 5.15);
  const pl = Math.max(Math.min(halfH - 16, halfH * 0.9), cd * 4);
  return { W: Wd, H: Hd, m, pw, x0, xb, bw, xr, xt, tw, halfH, cd, r: cd / 2, pl };
}

/** Horizontal centre of point `i`. */
export function pointX(g: Geometry, i: number): number {
  if (i >= 13) return i <= 18 ? g.x0 + (i - 13 + 0.5) * g.pw : g.xr + (i - 19 + 0.5) * g.pw;
  return i >= 7 ? g.x0 + (12 - i + 0.5) * g.pw : g.xr + (6 - i + 0.5) * g.pw;
}

/** Vertical centre of the `k`-th checker on point `i`. */
export function slotY(g: Geometry, i: number, k: number): number {
  return i >= 13 ? g.m + 3 + g.r + k * g.cd : g.H - g.m - 3 - g.r - k * g.cd;
}

/** Centre of the `k`-th checker of player `p` on the bar. */
export function barSlot(g: Geometry, p: Player, k: number): { x: number; y: number } {
  const c = g.H / 2;
  const off = g.cd * 1.08 + k * g.cd;
  return { x: g.xb + g.bw / 2, y: p === WHITE ? c + off : c - off };
}

/** Vertical extent of player `p`'s bear-off tray. */
export function trayY(g: Geometry, p: Player): { y0: number; y1: number } {
  const cs = g.cd * 0.62 + 6;
  return p === WHITE ? { y0: g.H / 2 + cs, y1: g.H - g.m } : { y0: g.m, y1: g.H / 2 - cs };
}

/** Board location at board coordinates (x, y): a point 1–24, "bar", "off" or null. */
export function hitTest(g: Geometry, x: number, y: number): number | "bar" | "off" | null {
  if (x >= g.xt - 4 && x <= g.xt + g.tw + 6) return "off";
  if (x >= g.xb && x < g.xb + g.bw) return "bar";
  let col: number;
  let left: boolean;
  if (x >= g.x0 && x < g.xb) {
    col = Math.floor((x - g.x0) / g.pw);
    left = true;
  } else if (x >= g.xr && x < g.xr + 6 * g.pw) {
    col = Math.floor((x - g.xr) / g.pw);
    left = false;
  } else return null;
  col = Math.max(0, Math.min(5, col));
  if (y < g.H / 2) return left ? 13 + col : 19 + col;
  return left ? 12 - col : 6 - col;
}

/** Screen rectangle of the SVG element. */
export interface Rect {
  left: number;
  top: number;
  width: number;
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
  g: Pick<Geometry, "W" | "H">,
  portrait: boolean,
): { x: number; y: number } {
  const vbW = portrait ? g.H : g.W;
  const vbH = portrait ? g.W : g.H;
  const scale = Math.min(rect.width / vbW, rect.height / vbH) || 1;
  const ox = rect.left + (rect.width - vbW * scale) / 2;
  const oy = rect.top + (rect.height - vbH * scale) / 2;
  const X = (clientX - ox) / scale;
  const Y = (clientY - oy) / scale;
  return portrait ? { x: Y, y: g.H - X } : { x: X, y: Y };
}
