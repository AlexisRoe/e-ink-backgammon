import type { ResultLevel } from "@/engine/game.types";

/** Display name per result level. */
export const LEVEL_NAMES: Readonly<Record<ResultLevel, string>> = {
  0: "",
  1: "Single game",
  2: "Gammon",
  3: "Backgammon",
};

/** Display name of a result level. */
export function levelName(level: number): string {
  return LEVEL_NAMES[level as ResultLevel] ?? "";
}

/** "1 point" / "3 points" style plural. */
export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** Short date and time of a history entry, in the device locale. */
export function formatEnded(ts: number): string {
  const d = new Date(ts);
  return `${d.toLocaleDateString(undefined, { day: "numeric", month: "short" })} ${d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`;
}
