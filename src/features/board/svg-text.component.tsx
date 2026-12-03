import { FONT_WEIGHT_BOLD } from "@/styles/theme.constants";
import { roundToTenth } from "./board-geometry.utils";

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
  /** The label. */
  children: string | number;
}

/** Centred board label that stays upright when the board is turned. */
export function SvgText({
  x,
  y,
  size,
  fill,
  weight = FONT_WEIGHT_BOLD,
  portrait,
  children,
}: SvgTextProps) {
  const roundedX = roundToTenth(x);
  const roundedY = roundToTenth(y);

  return (
    <text
      x={roundedX}
      y={roundedY}
      fontSize={roundToTenth(size)}
      fill={fill}
      fontWeight={weight}
      textAnchor="middle"
      dominantBaseline="central"
      transform={portrait ? `rotate(-90 ${roundedX} ${roundedY})` : undefined}
    >
      {children}
    </text>
  );
}
