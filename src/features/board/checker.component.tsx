import type { Player } from "@/engine/backgammon.types";
import { WHITE } from "@/engine/position.utils";
import { roundToTenth } from "./board-geometry.utils";
import { SvgText } from "./svg-text.component";

/** Props of {@link Checker}. */
interface CheckerProps {
  /** Centre x in board coordinates. */
  x: number;
  /** Centre y in board coordinates. */
  y: number;
  /** Owner; sets the colours. */
  player: Player;
  /** Outer radius. */
  radius: number;
  /** Number printed on the checker (the stack size), if any. */
  label?: number | undefined;
  /** Counter-rotates the label for the turned portrait board. */
  portrait: boolean;
}

/** A checker. Colours are fixed (never theme-swapped): White is always white, Black always black. */
export function Checker({ x, y, player, radius, label, portrait }: CheckerProps) {
  const white = player === WHITE;
  const fill = white ? "#fff" : "#000";
  const line = white ? "#000" : "#fff";
  const edge = white ? "#000" : "var(--ink)";
  const text = String(label ?? "");
  const centreX = roundToTenth(x);
  const centreY = roundToTenth(y);

  return (
    <g>
      <circle
        cx={centreX}
        cy={centreY}
        r={roundToTenth(radius - 1.5)}
        fill={fill}
        stroke={edge}
        strokeWidth={3}
      />
      <circle
        cx={centreX}
        cy={centreY}
        r={roundToTenth(radius * 0.62)}
        fill="none"
        stroke={line}
        strokeWidth={1.6}
      />
      {label !== undefined && (
        <SvgText
          x={x}
          y={y}
          size={radius * (text.length > 1 ? 0.95 : 1.1)}
          fill={line}
          portrait={portrait}
        >
          {label}
        </SvgText>
      )}
    </g>
  );
}
