import type { MoveFrom } from "@/engine/backgammon.types";
import type { TargetOption, Targets } from "@/engine/game.types";

/** What a tap on the board does. */
export type TapAction =
  | { type: "none" }
  | { type: "select"; src: MoveFrom | null }
  | { type: "move"; options: TargetOption[] };

/**
 * Decides the effect of tapping location `r`: move to a marked target, select
 * or deselect a movable checker, or clear the selection. A forced bar
 * selection stays when tapping elsewhere.
 */
export function decideTap(
  r: number | "bar" | "off" | null,
  sel: MoveFrom | null,
  targets: Targets,
  srcs: ReadonlySet<string>,
): TapAction {
  if (r === null) return { type: "none" };
  const key = String(r);
  const opts = targets[key];
  if (sel !== null && opts) return { type: "move", options: opts };
  if (r === "off") return { type: "select", src: null };
  if (srcs.has(key)) return { type: "select", src: sel === r ? null : r };
  if (sel === "bar") return { type: "none" };
  return { type: "select", src: null };
}

/** Label of a target marker: the die, the dice combination or "n×d" for doubles. */
export function targetLabel(dice: readonly number[], used: readonly number[]): string {
  if (used.length === 1) return String(used[0]);
  return dice.length === 4 ? `${used.length}×${used[0]}` : used.join("+");
}
