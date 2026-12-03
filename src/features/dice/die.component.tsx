import { INK, MID, PAPER } from "@/styles/theme.constants";

/** Centre of the 60×60 die box; the die tilts around it. */
const DIE_CENTRE = 30;

/** Distance from the box edge to the die face. */
const FACE_INSET = 9;

/** Side length of the die face. */
const FACE_SIZE = 42;

/** Corner radius of the die face. */
const FACE_CORNER_RADIUS = 7;

/** Line width of the face outline and the strike-through. */
const DIE_STROKE = 3;

/** Dash pattern (dash, gap) of a used die's outline. */
const USED_DASH = "5 4";

/** Radius of a pip. */
const PIP_RADIUS = 4.6;

/** Near end of the strike-through over a used die (it runs corner to corner). */
const STRIKE_NEAR = 12;

/** Opposite end of the strike-through over a used die. */
const STRIKE_FAR = 48;

/** Number of dice up to which they stack in one column. */
const STACKED_DICE_MAX = 2;

/** Size of one or two dice, in CSS pixels. */
const SINGLE_DIE_SIZE = 52;

/** Size of each die in a 2×2 block of doubles, portrait, in CSS pixels. */
const BLOCK_DIE_SIZE_PORTRAIT = 40;

/** Size of each die in a 2×2 block of doubles, landscape, in CSS pixels. */
const BLOCK_DIE_SIZE_LANDSCAPE = 44;

/** Pip centres per die face in a 60×60 box. */
const PIPS: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  1: [[30, 30]],
  2: [
    [19, 19],
    [41, 41],
  ],
  3: [
    [18, 18],
    [30, 30],
    [42, 42],
  ],
  4: [
    [19, 19],
    [41, 19],
    [19, 41],
    [41, 41],
  ],
  5: [
    [18, 18],
    [42, 18],
    [30, 30],
    [18, 42],
    [42, 42],
  ],
  6: [
    [19, 17],
    [41, 17],
    [19, 30],
    [41, 30],
    [19, 43],
    [41, 43],
  ],
};

/** Props of {@link Die}. */
interface DieProps {
  /** Face value 1–6. */
  value: number;
  /** Width and height in CSS pixels. */
  size: number;
  /** Already played this turn: dashed outline, grey pips, struck through. */
  used?: boolean;
  /** Tilt in degrees (roll animation). */
  rotation?: number;
  /** Horizontal hop in viewBox units (roll animation). */
  offsetX?: number;
  /** Vertical hop in viewBox units (roll animation). */
  offsetY?: number;
}

/** One die drawn as SVG. */
export function Die({
  value,
  size,
  used = false,
  rotation = 0,
  offsetX = 0,
  offsetY = 0,
}: DieProps) {
  const pipColour = used ? MID : INK;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 60 60"
      role="img"
      aria-label={`die ${value}${used ? " used" : ""}`}
    >
      <g
        transform={`translate(${offsetX} ${offsetY}) rotate(${rotation} ${DIE_CENTRE} ${DIE_CENTRE})`}
      >
        <rect
          x={FACE_INSET}
          y={FACE_INSET}
          width={FACE_SIZE}
          height={FACE_SIZE}
          rx={FACE_CORNER_RADIUS}
          fill={PAPER}
          stroke={INK}
          strokeWidth={DIE_STROKE}
          strokeDasharray={used ? USED_DASH : undefined}
        />
        {(PIPS[value] ?? []).map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={PIP_RADIUS} fill={pipColour} />
        ))}
        {used && (
          <line
            x1={STRIKE_NEAR}
            y1={STRIKE_FAR}
            x2={STRIKE_FAR}
            y2={STRIKE_NEAR}
            stroke={INK}
            strokeWidth={DIE_STROKE}
          />
        )}
      </g>
    </svg>
  );
}

/** Die size for the slim panels: two dice stack, four make a 2×2 block. */
export function dieSize(count: number, portrait: boolean): number {
  if (count <= STACKED_DICE_MAX) return SINGLE_DIE_SIZE;

  return portrait ? BLOCK_DIE_SIZE_PORTRAIT : BLOCK_DIE_SIZE_LANDSCAPE;
}
