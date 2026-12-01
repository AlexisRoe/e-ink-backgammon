/** A player: 0 = White (moves 24 → 1), 1 = Black (moves 1 → 24). */
export type Player = 0 | 1;

/** Board state. `pts[1..24]` holds signed counts: positive = White, negative = Black. */
export interface Position {
  pts: number[];
  bar: [number, number];
  off: [number, number];
}

/** Origin of a single move: a point 1–24 or the bar. */
export type MoveFrom = number | "bar";

/** Destination of a single move: a point 1–24 or borne off. */
export type MoveTo = number | "off";

/** One checker moved by one die. */
export interface Move {
  from: MoveFrom;
  to: MoveTo;
  die: number;
  /** Set by `allSequences`: the move hits an opposing blot. */
  hit?: boolean;
}

/** Result level of a finished game: 1 single, 2 gammon, 3 backgammon. 0 = dropped double. */
export type ResultLevel = 0 | 1 | 2 | 3;
