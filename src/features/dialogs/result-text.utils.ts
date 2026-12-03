import {
  NO_PLAYER,
  RESULT_BACKGAMMON,
  RESULT_DROPPED,
  RESULT_GAMMON,
  RESULT_SINGLE,
} from "@/engine/backgammon.constants";
import type { Game, ResultLevel } from "@/engine/game.types";
import { opponent } from "@/engine/position.utils";
import type { HistoryEntry } from "@/stores/history.store";

/** Display name per result level. */
export const LEVEL_NAMES: Readonly<Record<ResultLevel, string>> = {
  [RESULT_DROPPED]: "",
  [RESULT_SINGLE]: "Single game",
  [RESULT_GAMMON]: "Gammon",
  [RESULT_BACKGAMMON]: "Backgammon",
};

/** Display name of a result level. */
export function levelName(level: number): string {
  return LEVEL_NAMES[level as ResultLevel] ?? "";
}

/** "1 point" / "3 points" style plural. */
export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** Short date and time of a history entry, in the device locale. */
export function formatEnded(timestamp: number): string {
  const ended = new Date(timestamp);
  const day = ended.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  const time = ended.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

  return `${day} ${time}`;
}

/** Result column of a history row, e.g. "Ann won — resigned, gammon". */
export function historyResultText(entry: HistoryEntry): string {
  if (!entry.finished) return "Not finished";

  const how =
    entry.how === "borne off"
      ? levelName(entry.level)
      : entry.how === "resigned"
        ? `resigned, ${levelName(entry.level).toLowerCase()}`
        : "double declined";

  return `${entry.winnerName} won — ${how}`;
}

/** How a finished game ended, e.g. "White resigned (gammon)" or "the double was declined". */
export function gameEndText(game: Game): string {
  const { result } = game;

  if (!result || game.winner === NO_PLAYER) return "";

  const level = levelName(result.level).toLowerCase();

  if (result.how === "double declined") return "the double was declined";

  if (result.how === "resigned") return `${game.names[opponent(game.winner)]} resigned (${level})`;

  return level;
}
