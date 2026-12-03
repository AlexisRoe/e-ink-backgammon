import { memo, type ReactNode } from "react";
import type { Move, MoveFrom, Player, Position } from "@/engine/backgammon.types";
import type { Targets } from "@/engine/game.types";
import { WHITE } from "@/engine/position.utils";
import { barSlot, f1, type Geometry, pointX, slotY, trayY } from "./board-geometry.utils";
import { sameMoves, samePosition } from "./board-memo.utils";
import { targetLabel } from "./board-tap.utils";
import { SvgText } from "./svg-text.component";

interface LastMovesLayerProps {
  g: Geometry;
  pos: Position;
  /** Moves of the opponent's last turn. */
  last: readonly Move[];
  /** Draw the rings (only before the next roll). */
  show: boolean;
}

function LastMovesLayerView({ g, pos, last, show }: LastMovesLayerProps) {
  const parts: ReactNode[] = [];
  if (show) {
    last.forEach((m, idx) => {
      if (m.to === "off") return;
      const n = Math.abs(pos.pts[m.to] ?? 0);
      if (!n) return;
      parts.push(
        <circle
          // biome-ignore lint/suspicious/noArrayIndexKey: moves of one turn have a fixed order
          key={`last${idx}`}
          cx={f1(pointX(g, m.to))}
          cy={f1(slotY(g, m.to, Math.min(n, 5) - 1))}
          r={f1(g.r + 5)}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={2}
          strokeDasharray="3 5"
        />,
      );
    });
  }
  return <g data-layer="last">{parts}</g>;
}

/** Dashed rings where the opponent's checkers landed last turn (drawn beneath the checkers). */
export const LastMovesLayer = memo(
  LastMovesLayerView,
  (a, b) =>
    a.g === b.g &&
    a.show === b.show &&
    (!a.show || (sameMoves(a.last, b.last) && samePosition(a.pos, b.pos))),
);

interface SelectionLayerProps {
  g: Geometry;
  pos: Position;
  /** Player on turn. */
  turn: Player;
  dice: readonly number[];
  /** Selected checker, or null when nothing is selected or no move is possible. */
  sel: MoveFrom | null;
  targets: Targets;
  /** Draw the target markers; taps work either way. */
  showTargets: boolean;
  portrait: boolean;
}

function SelectionLayerView({
  g,
  pos,
  turn,
  dice,
  sel,
  targets,
  showTargets,
  portrait,
}: SelectionLayerProps) {
  const parts: ReactNode[] = [];
  if (sel !== null) {
    let c: { x: number; y: number };
    if (sel === "bar") c = barSlot(g, turn, Math.min(pos.bar[turn], 3) - 1);
    else c = { x: pointX(g, sel), y: slotY(g, sel, Math.min(Math.abs(pos.pts[sel] ?? 0), 5) - 1) };
    parts.push(
      <circle
        key="sel"
        data-testid="selection"
        cx={f1(c.x)}
        cy={f1(c.y)}
        r={f1(g.r + 7)}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={5}
        strokeDasharray="9 6"
      />,
    );
    for (const key of showTargets ? Object.keys(targets) : []) {
      const opts = targets[key] ?? [];
      const first = opts[0];
      if (!first) continue;
      const lbl = targetLabel(
        dice,
        first.moves.map((m) => m.die),
      );
      const hit = opts.some((o) => o.moves[o.moves.length - 1]?.hit);
      let x: number;
      let y: number;
      if (key === "off") {
        const t = trayY(g, turn);
        x = g.xt + g.tw / 2;
        y = (t.y0 + t.y1) / 2;
      } else {
        const i = Number(key);
        const v = pos.pts[i] ?? 0;
        const n = Math.abs(v);
        const mine = v * (turn === WHITE ? 1 : -1) > 0;
        x = pointX(g, i);
        y = slotY(g, i, mine ? Math.min(n, 4) : 0);
      }
      const rr = Math.min(g.r, key === "off" ? g.tw / 2 - 4 : g.r);
      const fs = rr * (lbl.length <= 1 ? 0.95 : lbl.length <= 3 ? 0.62 : 0.5);
      const T = (ty: number, s: string, size: number) => (
        <SvgText x={x} y={ty} size={size} fill="var(--ink)" portrait={portrait}>
          {s}
        </SvgText>
      );
      parts.push(
        <g key={`tg${key}`} data-target={key}>
          <circle
            cx={f1(x)}
            cy={f1(y)}
            r={f1(rr)}
            fill="var(--paper)"
            stroke="var(--ink)"
            strokeWidth={4}
          />
          <circle
            cx={f1(x)}
            cy={f1(y)}
            r={f1(rr - 7)}
            fill="none"
            stroke="var(--ink)"
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />
          {hit ? (
            <>
              {T(y - rr * 0.22, lbl, fs * 0.85)}
              {T(y + rr * 0.42, "HIT", rr * 0.32)}
            </>
          ) : (
            T(y, lbl, fs)
          )}
        </g>,
      );
    }
  }
  return <g data-layer="selection">{parts}</g>;
}

/** Selection ring and target markers of the selected checker, drawn on top of everything. */
export const SelectionLayer = memo(SelectionLayerView);
