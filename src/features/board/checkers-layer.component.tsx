import { memo, type ReactNode } from "react";
import type { Player, Position } from "@/engine/backgammon.types";
import type { Cube } from "@/engine/game.types";
import { BLACK, WHITE } from "@/engine/position.utils";
import { barSlot, f1, type Geometry, pointX, slotY, trayY } from "./board-geometry.utils";
import { samePosition } from "./board-memo.utils";
import { Checker } from "./checker.component";
import { SvgText } from "./svg-text.component";

interface CheckersLayerProps {
  g: Geometry;
  pos: Position;
  /** Doubling cube, or null when playing without it. */
  cube: Cube | null;
  /** Player whose tray is outlined as a bear-off target, or -1. */
  trayTarget: Player | -1;
  portrait: boolean;
}

const ALL_PLAYERS: readonly Player[] = [WHITE, BLACK];

function stack(g: Geometry, pos: Position, i: number, portrait: boolean): ReactNode[] {
  const v = pos.pts[i] ?? 0;
  if (!v) return [];
  const p: Player = v > 0 ? WHITE : BLACK;
  const n = Math.abs(v);
  const show = Math.min(n, 5);
  const out: ReactNode[] = [];
  for (let k = 0; k < show; k++) {
    out.push(
      <Checker
        key={`c${i}-${k}`}
        x={pointX(g, i)}
        y={slotY(g, i, k)}
        player={p}
        r={g.r}
        label={n > 5 && k === show - 1 ? n : undefined}
        portrait={portrait}
      />,
    );
  }
  return out;
}

function CheckersLayerView({ g, pos, cube, trayTarget, portrait }: CheckersLayerProps) {
  const parts: ReactNode[] = [];
  for (let i = 1; i <= 24; i++) parts.push(...stack(g, pos, i, portrait));

  // Checkers on the bar.
  for (const p of ALL_PLAYERS) {
    const n = pos.bar[p];
    const show = Math.min(n, 3);
    for (let k = 0; k < show; k++) {
      const c = barSlot(g, p, k);
      parts.push(
        <Checker
          key={`bar${p}-${k}`}
          x={c.x}
          y={c.y}
          player={p}
          r={Math.min(g.r, g.bw / 2 - 3)}
          label={n > 3 && k === show - 1 ? n : undefined}
          portrait={portrait}
        />,
      );
    }
  }

  // Bear-off trays.
  for (const p of ALL_PLAYERS) {
    const t = trayY(g, p);
    const n = pos.off[p];
    const tg = trayTarget === p;
    parts.push(
      <rect
        key={`tray${p}`}
        x={f1(g.xt)}
        y={f1(t.y0)}
        width={f1(g.tw)}
        height={f1(t.y1 - t.y0)}
        rx={4}
        fill="var(--soft)"
        stroke="var(--ink)"
        strokeWidth={tg ? 6 : 2.5}
        strokeDasharray={tg ? "14 7" : undefined}
      />,
    );
    const sh = Math.min(g.cd * 0.3, (t.y1 - t.y0 - 50) / 15);
    for (let k = 0; k < n; k++) {
      const y = p === WHITE ? t.y1 - 4 - (k + 1) * sh : t.y0 + 4 + k * sh;
      parts.push(
        <rect
          key={`off${p}-${k}`}
          x={f1(g.xt + 6)}
          y={f1(y)}
          width={f1(g.tw - 12)}
          height={f1(sh - 1.5)}
          rx={2}
          fill={p === WHITE ? "#fff" : "#000"}
          stroke={p === WHITE ? "#000" : "var(--ink)"}
          strokeWidth={1.5}
        />,
      );
    }
    const ly = p === WHITE ? t.y0 + 20 : t.y1 - 20;
    if (n)
      parts.push(
        <SvgText
          key={`offn${p}`}
          x={g.xt + g.tw / 2}
          y={ly}
          size={17}
          fill="var(--ink)"
          portrait={portrait}
        >
          {`${n}/15`}
        </SvgText>,
      );
  }

  // Doubling cube: centred on the bar, or at the owner's tray.
  if (cube) {
    const sz = Math.min(g.bw * 0.78, g.cd * 0.9);
    const owner = cube.owner;
    const x = owner === -1 ? g.xb + g.bw / 2 : g.xt + g.tw / 2;
    const y = owner === -1 ? g.H / 2 : g.H / 2 + (owner === WHITE ? 1 : -1) * (sz * 0.62);
    const val = owner === -1 && cube.value === 1 ? 64 : cube.value;
    parts.push(
      <g key="cube" data-testid="cube">
        <rect
          x={f1(x - sz / 2)}
          y={f1(y - sz / 2)}
          width={f1(sz)}
          height={f1(sz)}
          rx={6}
          fill="var(--paper)"
          stroke="var(--ink)"
          strokeWidth={3}
        />
        <SvgText x={x} y={y} size={sz * 0.48} fill="var(--ink)" portrait={portrait}>
          {val}
        </SvgText>
      </g>,
    );
  }
  return <g data-layer="checkers">{parts}</g>;
}

const sameCube = (a: Cube | null, b: Cube | null) =>
  a === b || (a !== null && b !== null && a.value === b.value && a.owner === b.owner);

/**
 * Checkers on the points and the bar, the bear-off trays and the doubling cube.
 * Re-renders only when a checker, the cube or the tray outline actually changes.
 */
export const CheckersLayer = memo(
  CheckersLayerView,
  (a, b) =>
    a.g === b.g &&
    a.portrait === b.portrait &&
    a.trayTarget === b.trayTarget &&
    sameCube(a.cube, b.cube) &&
    samePosition(a.pos, b.pos),
);
