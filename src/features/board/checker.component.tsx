import type { Player } from "@/engine/backgammon.types";
import { WHITE } from "@/engine/position.utils";
import { BLACK_CHECKER, INK, WHITE_CHECKER } from "@/styles/theme.constants";
import { roundToTenth } from "./board-geometry.utils";
import { SvgText } from "./svg-text.component";

/** Line width of the checker's outer edge; half of it lies inside the radius. */
const CHECKER_EDGE_STROKE = 3;

/** Radius of the inner ring, as a share of the checker radius. */
const INNER_RING_SHARE = 0.62;

/** Line width of the inner ring. */
const INNER_RING_STROKE = 1.6;

/** Font size of a one-digit stack count, as a share of the checker radius. */
const SINGLE_DIGIT_LABEL_SIZE = 1.1;

/** Font size of a two-digit stack count, as a share of the checker radius. */
const DOUBLE_DIGIT_LABEL_SIZE = 0.95;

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
  /** Turns the label towards Black for face-to-face play. */
  flipped: boolean;
}

/** A checker. Colours are fixed (never theme-swapped): White is always white, Black always black. */
export function Checker({ x, y, player, radius, label, portrait, flipped }: CheckerProps) {
  const white = player === WHITE;
  const fill = white ? WHITE_CHECKER : BLACK_CHECKER;
  const line = white ? BLACK_CHECKER : WHITE_CHECKER;
  const edge = white ? BLACK_CHECKER : INK;
  const text = String(label ?? "");
  const centreX = roundToTenth(x);
  const centreY = roundToTenth(y);

  return (
    <g>
      <circle
        cx={centreX}
        cy={centreY}
        r={roundToTenth(radius - CHECKER_EDGE_STROKE / 2)}
        fill={fill}
        stroke={edge}
        strokeWidth={CHECKER_EDGE_STROKE}
      />
      <circle
        cx={centreX}
        cy={centreY}
        r={roundToTenth(radius * INNER_RING_SHARE)}
        fill="none"
        stroke={line}
        strokeWidth={INNER_RING_STROKE}
      />
      {label !== undefined && (
        <SvgText
          x={x}
          y={y}
          size={radius * (text.length > 1 ? DOUBLE_DIGIT_LABEL_SIZE : SINGLE_DIGIT_LABEL_SIZE)}
          fill={line}
          portrait={portrait}
          flipped={flipped}
        >
          {label}
        </SvgText>
      )}
    </g>
  );
}
