import type { Move } from "@/engine/backgammon.types";

/** One route choice: the moves and the points (from the mover's view) it hits on. */
export interface RouteChoice {
  moves: Move[];
  via: string;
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
