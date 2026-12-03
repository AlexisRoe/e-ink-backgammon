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
  const pipColour = used ? "var(--mid)" : "var(--ink)";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 60 60"
      role="img"
      aria-label={`die ${value}${used ? " used" : ""}`}
    >
      <g transform={`translate(${offsetX} ${offsetY}) rotate(${rotation} 30 30)`}>
        <rect
          x={9}
          y={9}
          width={42}
          height={42}
          rx={7}
          fill="var(--paper)"
          stroke="var(--ink)"
          strokeWidth={3}
          strokeDasharray={used ? "5 4" : undefined}
        />
        {(PIPS[value] ?? []).map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={4.6} fill={pipColour} />
        ))}
        {used && <line x1={12} y1={48} x2={48} y2={12} stroke="var(--ink)" strokeWidth={3} />}
      </g>
    </svg>
  );
}

/** Die size for the slim panels: two dice stack, four make a 2×2 block. */
export function dieSize(count: number, portrait: boolean): number {
  return portrait ? (count > 2 ? 40 : 52) : count > 2 ? 44 : 52;
}
