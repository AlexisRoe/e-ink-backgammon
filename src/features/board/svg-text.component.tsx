import { f1 } from "./board-geometry.utils";

interface SvgTextProps {
  x: number;
  y: number;
  size: number;
  fill: string;
  weight?: number;
  /** Counter-rotates the text when the board is turned for portrait. */
  portrait: boolean;
  children: string | number;
}

/** Centred board label that stays upright when the board is turned. */
export function SvgText({ x, y, size, fill, weight = 700, portrait, children }: SvgTextProps) {
  return (
    <text
      x={f1(x)}
      y={f1(y)}
      fontSize={f1(size)}
      fill={fill}
      fontWeight={weight}
      textAnchor="middle"
      dominantBaseline="central"
      transform={portrait ? `rotate(-90 ${f1(x)} ${f1(y)})` : undefined}
    >
      {children}
    </text>
  );
}
