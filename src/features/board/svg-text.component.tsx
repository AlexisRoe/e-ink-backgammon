import { FONT_WEIGHT_BOLD } from "@/styles/theme.constants";
import { labelRotation, roundToTenth } from "./board-geometry.utils";

/** Props of {@link SvgText}. */
interface SvgTextProps {
  /** Centre x in board coordinates. */
  x: number;
  /** Centre y in board coordinates. */
  y: number;
  /** Font size in board units. */
  size: number;
  /** Text colour. */
  fill: string;
  /** Font weight (default bold). */
  weight?: number;
  /** Counter-rotates the text when the board is turned for portrait. */
  portrait: boolean;
  /** Turns the text towards Black for face-to-face play (default false). */
  flipped?: boolean;
  /** The label. */
  children: string | number;
}

/** Centred board label that stays upright when the board is turned, and faces Black when flipped. */
export function SvgText({
  x,
  y,
  size,
  fill,
  weight = FONT_WEIGHT_BOLD,
  portrait,
  flipped = false,
  children,
}: SvgTextProps) {
  const roundedX = roundToTenth(x);
  const roundedY = roundToTenth(y);
  const rotation = labelRotation(portrait, flipped);

  return (
    <text
      x={roundedX}
      y={roundedY}
      fontSize={roundToTenth(size)}
      fill={fill}
      fontWeight={weight}
      textAnchor="middle"
      dominantBaseline="central"
      transform={rotation ? `rotate(${rotation} ${roundedX} ${roundedY})` : undefined}
    >
      {children}
    </text>
  );
}
