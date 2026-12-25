import { DOUBLES_DICE_COUNT, NO_PLAYER } from "@/engine/backgammon.constants";
import type { MoveFrom, Player } from "@/engine/backgammon.types";
import type { Game, TargetOption, Targets } from "@/engine/game.types";
import { WHITE } from "@/engine/position.utils";
import { actor } from "@/engine/turn.utils";

/** A tappable board location: a point 1–24, "bar", "off", or null outside the board. */
export type BoardLocation = number | "bar" | "off" | null;

/** Tray target when no tray is outlined. */
export const NO_TRAY_TARGET = NO_PLAYER;

/** What a tap on the board does. */
export type TapAction =
  | { type: "none" }
  | { type: "select"; src: MoveFrom | null }
  | { type: "add" }
  | { type: "move"; options: TargetOption[] };

/**
 * Decides the effect of tapping `location`: move to a marked target, select
 * a movable checker, or clear the selection. Tapping the selected stack again
 * adds a checker while `canAdd` is set, otherwise it deselects. A forced bar
 * selection stays when tapping elsewhere.
 */
export function decideTap(
  location: BoardLocation,
  selected: MoveFrom | null,
  targets: Targets,
  sources: ReadonlySet<string>,
  canAdd: boolean,
): TapAction {
  if (location === null) return { type: "none" };

  const key = String(location);
  const options = targets[key];

  if (selected !== null && options) return { type: "move", options };

  if (location === "off") return { type: "select", src: null };

  if (sources.has(key)) {
    if (selected !== location) return { type: "select", src: location };

    return canAdd ? { type: "add" } : { type: "select", src: null };
  }

  if (selected === "bar") return { type: "none" };

  return { type: "select", src: null };
}

/** Label of a target marker: the dice one checker uses, as the die, the sum or "n×d" for doubles. */
export function targetLabel(dice: readonly number[], used: readonly number[]): string {
  if (used.length === 1) return String(used[0]);

  return dice.length === DOUBLES_DICE_COUNT ? `${used.length}×${used[0]}` : used.join("+");
}

/** What the board highlights besides the checkers. */
export interface BoardHighlights {
  /** Player whose view sets the point numbers. */
  perspective: Player;
  /** Points outlined as reachable targets. */
  outlined: ReadonlySet<string>;
  /** Player whose tray is outlined as a bear-off target, or -1. */
  trayTarget: Player | typeof NO_TRAY_TARGET;
}

/** Empty key set, shared so memoised layers see an unchanged value. */
export const NO_KEYS: ReadonlySet<string> = new Set();

/**
 * Highlights for the current state: numbering from the acting player's side
 * (White before and after the game) and outlined targets while a checker is
 * selected and hints are on.
 */
export function boardHighlights(
  game: Pick<Game, "phase" | "turn">,
  targets: Targets,
  showMarks: boolean,
): BoardHighlights {
  const perspective = game.phase === "opening" || game.phase === "over" ? WHITE : actor(game);

  if (!showMarks) return { perspective, outlined: NO_KEYS, trayTarget: NO_TRAY_TARGET };

  const outlined = new Set(Object.keys(targets).filter((key) => key !== "off"));

  return { perspective, outlined, trayTarget: targets.off ? game.turn : NO_TRAY_TARGET };
}
