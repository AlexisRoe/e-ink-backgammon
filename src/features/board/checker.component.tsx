import type { Player } from "@/engine/backgammon.types";
import { WHITE } from "@/engine/position.utils";
import { f1 } from "./board-geometry.utils";
import { SvgText } from "./svg-text.component";

interface CheckerProps {
  x: number;
  y: number;
  player: Player;
  r: number;
  label?: number | undefined;
  portrait: boolean;
}

/** A checker. Colours are fixed (never theme-swapped): White is always white, Black always black. */
export function Checker({ x, y, player, r, label, portrait }: CheckerProps) {
  const white = player === WHITE;
  const fill = white ? "#fff" : "#000";
  const line = white ? "#000" : "#fff";
  const edge = white ? "#000" : "var(--ink)";
  const text = String(label ?? "");
  return (
    <g>
      <circle cx={f1(x)} cy={f1(y)} r={f1(r - 1.5)} fill={fill} stroke={edge} strokeWidth={3} />
      <circle cx={f1(x)} cy={f1(y)} r={f1(r * 0.62)} fill="none" stroke={line} strokeWidth={1.6} />
      {label !== undefined && (
        <SvgText
          x={x}
          y={y}
          size={r * (text.length > 1 ? 0.95 : 1.1)}
          fill={line}
          portrait={portrait}
        >
          {label}
        </SvgText>
      )}
    </g>
  );
}
