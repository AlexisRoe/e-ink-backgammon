import type { Move } from "@/engine/backgammon.types";

/** One route choice: the moves and the points (from the mover's view) it hits on. */
export interface RouteChoice {
  /** Moves of the route. */
  moves: Move[];
  /** Intermediate stops, e.g. "9, 5". */
  via: string;
  /** Points where the route hits, or "" for none. */
  hits: string;
}

/** The dialog currently open. */
export type DialogState =
  | { kind: "menu" }
  | { kind: "askNew" }
  | { kind: "over" }
  | { kind: "history" }
  | { kind: "askClear" }
  | { kind: "settings" }
  | { kind: "rules" }
  | { kind: "route"; routes: RouteChoice[] };
